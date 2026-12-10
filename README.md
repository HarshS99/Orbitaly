<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:102A43,50:0F766E,100:D6A84B&height=220&section=header&text=ORBITLY&fontSize=72&fontColor=FFFFFF&animation=fadeIn&fontAlignY=38&desc=Discover%20the%20world.%20Explore%20your%20universe.&descSize=18&descAlignY=58" width="100%" alt="Orbitly banner" />

# 🌌 Orbitly 2.0

### A full-stack intelligence platform for news, astrology, AI, and personal insights

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![JSON Storage](https://img.shields.io/badge/JSON-Storage-0F766E?style=for-the-badge&logo=json&logoColor=white)](#-data-storage)
[![Auth.js](https://img.shields.io/badge/Auth.js-v5-000000?style=for-the-badge&logo=auth0&logoColor=white)](https://authjs.dev/)
[![License](https://img.shields.io/badge/License-Proprietary-D6A84B?style=for-the-badge)](#license)

<br/>

[**Explore Features**](#-feature-universe) · [**Quick Start**](#-quick-start) · [**Architecture**](#-system-architecture) · [**API Reference**](#-api-reference) · [**Deployment**](#-production-deployment)

<br/>

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&pause=1200&color=0F766E&center=true&vCenter=true&width=720&lines=Verified+news%2C+curated+for+you;Astronomy-powered+Kundli+%26+horoscopes;AI+assistant+with+personal+context;Secure+accounts%2C+saved+data%2C+smart+digests" alt="Orbitly capabilities" />

</div>

---

## ✨ Feature Universe

<table>
<tr>
<td width="50%" valign="top">

### 📰 Intelligent News

- RSS and GNews-compatible ingestion
- 60-word editorial summaries
- Category, search, trending, and personalized feeds
- Saved articles and reading history
- Automatic provider fallback

</td>
<td width="50%" valign="top">

### 🪐 Astrology & Astronomy

- Kundli chart generation
- Planetary houses and positions
- Daily horoscope insights
- Compatibility and numerology tools
- Shareable astrology reports

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🤖 Orbitly AI

- Context-aware assistant
- English and Hindi responses
- Groq, Gemini, or OpenAI providers
- Conversation history
- Personalized recommendations

</td>
<td width="50%" valign="top">

### 🔐 Secure Accounts

- Credentials and Google OAuth
- Email verification and password recovery
- Role-based admin access
- Session-protected APIs
- Secure password hashing

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🎛️ Personal Dashboard

- Light and dark themes
- Adjustable text scale
- Saved Kundli charts
- Notification preferences
- Daily digest settings

</td>
<td width="50%" valign="top">

### 🛟 Support & Admin

- FAQ and support ticket workflow
- Live chat-style conversations
- Admin analytics and moderation
- News and user management
- Audit activity tracking

</td>
</tr>
</table>

---

## 🧭 System Architecture

```mermaid
flowchart LR
    User([User / Mobile / Desktop]) --> UI[Next.js 15 App Router]
    UI --> Auth[Auth.js v5]
    UI --> API[Server Route Handlers]

    Auth --> Store[(JSON Data Store)]
    API --> Store
    API --> News[News Providers]
    API --> Astro[Astronomy Engine]
    API --> AI[AI Provider]
    API --> Cloud[Cloudinary]

    News --> RSS[RSS Feeds]
    News --> GNews[GNews API]
    AI --> Groq[Groq]
    AI --> Gemini[Gemini]
    AI --> OpenAI[OpenAI]

    Mongo --> Profile[Users & Preferences]
    Mongo --> Content[News & Saved Items]
    Mongo --> Support[Tickets & Conversations]
```

### 🧱 Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 App Router |
| UI | React 19, TypeScript 5.8, Tailwind CSS 4 |
| Components | Radix UI, Lucide Icons |
| Authentication | Auth.js v5, bcryptjs |
| Database | Subscription-free JSON file storage |
| Astronomy | `astronomy-engine` |
| AI | Groq, Google Gemini, OpenAI |
| Media | Cloudinary |
| Validation | Zod |
| Testing | Vitest |
| Linting | ESLint 9 |

---

## 💾 Data Storage

Orbitly uses a shared JSON-file adapter instead of a paid database service.

- Local data is stored in `.data/`.
- Set `ORBITLY_DATA_DIR` to use another local directory.
- Vercel automatically stores temporary data in `/tmp/orbitly-data`.
- The adapter supports create, read, update, delete, filtering, sorting, projections,
  update operators, counts, and aggregates.

> **Production warning:** Vercel serverless instances can restart or scale independently,
> so temporary JSON data may be lost. Use a durable hosted database before launching a
> production application that requires permanent user data.

---

## 🔄 End-to-End Workflows

### Account Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant UI as Orbitly UI
    participant API as Registration API
    participant DB as JSON Store
    participant Auth as Auth.js

    User->>UI: Submit signup form
    UI->>API: POST /api/auth/register
    API->>DB: Validate user and hash password
    DB-->>API: Create account + preferences
    API-->>UI: Account created
    UI->>Auth: Sign in with credentials
    Auth->>DB: Verify credentials
    Auth-->>UI: Secure session
    UI-->>User: Redirect to dashboard
```

### News Discovery

```mermaid
flowchart TD
    A[Open Home / News] --> B{Configured provider?}
    B -->|GNews| C[Fetch GNews articles]
    B -->|RSS| D[Fetch RSS feeds]
    C --> E[Normalize article data]
    D --> E
    E --> F[Generate 60-word summaries]
    F --> G[Store or update JSON data]
    G --> H[Render personalized feed]
    H --> I[Save / Search / Read article]
```

### Astrology Report

```mermaid
flowchart LR
    A[Enter birth details] --> B[Validate inputs]
    B --> C[Calculate planetary positions]
    C --> D[Compute houses and aspects]
    D --> E[Generate Kundli visualization]
    E --> F[Create interpretations]
    F --> G[Save or share report]
```

### AI Conversation

```mermaid
sequenceDiagram
    actor User
    participant App as Orbitly
    participant API as AI Route
    participant Provider as Selected LLM
    participant DB as JSON Store

    User->>App: Send message
    App->>API: POST /api/ai/chat
    API->>DB: Load conversation context
    API->>Provider: Generate response
    Provider-->>API: AI response
    API->>DB: Save messages
    API-->>App: Stream/render response
    App-->>User: Display answer
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js **20 LTS or newer**
- npm **10 or newer**
- No database subscription is required
- Optional API keys for Google OAuth, AI, news, email, or Cloudinary

### 1. Clone the repository

```bash
git clone https://github.com/HarshS99/Orbitaly.git
cd Orbitaly
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your real values. The minimum local setup requires `AUTH_SECRET`.

Generate a secure auth secret:

```bash
openssl rand -base64 32
```

### 4. Seed optional demo data

```bash
npm run seed
```

> Review the seed script before running it in production. Change every seeded credential immediately.

### 5. Start the development server

```bash
npm run dev
```

Open **http://localhost:3000**.

---

## 🔐 Environment Reference

| Variable | Required | Description |
|---|---:|---|
| `ORBITLY_DATA_DIR` | No | Local JSON storage directory; defaults to `.data` |
| `AUTH_SECRET` | Yes | Auth.js encryption/signing secret |
| `NEXTAUTH_URL` | Yes | Canonical application URL |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth client secret |
| `AI_PROVIDER` | No | `groq`, `gemini`, or `openai` |
| `GROQ_API_KEY` | No | Groq API credential |
| `GROQ_MODEL` | No | Groq model identifier |
| `GEMINI_API_KEY` | No | Gemini API credential |
| `GEMINI_MODEL` | No | Gemini model identifier |
| `OPENAI_API_KEY` | No | OpenAI API credential |
| `OPENAI_MODEL` | No | OpenAI model identifier |
| `NEWS_PROVIDER` | No | `rss` or `gnews` |
| `GNEWS_API_KEY` | No | GNews API credential |
| `NEWSAPI_KEY` | No | NewsAPI credential |
| `CLOUDINARY_CLOUD_NAME` | No | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | No | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | No | Cloudinary API secret |
| `SMTP_HOST` | No | SMTP server hostname |
| `SMTP_PORT` | No | SMTP server port |
| `SMTP_USER` | No | SMTP username |
| `SMTP_PASS` | No | SMTP password |
| `EMAIL_FROM` | No | Verification and recovery sender |
| `SUPPORT_AGENT_ONLINE` | No | Enables live-agent status |
| `NEXT_PUBLIC_APP_URL` | Yes | Public canonical URL |
| `NEXT_PUBLIC_APP_NAME` | No | Public application name |

> **Security:** Never expose server credentials through a `NEXT_PUBLIC_` variable.

---

## 📡 API Reference

| Area | Endpoint | Purpose |
|---|---|---|
| Auth | `/api/auth/[...nextauth]` | Login, logout, OAuth, sessions |
| Auth | `POST /api/auth/register` | Create account |
| Auth | `POST /api/auth/verify-email` | Verify email token |
| Auth | `POST /api/auth/forgot-password` | Request reset link |
| Auth | `POST /api/auth/reset-password` | Reset password |
| News | `GET /api/news` | Feed and category articles |
| News | `GET /api/news/search` | Search articles |
| News | `GET /api/news/trending` | Trending articles |
| News | `GET /api/news/categories` | Available categories |
| Astrology | `POST /api/astrology/kundli` | Generate Kundli |
| Astrology | `GET /api/astrology/horoscope` | Horoscope data |
| Astrology | `POST /api/astrology/compatibility` | Compatibility analysis |
| Astrology | `POST /api/astrology/numerology` | Numerology report |
| AI | `POST /api/ai/chat` | AI assistant conversation |
| User | `GET/PATCH /api/user/profile` | Profile management |
| User | `GET/PATCH /api/user/preferences` | Personal preferences |
| User | `GET /api/user/saved` | Saved content |
| Support | `GET /api/support/faq` | Frequently asked questions |
| Support | `GET/POST /api/support/tickets` | Support tickets |
| Admin | `GET /api/admin/dashboard` | Admin analytics |
| Admin | `GET/PATCH /api/admin/users` | User management |

---

## 🗂️ Project Structure

```text
Orbitly/
├── app/
│   ├── api/                    # Server route handlers
│   ├── astrology/              # Astrology and shared reports
│   ├── login/ signup/          # Authentication pages
│   ├── news/ search/ saved/    # Discovery and personal content
│   ├── profile/ notifications/ # Account experience
│   ├── support/ assistant/     # Help and AI experiences
│   └── admin/                  # Administrative dashboard
├── components/
│   ├── astrology/              # Kundli visualization
│   ├── layout/                 # Navigation and page shell
│   ├── providers/              # Session and app state
│   ├── support/                # Support widgets
│   └── ui/                     # Reusable UI primitives
├── config/                     # Site and localization configuration
├── lib/                        # Database, auth, security, and utilities
├── models/                     # Mongoose schemas
├── services/
│   ├── astrology/              # Astronomy calculations
│   ├── cloudinary.ts           # Media storage
│   ├── llm.ts                  # AI provider abstraction
│   └── news-provider.ts        # News ingestion
├── tests/                      # Vitest test suites
├── auth.ts                     # Auth.js configuration
└── DEPLOYMENT.md               # Production deployment guide
```

---

## 🧪 Quality Commands

```bash
# Static TypeScript validation
npm run typecheck

# ESLint checks
npm run lint

# Unit and integration tests
npm test

# Production build
npm run build

# Production server after build
npm start
```

### Validation Status

| Check | Result |
|---|---|
| TypeScript | ✅ Passing |
| ESLint | ✅ Passing |
| Vitest | ✅ 11 tests passing |
| Production build | ✅ 51 routes generated |

---

## 🌐 Production Deployment

Orbitly is ready for deployment on **Vercel**, **Railway**, or any Node.js platform that supports Next.js.

### Vercel

1. Import `HarshS99/Orbitaly` into Vercel.
2. Add all production environment variables.
3. Set `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to the production domain.
4. Deploy with the default Next.js preset.
5. Configure Google OAuth callback:

```text
https://your-domain.com/api/auth/callback/google
```

For the free Vercel deployment guide, read [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## 🛡️ Security Notes

- Keep `.env.local` out of source control.
- Rotate secrets before production launch.
- Use a durable database for production data that must survive serverless restarts.
- Validate every server-side request with Zod and authentication helpers.
- Use HTTPS for Auth.js cookies and OAuth callbacks.
- Never commit API keys, passwords, or database credentials.

---

## 🤝 Contributing

1. Fork the repository.
2. Create a feature branch:

   ```bash
   git checkout -b feature/your-feature
   ```

3. Make your changes and run:

   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

4. Open a pull request with a clear summary and test evidence.

---

## 📄 License

This project is currently proprietary. All rights reserved unless a separate license is added.

---

<div align="center">

**Built with curiosity, precision, and a little cosmic energy.**

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:102A43,50:0F766E,100:D6A84B&height=140&section=footer" width="100%" alt="Orbitly footer" />

</div>
