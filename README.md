# FoodHub

[![FoodHub CI](https://github.com/abd-alluh/FoodHub/actions/workflows/ci.yml/badge.svg)](https://github.com/abd-alluh/FoodHub/actions/workflows/ci.yml)
[![Interactive Prototype](https://github.com/abd-alluh/FoodHub/actions/workflows/pages.yml/badge.svg)](https://abd-alluh.github.io/FoodHub/)

A full-stack **Cash-on-Delivery (COD)** food ordering web application built with **Angular 22**, **Spring Boot 4.2**, and **PostgreSQL 19** — shipped as a complete, cleanly scoped **`v1.0` MVP** for both customers and restaurant owners.

> **Try the Interactive Prototype Online (No Setup Required):**  
> **[Open Live Interactive Prototype →](https://abd-alluh.github.io/FoodHub/)** *(deployed from [`ux/index.html`](ux/index.html) via GitHub Pages)*  
> *Note: The live link runs a standalone client-side UX prototype showcasing all customer and owner screens without requiring a backend server. The full production Angular + Spring Boot + PostgreSQL stack is in this repository and runs locally in minutes below.*

---

## Screenshots (Real Angular + Spring Boot App)

### Restaurant Storefront (`1280px` Desktop)
![FoodHub Desktop Storefront](docs/screenshots/storefront-desktop.png)

### Restaurant Menu & Active Single-Restaurant Cart (`1280px` Desktop)
![FoodHub Menu and Active Cart](docs/screenshots/menu-cart-desktop.png)

### Mobile Responsive Menu & Sticky Cart Bar (`375px` Mobile)
<img src="docs/screenshots/menu-cart-mobile.png" alt="FoodHub Mobile Menu and Sticky Cart Bar" width="375" />

---

## Project Scope (Honest `v1.0` Boundaries)

### Working in `v1.0`
- **Public restaurant storefront (`/restaurants`):** search by restaurant or cuisine, dynamic cuisine filter chips, open/closed status badges, delivery fees in `EGP`, keyboard-accessible focus states, and loading/empty/error states.
- **Restaurant menu & single-restaurant cart (`/restaurants/:id/menu`, `/cart`):** reactive route parameters, `GET /api/restaurants/{id}` + `/menu`, dynamic meal categories, ingredients & out-of-stock notes, Add-to-Cart & inline `1..20` quantity steppers (disabled when closed or unavailable), sticky desktop cart sidebar, mobile sticky cart bar, and a Clear-Cart confirmation modal when switching restaurants (`BR-01`).
- **Authentication & Role/Ownership Security (`/login`, `/register`, `/owner`):** Spring Security + stateless **JWT Bearer (`HS256`)** + BCrypt hashing, `CUSTOMER` & `OWNER` roles, Angular `AuthService` + `authInterceptor` + route guards (`authGuard`, `ownerGuard`, `guestOnlyGuard`), `returnUrl` preservation, and strict server-enforced resource ownership (`BR-09`).
- **Customer delivery addresses, atomic COD checkout & My Orders (`/checkout`, `/orders`, `/orders/:id`):** saved customer addresses (`GET/POST/DELETE /api/addresses`), atomic `@Transactional` `POST /api/orders` with server-side `BigDecimal` pricing (`BR-03/04/07`), open-restaurant & meal-availability enforcement (`409` `RESTAURANT_CLOSED` / `ITEM_UNAVAILABLE`, `BR-05`), immutable historical meal/price/address snapshots (`BR-06`), newest-first **My Orders** history, and **Order Detail** with 4-step `OrderProgressStepper` (`Placed → Accepted → Preparing → Ready` or `Rejected`) and manual Refresh.
- **Thin Owner Portal (`/owner`):** dark operational sidebar (`#1C1917`) with 1-click kitchen Open/Close toggle (`PATCH /api/owner/restaurant/open`), **Incoming Orders** queue with status filter chips (`GET /api/owner/orders`) and strict `BR-10` status transitions (`PLACED → ACCEPTED → PREPARING → READY` or `PLACED → REJECTED`), plus **Menu Management** (`GET/POST/PUT /api/owner/menu`, `PATCH /api/owner/menu/{itemId}/availability` with optional out-of-stock ingredients).
- **Database migrations & isolated test DB:** **Flyway** (`V1__init_schema.sql`, `V2__users_and_ownership.sql`, `V3__addresses_and_orders.sql`) + Hibernate `ddl-auto: validate` + separated dev-only repeatable seed (`8` restaurants / `64` meals) + optional dev-only owner seeder (`DEV_SEED_ENABLED=false` by default) + dedicated `test` profile targeting isolated `foodhub_test` DB.
- **Quality Gates & CI:** 14 Spring Boot MockMvc integration tests + 17 Angular Vitest unit tests + verified responsive QA (`1280px` & `375px`, 0 console errors) + GitHub Actions CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

### Deliberately Deferred (`v1.1` / `v2.0`)
- Online payment gateways, refunds, and tax invoicing.
- Delivery-driver accounts and live GPS/map tracking (`OUT_FOR_DELIVERY` / `DELIVERED`).
- WebSockets / push / email / SMS notifications.
- Quantity-based ERP inventory / automatic ingredient deduction.
- Multi-restaurant carts, coupons, reviews, loyalty, analytics dashboards, microservices, or Kubernetes.

---

## Core Business Rules Enforced on the Server

| Rule | Guarantee | Enforcement |
|---|---|---|
| **BR-01** | Single-restaurant cart & order | `CartService` confirmation modal + `OrderService` restaurant check (`400`) |
| **BR-02** | Item quantity between `1` and `20` | `CartService` clamp + `@Min(1)/@Max(20)` + DB `CHECK` constraint |
| **BR-03** | Exact decimal money arithmetic | `BigDecimal` / PostgreSQL `NUMERIC(10, 2)` with `RoundingMode.HALF_UP` |
| **BR-04** | Never trust browser prices or totals | Server reads live prices & delivery fee from PostgreSQL and ignores client totals |
| **BR-05** | Block closed kitchens & unavailable meals | Disabled UI + server returns `409 RESTAURANT_CLOSED` / `ITEM_UNAVAILABLE` |
| **BR-06** | Immutable order receipt snapshots | `orders` & `order_items` store meal name, unit price, address, and phone snapshots |
| **BR-07** | Deterministic total calculation | `total = sum(unitPrice × quantity) + deliveryFee` computed atomically on server |
| **BR-08** | Atomic order persistence | `@Transactional` order + line-item creation in `OrderService.createOrder` |
| **BR-09** | Strict customer & owner isolation | JWT `sub` + role checks enforce per-user order/address & per-owner restaurant access (`403`) |
| **BR-10** | Strict order status State Machine | `OrderStatus.canTransitionTo`: `PLACED → ACCEPTED \| REJECTED`, `ACCEPTED → PREPARING`, `PREPARING → READY` (`409` otherwise) |
| **BR-11** | Uniform safe API errors | Global RFC 9457 `ProblemDetail` handler + `server.error.include-stacktrace: never` |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Angular 22 (`foodAngular`), Standalone Components + Signals, `@angular/ssr` (`RenderMode.Client`), TypeScript 6, Vitest 5 |
| **Backend** | Spring Boot 4.2 (`foodhub`), Java 25 (Maven Wrapper), Spring Security + OAuth2 Resource Server (JWT HS256), Spring WebMVC, Spring Data JPA, Flyway, Bean Validation |
| **Database** | PostgreSQL 19 (Docker Compose `docker-compose.yml` or local PostgreSQL 19) + Flyway migrations (`V1`–`V3`) |
| **CI / Prototype** | GitHub Actions (`ci.yml` + `pages.yml`), WCAG AA Design Contract (`ux/DESIGN.md`), Interactive Prototype (`ux/index.html`) |

---

## Repository Structure

```text
FoodHub/
├── .github/workflows/ # GitHub Actions CI (backend + frontend) and GitHub Pages prototype deploy
├── foodhub/           # Spring Boot 4.2 REST API, JPA entities, Flyway V1–V3, MockMvc tests
├── foodAngular/       # Angular 22 frontend (storefront, cart, checkout, orders, owner portal)
├── database/          # PostgreSQL helper scripts, docker-init test DB SQL, manual seed SQL
├── ux/                # Design contract (DESIGN.md) and standalone interactive prototype (index.html)
├── docs/              # Progress log (what-is-done.md), roadmap (to-do-plan.md), and app screenshots
├── docker-compose.yml # PostgreSQL 19 container (auto-creates foodhub + foodhub_test)
├── .env.example       # Environment variables template (copy to .env)
└── .gitignore         # Monorepo ignore rules
```

---

## Quick Start (Local Development)

### Prerequisites
- **Java 25+** (for `foodhub`, via included Maven Wrapper `./mvnw` / `.\mvnw.cmd`)
- **Node.js 24+** (or `^22.22.3`, for `foodAngular`)
- **Docker** *(recommended)* **or** a local **PostgreSQL 19** server

### 1. Configure environment variables
Copy the template file and set your local database password and a 32+ character `JWT_SECRET`:

```powershell
Copy-Item .env.example .env
# Edit .env and set DB_PASSWORD and JWT_SECRET
```

*(On macOS/Linux: `cp .env.example .env`)*

### 2. Start PostgreSQL
**Option A — Docker Compose (recommended — creates both `foodhub` and `foodhub_test` automatically):**
```powershell
docker compose up -d
```

**Option B — Local PostgreSQL 19 (Windows without Docker):**
Ensure PostgreSQL 19 is running on `localhost:5432` with databases `foodhub` and `foodhub_test` (or use `.\database\start.ps1`; see [database/README.md](database/README.md)).

### 3. Run the Spring Boot backend (`http://localhost:8080`)
On startup, **Flyway** applies migrations (`V1`–`V3`) and — when `FLYWAY_LOCATIONS` includes `classpath:db/dev-seed` (enabled in `.env.example`, off by default in production) — seeds 8 sample restaurants and 64 meals idempotently. When `DEV_SEED_ENABLED=true`, two sample owner accounts are also seeded for local testing:
- **Napoli Brick Oven:** `owner.napoli@foodhub.local` / `OwnerDev123!`
- **Cedar & Smoke:** `owner.cedar@foodhub.local` / `OwnerDev123!`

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

Open `http://localhost:4200/restaurants` in your browser. Angular dev server proxies `/api` to `http://localhost:8080` via `foodAngular/proxy.conf.json`.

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
| `DEV_SEED_ENABLED` | No | `false` | Set `true` in local dev only to seed sample owner accounts; keep `false` in production |
| `DEV_OWNER_PASSWORD` | No | `OwnerDev123!` | Password used only when `DEV_SEED_ENABLED=true` in local dev |

---

## Testing & Build Commands

### Backend (`foodhub`)
Backend integration tests use the `test` Spring profile (`application-test.yaml`) and run against the isolated `foodhub_test` PostgreSQL database (auto-created by `docker-compose.yml`, or run `CREATE DATABASE foodhub_test;` once on a local PostgreSQL server) so they never touch your primary `foodhub` data:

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

> **Verified test suite (2026-12-26):** 14/14 Spring Boot MockMvc integration tests (against isolated `foodhub_test`), 17/17 Angular Vitest unit tests, production Angular build (`npm run build`), and responsive browser QA (`1280px` & `375px`, 0 console errors) all pass.

---

## Project Tracking

- Progress log, verified checks, and business-rule matrix: [docs/what-is-done.md](docs/what-is-done.md)
- Roadmap & completed milestone checklist: [docs/to-do-plan.md](docs/to-do-plan.md)
- Design tokens & UX contract: [ux/DESIGN.md](ux/DESIGN.md)
