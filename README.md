# Aqua Bits Backend

Production-ready REST API for **Aqua Bits** — a social platform for aquarium and pet breeders.

Built with Node.js, Express, MongoDB/Mongoose, JWT (access + rotating refresh tokens), RBAC, Cloudinary media storage, and a clean modular MVC architecture.

## Stack

Express · MongoDB/Mongoose · JWT + Refresh Token Rotation · bcrypt · Cloudinary · Multer · Helmet · express-rate-limit · express-validator · Morgan · Winston · cookie-parser · CORS · express-mongo-sanitize · xss-clean · compression · Socket.io (real-time notifications)

## Getting Started

```bash
git clone <repo>
cd aqua-bits-backend
cp .env.example .env   # then fill in real values
npm install
npm run seed:superadmin    # creates the one and only Super Admin
npm run seed:categories    # optional: seeds Fish, Birds, Cats, Dogs, ...
npm run dev
```

The API boots at `http://localhost:5000`, with everything mounted under `/api/v1`. Health check: `GET /api/v1/health`.

### Docker

```bash
docker compose up --build
```

This starts the API plus a MongoDB container. Configure `.env` first — `docker-compose.yml` points `MONGO_URI` at the bundled Mongo service automatically.

## Architecture

```
src/
├── config/        # env, db, logger, cloudinary
├── constants/      # roles, statuses, enums — single source of truth
├── models/         # Mongoose schemas (one per collection)
├── middleware/      # auth, RBAC, error handling, rate limiting, security, upload
├── validators/      # express-validator chains per resource
├── services/        # token rotation, Cloudinary upload, notifications
├── controllers/      # request handlers, one file per resource
├── routes/         # route definitions, wired together in routes/index.js
├── seeds/         # seedSuperAdmin.js, seedCategories.js
├── socket/         # Socket.io setup for real-time notifications
├── app.js         # Express app + middleware pipeline
└── server.js        # HTTP server bootstrap
```

## Roles & Access

`Guest → User → Breeder → Super Admin`. Guests can browse everything read-only (feed, explore, search, posts, shorts, profiles) with no token. Any write action (like, comment, follow, upload, ...) requires a valid access token and returns `401 Unauthorized — Please login first.` otherwise.

- **User → Breeder**: submit an application (`POST /users/me/upgrade-to-breeder`); only the Super Admin can approve/reject it.
- **Follow rules**: only `User → Breeder` follows are allowed. Breeders can never follow anyone, and users can't follow other users — enforced in `user.controller.js` and the unique index on the `Follow` model.
- **Super Admin**: exactly one, created only via `npm run seed:superadmin`. There is no API endpoint that can create or promote an account to `super_admin`.

## Authentication

- Short-lived **access token** (JWT, default 15m) returned in the response body — the client sends it as `Authorization: Bearer <token>`.
- Long-lived **refresh token** (default 30d) set as an `httpOnly`, `sameSite=strict` cookie scoped to `/api/v1/auth`. Every refresh **rotates** the token and revokes the old one; re-use of an already-rotated token revokes all sessions for that user as a theft countermeasure.
- Passwords hashed with bcrypt (configurable salt rounds via `BCRYPT_SALT_ROUNDS`).

## Contact System

There is intentionally **no chat/inbox**. Each breeder profile exposes `GET /breeders/:id/contact` (requires login), which reveals phone/WhatsApp only after the user explicitly requests it — matching the "Contact Breeder" popup in the spec.

## Media Uploads

All uploads go through Multer (`memoryStorage`, MIME-type + size validated) and are streamed directly to Cloudinary — nothing is written to local disk in production.

## Error Format

Every error response follows:

```json
{ "success": false, "message": "...", "errors": [{ "field": "email", "message": "..." }] }
```

Every success response follows:

```json
{ "success": true, "message": "...", "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 42 } }
```

## What's Implemented vs. Stubbed

**Fully implemented:** auth (register/login/refresh-rotation/logout/logout-all/change-password), RBAC across all 4 roles, users, breeder applications + approval workflow, breeder profiles + contact reveal + analytics, posts (CRUD, feed algorithms, likes, shares), shorts (CRUD, likes), comments + nested replies, categories/sub-categories (Super Admin managed), follow system (User→Breeder only), reports, in-app notifications (+ Socket.io real-time push), unified search, site settings, and the full Super Admin surface (user moderation, breeder approval, content moderation, reports, ads, banners, global notifications, activity/audit logs, login history, device sessions).

**Intentionally lightweight / left as extension points:**
- Email/SMS OTP dispatch — the `OTP` model and verification flags exist; wire in a provider (SES, Twilio, etc.) in `services/`.
- Swagger/OpenAPI docs and `postman.json` — not generated in this pass; the route files are organized 1:1 with resources to make this straightforward to add (e.g. `swagger-jsdoc` reading route file comments).
- "Nearby" feed uses the user's stored district rather than live geo-radius queries, though the `Post`/`Breeder` schemas already have `2dsphere` indexes ready for `$geoNear` if you want true radius search.
- "Recommended" feed uses a simple featured+engagement heuristic rather than a personalization model.

## Deployment Notes

- Set `NODE_ENV=production` so cookies are marked `secure` and stack traces are hidden from error responses.
- Put a reverse proxy (Nginx/Caddy) or load balancer in front and keep `app.set("trust proxy", 1)` so rate limiting and `req.ip` logging see the real client IP.
- MongoDB indexes (`autoIndex`) are only built automatically outside production — run an explicit index sync step in your deploy pipeline for production.
