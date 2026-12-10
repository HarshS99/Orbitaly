# Orbitly 2.0 — Vercel Deployment Guide

Orbitly uses a zero-subscription JSON persistence layer. This keeps local development and
deployment free, with one important limitation:

> **Vercel filesystem storage is temporary.** Data written to `/tmp` may disappear when a
> serverless instance restarts or scales. For durable production data, use a hosted database.

## 1. Push the repository

The project is available at:

```text
https://github.com/HarshS99/Orbitaly
```

## 2. Import into Vercel

1. Open <https://vercel.com>.
2. Sign in with GitHub.
3. Select **Add New → Project**.
4. Import `HarshS99/Orbitaly`.
5. Keep the default Next.js settings.
6. Use:
   - Build command: `npm run build`
   - Install command: `npm install`
   - Output: Next.js default

## 3. Configure environment variables

Add these variables in **Vercel → Project Settings → Environment Variables**:

| Variable | Required | Purpose |
|---|---:|---|
| `AUTH_SECRET` | Yes | Auth.js signing and encryption secret |
| `NEXTAUTH_URL` | Yes | Production URL |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical public URL |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth client secret |
| `AI_PROVIDER` | Optional | `groq`, `gemini`, or `openai` |
| `GROQ_API_KEY` | Optional | Groq API key |
| `GEMINI_API_KEY` | Optional | Gemini API key |
| `OPENAI_API_KEY` | Optional | OpenAI API key |
| `NEWS_PROVIDER` | Optional | `rss` or `gnews` |
| `GNEWS_API_KEY` | Optional | GNews API key |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret |

Generate a secure auth secret:

```bash
openssl rand -base64 32
```

Example production values:

```env
AUTH_SECRET=replace-with-generated-secret
NEXTAUTH_URL=https://your-project.vercel.app
NEXT_PUBLIC_APP_URL=https://your-project.vercel.app
AI_PROVIDER=groq
GROQ_MODEL=openai/gpt-oss-20b
```

Do not add `ORBITLY_DATA_DIR` on Vercel. The application automatically uses `/tmp/orbitly-data`.

## 4. Configure Google OAuth

In Google Cloud Console, add:

```text
https://your-project.vercel.app/api/auth/callback/google
```

If you add a custom domain, add the equivalent callback URL for that domain.

## 5. Deploy

Click **Deploy**. Vercel will run `npm run build`, generate the application, and publish it.

## 6. Verify the deployment

Check:

- `/` returns the home page.
- `/signup` creates an account.
- `/login` signs in with credentials.
- `/api/news` returns JSON.
- `/api/astrology/horoscope` returns a horoscope.
- `/api/support/faq` returns FAQs.
- `/sitemap.xml` and `/robots.txt` return valid metadata.

## 7. Custom domain

1. Open **Project Settings → Domains**.
2. Add your domain.
3. Configure the DNS records shown by Vercel.
4. Update:

   ```env
   NEXTAUTH_URL=https://your-domain.com
   NEXT_PUBLIC_APP_URL=https://your-domain.com
   ```

5. Redeploy and update the Google OAuth callback.

## Production persistence warning

JSON storage is intentionally subscription-free and works for demos, local use, and
proof-of-concept deployments. It is not suitable for durable multi-instance production
because serverless instances do not share a persistent filesystem.
