# FoodHub

A full-stack food ordering web application built with **Angular**, **Spring Boot**, and **PostgreSQL**, targeting a real, cash-on-delivery (**COD**) v1.0 release for customers and restaurant owners.

---

## Project Status (Honest Scope)

FoodHub is being built iteratively toward a **Real Shippable MVP (`v1.0`)** — neither a read-only demo nor an over-scoped enterprise platform.

### Working Today (Phases 1–5 Complete — Ready for Containerization & Deploy)
- **Public restaurant storefront (`/restaurants`):** search by restaurant or cuisine, dynamic cuisine filter chips, open/closed status badges, delivery fees in `EGP`, keyboard-accessible focus states, and loading/empty/error states.
- **Restaurant menu & single-restaurant cart (`/restaurants/:id/menu`, `/cart`):** reactive route parameters, `GET /api/restaurants/{id}` + `/menu` loading, dynamic meal categories, ingredients & out-of-stock notes, Add-to-Cart & inline `1..20` quantity steppers (disabled when closed or unavailable), sticky desktop cart sidebar, mobile sticky cart bar, and BR-01 Clear-Cart confirmation modal when switching restaurants.
- **Authentication & Role/Ownership Security (`/login`, `/register`, `/owner`):** Spring Security + stateless **JWT Bearer** (`HS256`) + BCrypt hashing, `CUSTOMER` & `OWNER` roles, Angular `AuthService` + `authInterceptor` + `authGuard`/`ownerGuard`, `returnUrl` preservation across login/register, and strict server-enforced ownership on every customer and owner endpoint (`BR-09`).
- **Customer delivery addresses, atomic COD checkout & My Orders (`/checkout`, `/orders`, `/orders/:id`):** saved customer addresses (`GET/POST/DELETE /api/addresses`), atomic `@Transactional` `POST /api/orders` with server-side `BigDecimal` subtotal/total calculation (`BR-03/04/07`), open-restaurant & meal-availability enforcement (`409` `RESTAURANT_CLOSED` / `ITEM_UNAVAILABLE`, `BR-05`), historical meal/price/address snapshots (`BR-06`), newest-first **My Orders** history, and **Order Detail** with 4-step `OrderProgressStepper` (`Placed → Accepted → Preparing → Ready` or `Rejected`) and manual Refresh.
- **Thin Owner Portal (`/owner`):** dark operational sidebar with 1-click kitchen Open/Close toggle (`PATCH /api/owner/restaurant/open`), **Incoming Orders** queue with status filter chips (`GET /api/owner/orders`) and strict `BR-10` status transitions (`PLACED → ACCEPTED → PREPARING → READY` or `PLACED → REJECTED`, invalid jumps rejected with `409 INVALID_STATUS_TRANSITION`), plus **Menu Management** (`GET/POST/PUT /api/owner/menu`, `PATCH /api/owner/menu/{itemId}/availability` with optional out-of-stock ingredients).
- **404 fallback page (`**`):** clean not-found view with navigation back to `/restaurants`.
- **REST API (`foodhub`):** `GET /api/health`, `GET /api/restaurants/**`, `POST /api/auth/register|login`, `GET /api/auth/me`, `GET/POST/DELETE /api/addresses`, `POST/GET /api/orders`, `GET /api/orders/{id}`, `GET /api/owner/restaurant`, `PATCH /api/owner/restaurant/open`, `GET /api/owner/orders`, `PATCH /api/owner/orders/{id}/status`, `GET/POST/PUT /api/owner/menu`, `PATCH /api/owner/menu/{id}/availability`, centralized CORS (`CORS_ALLOWED_ORIGINS`), and global RFC 9457 `ProblemDetail` error handling.
- **Database migrations & isolated test DB:** **Flyway** (`V1__init_schema.sql`, `V2__users_and_ownership.sql`, `V3__addresses_and_orders.sql`) + Hibernate `ddl-auto: validate` + separated dev-only repeatable seed (`8` restaurants / `64` meals) + optional dev-only owner seeder (`DEV_SEED_ENABLED=false` by default) + dedicated `test` profile targeting isolated `foodhub_test` DB + `docker-compose.yml` for PostgreSQL 19 (auto-creating `foodhub_test`).
- **Quality gates & CI:** 14 Spring Boot MockMvc integration tests (running against isolated `foodhub_test`) + 17 Angular Vitest unit tests + responsive QA verified at Desktop `1280px` & Mobile `375px` with zero console errors + GitHub Actions CI (`.github/workflows/ci.yml`).
- **Design system & UX prototype (`ux/`):** WCAG AA color/typography tokens (`ux/DESIGN.md`) and full interactive MVP prototype (`ux/index.html`).

### Planned for `v1.0` (Final Deploy Phase — see [docs/to-do-plan.md](docs/to-do-plan.md))
- **Phase 6 — Packaging & Live Deploy:** multi-stage Dockerfiles, GitHub push, live production deployment, and end-to-end smoke test.

### Deliberately Deferred (`v1.1` / `v2.0`)
- Online payment gateways, refunds, and tax invoicing.
- Delivery-driver accounts, live GPS/map tracking (`OUT_FOR_DELIVERY` / `DELIVERED`).
- WebSockets / push / email / SMS notifications.
- Quantity-based ERP inventory / automatic ingredient deduction.
- Multi-restaurant carts, coupons, reviews, loyalty, analytics dashboards, microservices, or Kubernetes.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Angular 22 (`foodAngular`), Standalone Components + Signals, `@angular/ssr`, TypeScript 6, Vitest 5 |
| **Backend** | Spring Boot 4.2 (`foodhub`), Java 25 (Maven Wrapper), Spring WebMVC, Spring Data JPA, Flyway, Bean Validation |
| **Database** | PostgreSQL 19 (Docker Compose `docker-compose.yml` or local PostgreSQL 19) + Flyway migrations (`V1__init_schema.sql`) |
| **Design / Docs** | `ux/DESIGN.md`, `ux/index.html`, `docs/what-is-done.md`, `docs/to-do-plan.md` |

---

## Repository Structure

```text
FoodHub/
├── foodhub/        # Spring Boot REST API & JPA entities
├── foodAngular/    # Angular 22 frontend application
├── database/       # Local PostgreSQL scripts, README, and seed SQL (raw data/ is git-ignored)
├── ux/             # Design contract (DESIGN.md) and interactive UX prototype (index.html)
├── docs/           # Progress log (what-is-done.md) and master roadmap (to-do-plan.md)
├── docker-compose.yml # PostgreSQL 19 container setup for zero-friction local dev
├── .env.example    # Environment variables template (copy to .env)
└── .gitignore      # Monorepo ignore rules
```

---

## Quick Start (Local Development)

### Prerequisites
- **Java 25+** (for `foodhub`, via included Maven Wrapper `./mvnw` / `.\mvnw.cmd`)
- **Node.js 22+ & npm** (for `foodAngular`)
- **Docker** *(recommended)* **or** a local **PostgreSQL 19** server with a `foodhub` database

### 1. Configure environment variables
Copy the template file and set your local database credentials:

```powershell
Copy-Item .env.example .env
# Edit .env and set DB_PASSWORD to your PostgreSQL password
```

*(On macOS/Linux: `cp .env.example .env`)*

### 2. Start PostgreSQL
Choose **either** Docker Compose (recommended on machines with Docker) **or** your local PostgreSQL 19 service:

**Option A — Docker Compose (recommended):**
```powershell
docker compose up -d
```

**Option B — Local PostgreSQL 19 (Windows without Docker):**
Ensure your PostgreSQL 19 server is running on `localhost:5432` with a `foodhub` database (or use `.\database\start.ps1` if using the project-local cluster; see [database/README.md](database/README.md)).

### 3. Run the Spring Boot backend (`http://localhost:8080`)
On startup, **Flyway** automatically applies schema migrations (`db/migration`) and — when `FLYWAY_LOCATIONS` includes `classpath:db/dev-seed` (enabled in `.env.example`, off by default in production) — seeds all 8 sample restaurants and 64 meals idempotently:

```powershell
cd foodhub
.\mvnw.cmd spring-boot:run
```

Verify the API responds:
- `http://localhost:8080/api/health`
- `http://localhost:8080/api/restaurants`

### 4. Run the Angular frontend (`http://localhost:4200`)
In a separate terminal:

```powershell
cd foodAngular
npm install
npm start
```

Open `http://localhost:4200/restaurants` in your browser.

---

## Environment Variables

Store local values in `.env` (git-ignored) or export them in your shell / deployment platform. Never commit real credentials.

| Variable | Required | Default (local) | Description |
|---|---|---|---|
| `DB_NAME` | Docker Compose | `foodhub` | PostgreSQL database name created by `docker-compose.yml` |
| `DB_PORT` | Docker Compose | `5432` | Host port mapped to PostgreSQL in `docker-compose.yml` |
| `DB_URL` | Yes (prod) | `jdbc:postgresql://localhost:5432/foodhub` | JDBC PostgreSQL connection URL |
| `TEST_DB_URL` | No | `jdbc:postgresql://localhost:5432/foodhub_test` | Isolated PostgreSQL database URL used by Spring Boot tests (`@ActiveProfiles("test")`) |
| `DB_USERNAME` | Yes (prod) | `postgres` | PostgreSQL database username |
| `DB_PASSWORD` | Yes | *(empty)* | PostgreSQL database password |
| `FLYWAY_LOCATIONS` | No | `classpath:db/migration` | Flyway migration locations. Add `,classpath:db/dev-seed` in local dev only; keep default in production |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:4200` | Comma-separated allowed frontend origins for `/api/**` |
| `JWT_SECRET` | Yes | *(empty — required)* | Random HS256 JWT signing secret (at least 32 bytes) |
| `JWT_EXPIRATION_SECONDS` | No | `86400` | JWT token lifetime in seconds (default 24 hours) |
| `DEV_SEED_ENABLED` | No | `false` | Set `true` in local dev only to seed sample owner accounts (`owner.napoli@foodhub.local`, `owner.cedar@foodhub.local`); keep `false` in production |
| `DEV_OWNER_PASSWORD` | No | `OwnerDev123!` | Password used only when `DEV_SEED_ENABLED=true` in local dev |

---

## Testing & Build Commands

### Backend (`foodhub`)
Backend integration tests use the `test` Spring profile (`application-test.yaml`) and run against an isolated `foodhub_test` PostgreSQL database (auto-created by `docker-compose.yml`, or run `CREATE DATABASE foodhub_test;` once on a local PostgreSQL server) so they never touch your primary `foodhub` data:

```powershell
cd foodhub
.\mvnw.cmd test
```

### Frontend (`foodAngular`)
```powershell
cd foodAngular
npm test -- --watch=false
npm run build
```

> **Current status note (2026-12-26):** All 14 Spring Boot MockMvc tests (`.\mvnw.cmd test` against isolated `foodhub_test`), all 17 Angular Vitest unit tests (`npm test -- --watch=false`), the Angular production build (`npm run build`), and responsive QA (`1280px` & `375px`, 0 console errors) pass. GitHub Actions CI is configured in `.github/workflows/ci.yml`.

---

## Project Tracking

- Current progress, verified checks, and known gaps: [docs/what-is-done.md](docs/what-is-done.md)
- Actionable roadmap & checklist to `v1.0`: [docs/to-do-plan.md](docs/to-do-plan.md)
