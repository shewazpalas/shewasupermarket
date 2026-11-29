import net from "node:net";
import tls from "node:tls";

const CRLF = Buffer.from("\r\n");
const DEFAULT_REDIS_URL = "redis://127.0.0.1:6379";
const COMMAND_TIMEOUT_MS = 2500;
const RECONNECT_MIN_MS = 1000;
const RECONNECT_MAX_MS = 10000;

/**
 * Parse REDIS_URL into connection parameters (supports redis:// and rediss:// for cloud Redis).
 */
const parseRedisUrl = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl || DEFAULT_REDIS_URL);
    const dbMatch = parsed.pathname ? parsed.pathname.replace("/", "") : "";
    const db = dbMatch ? parseInt(dbMatch, 10) : 0;
    const useTls = parsed.protocol === "rediss:";
    return {
      tls: useTls,
      host: parsed.hostname || "127.0.0.1",
      port: parsed.port ? parseInt(parsed.port, 10) : 6379,
      username: parsed.username ? decodeURIComponent(parsed.username) : null,
      password: parsed.password ? decodeURIComponent(parsed.password) : null,
      db: Number.isNaN(db) ? 0 : db,
    };
  } catch {
    return { tls: false, host: "127.0.0.1", port: 6379, username: null, password: null, db: 0 };
  }
};

/**
 * Encode a Redis command array in RESP2 wire format using UTF-8 byte lengths.
 */
const encodeRespCommand = (args) => {
  const parts = [Buffer.from(`*${args.length}\r\n`, "utf8")];
  for (const arg of args) {
    const buf = Buffer.isBuffer(arg) ? arg : Buffer.from(String(arg), "utf8");
    parts.push(Buffer.from(`$${buf.length}\r\n`, "utf8"), buf, CRLF);
  }
  return Buffer.concat(parts);
};

/**
 * Parse one complete RESP2 reply starting at offset. Returns null when more bytes are needed.
 */
const parseRespValue = (buf, offset = 0) => {
  if (offset >= buf.length) return null;

  const prefix = buf[offset];
  const lineEnd = buf.indexOf(CRLF, offset + 1);
  if (lineEnd === -1) return null;

  const line = buf.slice(offset + 1, lineEnd).toString("utf8");
  const nextPos = lineEnd + 2;

  switch (prefix) {
    case 43: // '+' Simple String
      return { value: line, nextOffset: nextPos };

    case 45: // '-' Error
      return { error: new Error(line), nextOffset: nextPos };

    case 58: // ':' Integer
      return { value: Number(line), nextOffset: nextPos };

    case 36: { // '$' Bulk String
      const byteLen = parseInt(line, 10);
      if (Number.isNaN(byteLen)) {
        return { error: new Error(`Invalid RESP bulk length: ${line}`), nextOffset: nextPos };
      }
      if (byteLen === -1) {
        return { value: null, nextOffset: nextPos };
      }
      const endOfData = nextPos + byteLen;
      if (endOfData + 2 > buf.length) return null;
      return {
        value: buf.slice(nextPos, endOfData).toString("utf8"),
        nextOffset: endOfData + 2,
      };
    }

    case 42: { // '*' Array
      const count = parseInt(line, 10);
      if (Number.isNaN(count)) {
        return { error: new Error(`Invalid RESP array length: ${line}`), nextOffset: nextPos };
      }
      if (count === -1) {
        return { value: null, nextOffset: nextPos };
      }
      const items = [];
      let cursor = nextPos;
      for (let i = 0; i < count; i++) {
        const parsed = parseRespValue(buf, cursor);
        if (!parsed) return null;
        if (parsed.error) return parsed;
        items.push(parsed.value);
        cursor = parsed.nextOffset;
      }
      return { value: items, nextOffset: cursor };
    }

    default:
      return { error: new Error(`Unexpected RESP prefix byte: ${prefix}`), nextOffset: nextPos };
  }
};

class NativeRedisClient {
  constructor() {
    this.config = parseRedisUrl(process.env.REDIS_URL);
    this.socket = null;
    this.ready = false;
    this.closing = false;
    this.connectingPromise = null;
    this.reconnectTimer = null;
    this.reconnectDelay = RECONNECT_MIN_MS;
    this.readBuffer = Buffer.alloc(0);
    this.pendingQueue = [];
  }

  flushPending(err) {
    while (this.pendingQueue.length > 0) {
      const pending = this.pendingQueue.shift();
      clearTimeout(pending.timer);
      pending.reject(err);
    }
    this.readBuffer = Buffer.alloc(0);
  }

  scheduleReconnect() {
    if (this.closing || this.reconnectTimer) return;
    const delay = this.reconnectDelay;
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, RECONNECT_MAX_MS);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch(() => {});
    }, delay);
    // Do not keep Node event loop alive solely for reconnect attempts
    if (this.reconnectTimer.unref) this.reconnectTimer.unref();
  }

  sendRaw(args) {
    return new Promise((resolve, reject) => {
      if (!this.socket || this.socket.destroyed) {
        reject(new Error("Redis socket is not connected"));
        return;
      }

      const entry = { resolve, reject, timedOut: false, timer: null };
      entry.timer = setTimeout(() => {
        // Keep queue slot intact to preserve Redis TCP FIFO ordering; discard late reply or force reconnect
        entry.timedOut = true;
        reject(new Error(`Redis command timed out: ${args[0]}`));
      }, COMMAND_TIMEOUT_MS);

      this.pendingQueue.push(entry);
      try {
        this.socket.write(encodeRespCommand(args));
      } catch (err) {
        const idx = this.pendingQueue.indexOf(entry);
        if (idx !== -1) this.pendingQueue.splice(idx, 1);
        clearTimeout(entry.timer);
        reject(err);
      }
    });
  }

  async connect() {
    if (this.ready && this.socket && !this.socket.destroyed) return true;
    if (this.connectingPromise) return this.connectingPromise;

    this.closing = false;
    this.config = parseRedisUrl(process.env.REDIS_URL);

    this.connectingPromise = new Promise((resolve) => {
      const { host, port, tls: useTls, username, password, db } = this.config;
      const socket = useTls
        ? tls.connect({
            host,
            port,
            minVersion: "TLSv1.2",
            ...(net.isIP(host) ? {} : { servername: host }),
          })
        : net.createConnection({ host, port });

      this.socket = socket;
      socket.setNoDelay(true);
      socket.setKeepAlive(true, 10000);

      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        this.connectingPromise = null;
        resolve(ok);
      };

      socket.once(useTls ? "secureConnect" : "connect", async () => {
        try {
          if (password) {
            if (username) {
              await this.sendRaw(["AUTH", username, password]);
            } else {
              await this.sendRaw(["AUTH", password]);
            }
          }
          if (db > 0) {
            await this.sendRaw(["SELECT", String(db)]);
          }
          await this.sendRaw(["PING"]);
          this.ready = true;
          this.reconnectDelay = RECONNECT_MIN_MS;
          console.log(`✅ Redis Connected (${host}:${port}, DB ${db})`);
          finish(true);
        } catch (err) {
          console.warn("⚠️ Redis handshake failed:", err.message);
          this.ready = false;
          socket.destroy();
          this.scheduleReconnect();
          finish(false);
        }
      });

      socket.on("data", (chunk) => {
        this.readBuffer =
          this.readBuffer.length === 0 ? chunk : Buffer.concat([this.readBuffer, chunk]);

        while (this.readBuffer.length > 0) {
          const parsed = parseRespValue(this.readBuffer, 0);
          if (!parsed) break;

          this.readBuffer = this.readBuffer.subarray(parsed.nextOffset);
          const pending = this.pendingQueue.shift();
          if (pending && !pending.timedOut) {
            clearTimeout(pending.timer);
            if (parsed.error) pending.reject(parsed.error);
            else pending.resolve(parsed.value);
          }
        }
      });

      socket.on("error", (err) => {
        if (this.ready || !settled) {
          console.warn(`⚠️ Redis connection error (${host}:${port}): ${err.message}`);
        }
        this.ready = false;
        this.flushPending(err);
        finish(false);
      });

      socket.on("close", () => {
        const wasReady = this.ready;
        this.ready = false;
        this.flushPending(new Error("Redis connection closed"));
        if (wasReady && !this.closing) {
          console.warn("⚠️ Redis disconnected — attempting reconnect...");
        }
        if (!this.closing) this.scheduleReconnect();
        finish(false);
      });
    });

    return this.connectingPromise;
  }

  async command(...args) {
    if (!this.ready) return null;
    return this.sendRaw(args);
  }

  async close() {
    this.closing = true;
    this.ready = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket && !this.socket.destroyed) {
      try {
        await this.sendRaw(["QUIT"]).catch(() => {});
      } finally {
        this.socket.destroy();
      }
    }
  }
}

const redisClient = new NativeRedisClient();

export const connectRedis = () => redisClient.connect();
export const isRedisConnected = () => redisClient.ready;
export const closeRedis = () => redisClient.close();
export const sendRedisCommand = (...args) => redisClient.command(...args);

/**
 * Fetch cached JSON value by key. Fails open (returns null) if Redis is unavailable.
 */
export const getCache = async (key) => {
  if (!isRedisConnected()) return null;
  try {
    const raw = await redisClient.command("GET", key);
    if (raw === null || raw === undefined) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Redis GET error (${key}):`, err.message);
    return null;
  }
};

/**
 * Store JSON-serializable data with TTL in seconds. Fails open silently on error.
 */
export const setCache = async (key, value, ttlSeconds = 60) => {
  if (!isRedisConnected()) return false;
  try {
    const payload = JSON.stringify(value);
    if (ttlSeconds > 0) {
      await redisClient.command("SET", key, payload, "EX", String(ttlSeconds));
    } else {
      await redisClient.command("SET", key, payload);
    }
    return true;
  } catch (err) {
    console.warn(`Redis SET error (${key}):`, err.message);
    return false;
  }
};

/**
 * Delete one or more exact cache keys.
 */
export const delCache = async (...keys) => {
  if (!isRedisConnected() || keys.length === 0) return 0;
  try {
    return await redisClient.command("DEL", ...keys);
  } catch (err) {
    console.warn("Redis DEL error:", err.message);
    return 0;
  }
};

/**
 * Non-blocking pattern invalidation using SCAN so large keyspaces never block Redis.
 */
export const delCacheByPattern = async (pattern) => {
  if (!isRedisConnected()) return 0;
  try {
    let cursor = "0";
    let totalDeleted = 0;
    do {
      const reply = await redisClient.command("SCAN", cursor, "MATCH", pattern, "COUNT", "100");
      if (!Array.isArray(reply) || reply.length < 2) break;
      cursor = String(reply[0]);
      const keys = reply[1];
      if (Array.isArray(keys) && keys.length > 0) {
        const deleted = await redisClient.command("DEL", ...keys);
        totalDeleted += Number(deleted || 0);
      }
    } while (cursor !== "0");
    return totalDeleted;
  } catch (err) {
    console.warn(`Redis SCAN/DEL error (${pattern}):`, err.message);
    return 0;
  }
};

/**
 * Read-through cache wrapper for controllers. Sets X-Cache: HIT | MISS header.
 */
export const withCache = async (res, key, ttlSeconds, fetcher) => {
  const cached = await getCache(key);
  if (cached !== null) {
    if (res) res.set("X-Cache", "HIT");
    return cached;
  }

  const freshData = await fetcher();
  if (res) res.set("X-Cache", "MISS");
  if (freshData !== undefined && freshData !== null) {
    await setCache(key, freshData, ttlSeconds);
  }
  return freshData;
};

/**
 * Invalidate multiple cache namespaces (e.g. "products", "dashboard", "reports").
 */
export const invalidateScopes = async (...prefixes) => {
  await Promise.all(prefixes.map((prefix) => delCacheByPattern(`${prefix}:*`)));
};

/**
 * Atomic fixed-window counter via Lua EVAL for rate limiting.
 */
export const incrementRateLimit = async (key, windowSeconds) => {
  if (!isRedisConnected()) return null;
  const lua = `
    local current = redis.call("INCR", KEYS[1])
    if current == 1 then
      redis.call("EXPIRE", KEYS[1], ARGV[1])
    end
    local ttl = redis.call("TTL", KEYS[1])
    return {current, ttl}
  `;
  try {
    const result = await redisClient.command("EVAL", lua, "1", key, String(windowSeconds));
    if (!Array.isArray(result) || result.length < 2) return null;
    return { count: Number(result[0]), ttl: Number(result[1]) };
  } catch (err) {
    console.warn(`Redis rate limit error (${key}):`, err.message);
    return null;
  }
};

/**
 * Store a logged-out JWT in Redis until its expiration timestamp.
 */
export const blacklistToken = async (token, ttlSeconds) => {
  if (!isRedisConnected() || !token || ttlSeconds <= 0) return false;
  try {
    await redisClient.command("SET", `blacklist:token:${token}`, "1", "EX", String(Math.ceil(ttlSeconds)));
    return true;
  } catch (err) {
    console.warn("Redis blacklist SET error:", err.message);
    return false;
  }
};

/**
 * Check if a JWT has been invalidated via logout. Fails open if Redis is down.
 */
export const isTokenBlacklisted = async (token) => {
  if (!isRedisConnected() || !token) return false;
  try {
    const exists = await redisClient.command("EXISTS", `blacklist:token:${token}`);
    return Number(exists) === 1;
  } catch (err) {
    console.warn("Redis blacklist check error:", err.message);
    return false;
  }
};

export default {
  connectRedis,
  isRedisConnected,
  closeRedis,
  sendRedisCommand,
  getCache,
  setCache,
  delCache,
  delCacheByPattern,
  withCache,
  invalidateScopes,
  incrementRateLimit,
  blacklistToken,
  isTokenBlacklisted,
};
