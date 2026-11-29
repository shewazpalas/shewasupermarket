# 🚀 Shewa Supermarket — Production Deployment Guide (Netlify + Render + Neon + Upstash)

## Step 1: Push Latest Changes to GitHub
```fish
cd /home/mamush/Desktop/suppermarket
git add .
git commit -m "Add netlify.toml and deploy guide"
git push
```

## Step 2: Generate `JWT_SECRET`
```fish
openssl rand -hex 32
```
Save the generated 64-character secret for Render's `JWT_SECRET` environment variable (keep it private!).

## Step 3: Create PostgreSQL Database on [Neon.tech](https://neon.tech)
1. Sign in with GitHub -> **Create a project** (`shewa-supermarket`).
2. Copy the **Connection String** (`postgresql://...?sslmode=require`) -> this is your **`DATABASE_URL`**.

## Step 4: Create Redis Cache on [Upstash.com](https://upstash.com)
1. Sign in with GitHub -> **Create Database** (`shewa-redis`, Free tier).
2. Under **Connect** -> **Node.js / URL**, copy `rediss://default:...@...upstash.io:6379` -> this is your **`REDIS_URL`**.

## Step 5: Deploy Backend on [Render.com](https://render.com)
1. Sign in with GitHub -> **New +** -> **Web Service** -> select `shewazpalas/shewasupermarket`.
2. Configure:
   - **Name:** `shewa-supermarket-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
3. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(Neon URL from Step 3)*
   - `DB_SSL` = `true`
   - `REDIS_URL` = *(Upstash `rediss://...` URL from Step 4)*
   - `JWT_SECRET` = *(Secret from Step 2)*
4. Click **Deploy Web Service**.
5. Once live, open your Render URL (e.g. `https://shewa-supermarket-api.onrender.com`) and verify `"status": "ok"` and `"redis": "connected"`.

## Step 6: Deploy Frontend on [Netlify](https://app.netlify.com)
1. Sign in with GitHub -> **Add new project** -> **Import an existing project** -> select `shewazpalas/shewasupermarket`.
2. Verify build settings (auto-loaded from `netlify.toml`):
   - **Base directory:** `frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. Add **Environment Variable**:
   - **Key:** `VITE_API_BASE_URL`
   - **Value:** `https://your-render-url.onrender.com` *(no trailing slash `/`)*
4. Click **Deploy site** and copy your Netlify URL (e.g. `https://shewasupermarket.netlify.app`).

## Step 7: Lock CORS on Render
1. Go back to **Render Dashboard -> `shewa-supermarket-api` -> Environment**.
2. Add:
   - `CORS_ORIGIN` = `https://your-netlify-url.netlify.app` *(no trailing slash `/`)*
3. Save changes and wait ~30s for Render to redeploy.
4. Open your Netlify URL and register (`shewaabebayehu23@gmail.com` automatically gets `admin` role on DB init).

