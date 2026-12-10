# Orbitly 2.0 — Production Deployment Guide (MongoDB Atlas + Vercel)

## 1. Create a MongoDB Atlas Cluster
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Click **Build a Database** and choose a **Free (M0)** or dedicated cluster in a region close to your Vercel deployment (e.g., `ap-south-1` Mumbai or `us-east-1`).
3. Wait for the cluster to finish provisioning.

## 2. Configure Database Access & Network
1. Under **Security → Database Access**, click **Add New Database User**.
   - Use **Password** authentication.
   - Assign **Read and write to any database** (scoped to the `orbitly` database in production if preferred).
   - Save the username and password securely.
2. Under **Security → Network Access**, add IP access:
   - For Vercel serverless functions (dynamic outbound IPs), add `0.0.0.0/0` or configure Vercel Private/Static IP peering if using an enterprise cluster.
3. Click **Connect → Drivers** on your cluster and copy the connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/orbitly?retryWrites=true&w=majority&appName=Orbitly
   ```

## 3. Environment Variables
Copy `.env.example` to `.env.local` for local use, and configure these keys in **Vercel → Project Settings → Environment Variables**:

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas SRV connection string |
| `AUTH_SECRET` | Yes | 32+ byte random string (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | Yes | Production URL (`https://your-domain.com`) |
| `AI_PROVIDER` | Recommended | `groq`, `gemini`, or `openai` |
| `GROQ_API_KEY` | Optional | Server-side Groq API key (OpenAI-compatible fast inference) |
| `GROQ_MODEL` | Optional | Default `openai/gpt-oss-20b` |
| `GEMINI_API_KEY` | Optional | Server-side Google Gemini API key |
| `OPENAI_API_KEY` | Optional | Server-side OpenAI API key |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth sign-in |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Optional | Image & support attachment CDN storage |
| `NEWS_PROVIDER` / `GNEWS_API_KEY` | Optional | `rss` (default) or `gnews` |
| `SUPPORT_AGENT_ONLINE` | Optional | `true` only when live human staff are monitoring |
| `NEXT_PUBLIC_APP_URL` | Yes | Public canonical URL for SEO/sitemap |

> **Security:** Never prefix `MONGODB_URI`, `AUTH_SECRET`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `CLOUDINARY_API_SECRET` with `NEXT_PUBLIC_`.

## 4. Connect GitHub to Vercel
1. Push your repository to GitHub (`.gitignore` already excludes `.env.local`, `.next/`, and `node_modules/`).
2. In the [Vercel Dashboard](https://vercel.com), click **Add New → Project** and import your GitHub repository.
3. Framework preset is automatically detected as **Next.js**.
4. Add all environment variables above for **Production** and **Preview**.

## 5. Deploy
1. Click **Deploy**. Vercel runs `npm run build` (`next build`) and deploys serverless route handlers under `/api/*`.
2. Optionally run the seed script once against Atlas from your local terminal to create an initial admin account:
   ```bash
   MONGODB_URI="mongodb+srv://..." npx tsx scripts/seed.ts
   ```
   Remember to immediately change seeded passwords in production!

## 6. Configure a Custom Domain
1. Go to **Project Settings → Domains** in Vercel.
2. Add your domain (e.g., `orbitly.app`) and configure the `A` / `CNAME` DNS records shown by Vercel.
3. Update `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to `https://orbitly.app` and redeploy.

## 7. Verify Production APIs
After deployment, verify:
- `GET https://<domain>/api/news` → returns JSON articles & `meta`
- `POST https://<domain>/api/astrology/kundli` → returns deterministic planetary coordinates & houses
- `GET https://<domain>/api/support/faq` → returns FAQs and accurate `humanAgentOnline` boolean
- `GET https://<domain>/sitemap.xml` and `/robots.txt` → returns valid XML & robots rules
- `GET https://<domain>/api/admin/dashboard` (unauthenticated) → returns `403` (confirming RBAC protection)
