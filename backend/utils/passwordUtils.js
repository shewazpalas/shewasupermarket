import crypto from "crypto";

/**
 * Hash a plain text password using cryptographic PBKDF2 with SHA-512 and random salt
 * Format: salt:hash
 */
export const hashPassword = (password) => {
  if (!password) return "";
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
};

/**
 * Compare input password with stored password
 * Supports both modern salt:hash format and legacy plain text passwords seamlessly
 */
export const comparePassword = (inputPassword, storedPassword) => {
  if (!inputPassword || !storedPassword) return false;

  // If password was hashed in salt:hash format
  if (storedPassword.includes(":") && storedPassword.length > 32) {
    const [salt, originalHash] = storedPassword.split(":");
    const testHash = crypto.pbkdf2Sync(inputPassword, salt, 1000, 64, "sha512").toString("hex");
    return testHash === originalHash;
  }

  // Backward-compatibility: plain text match for previously created users
  return inputPassword === storedPassword;
};

export default {
  hashPassword,
  comparePassword,
};

