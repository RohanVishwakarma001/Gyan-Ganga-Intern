# GYAN GANGA

A production-grade internship management & career-acceleration platform — tiered enrolment,
admin-curated projects, a quota-enforced application & approval pipeline, Razorpay payments,
automated branded emails + PDF offer letters / certificates, and built-in Resume & LinkedIn
optimizers.

Built from the technical blueprint (`GYAN_GANGA_Blueprint.pdf`).

```
React (Vite) + Tailwind + Framer Motion   ←→   Node + Express + Prisma   ←→   PostgreSQL
                                                 Razorpay · Cloudinary · Mail · LLM
```

---

## Highlights

- **Three-tier internship model** (1 / 2 / 3 months → 1 / 2 / 3 project quota), enforced **server-side**.
- **RBAC** (student / admin / super_admin) via signed JWT access + rotating refresh tokens.
- **Razorpay** order → checkout → HMAC signature verification → idempotent enrolment confirmation → webhook reconciliation.
- **Automated emails** at every milestone (verify, offer letter, application received, decision, certificate) via a retrying in-process queue, mirrored to in-app notifications.
- **PDF offer letters & certificates** generated with `pdf-lib`, with a public `/verify/:certId` page.
- **Resume & LinkedIn optimizers** — work offline with a deterministic ATS/keyword engine, and upgrade to an LLM (Claude) when an API key is present.
- **Secure file handling** — server-side MIME + size validation, Cloudinary signed uploads (local-disk fallback in dev).

## Zero-config dev mode

Every paid integration degrades gracefully so the whole product runs locally **without any external accounts**:

| Integration | With keys | Without keys (dev) |
|---|---|---|
| Database | Postgres (Neon) | Postgres via `docker compose up -d` |
| Payments | Razorpay live/test | Mock order + dev signature, full flow works |
| Storage | Cloudinary signed uploads | Local disk under `server/storage`, served at `/uploads` |
| Email | SMTP / Resend | Logged to console + written to `server/storage/mail` |
| Resume/LinkedIn AI | Claude API | Deterministic heuristic engine |

## Quick start

Prereqs: Node 18+, Docker (for local Postgres) **or** a Neon connection string.

```bash
# 1. Start a local Postgres (skip if you set DATABASE_URL to Neon)
docker compose up -d

# 2. Backend
cd server
cp .env.example .env          # dev defaults already work
npm install
npm run db:push               # create schema
npm run db:seed               # plans + admin user + sample projects
npm run dev                   # http://localhost:4000

# 3. Frontend (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Seeded admin login: **admin@gyanganga.dev / Admin@12345**

### Trying the full student flow locally

1. Register a student → check the server console (or `server/storage/mail`) for the verification link → verify.
2. Pick a plan → "Pay" (mock checkout auto-completes & verifies the dev signature) → offer letter is generated and emailed.
3. Browse projects → apply (resume upload) within your tier quota.
4. Log in as admin → Applications inbox → approve/reject → student gets the decision email.
5. Admin → issue a completion certificate → student can download it and recruiters can verify it at `/verify/:id`.

## Repo layout

```
gyan-ganga/
├── client/   # React + Vite frontend
├── server/   # Node + Express API (Prisma, services, jobs)
└── docker-compose.yml
```

See `server/.env.example` for every configurable key and how to switch each integration from dev → production.

## Roadmap status (per blueprint §19)

- **Phase 1 — Foundation:** ✅ auth, plans, Razorpay loop, offer-letter email
- **Phase 2 — Core engine:** ✅ project CRUD, tier-filtered catalogue, quota-checked applications, admin inbox, decisions
- **Phase 3 — Career tools:** ✅ resume & LinkedIn optimizers (heuristic + LLM)
- **Phase 4 — Premium:** ✅ verifiable certificates + public verify page, admin analytics; (referrals/coupons, audit log = future)
