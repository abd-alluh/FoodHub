# FoodHub

A full-stack food ordering web application built with **Angular**, **Spring Boot**, and **PostgreSQL**, targeting a real, cash-on-delivery (**COD**) v1.0 release for customers and restaurant owners.

---

## Project Status (Honest Scope)

FoodHub is being built iteratively toward a **Real Shippable MVP (`v1.0`)** — neither a read-only demo nor an over-scoped enterprise platform.

### Working Today (Sprint 1 — Browse & Reproducible Database)
- **Public restaurant storefront (`/restaurants`):** search by restaurant or cuisine, cuisine filter chips, open/closed status badges, delivery fees in `EGP`, and loading/empty/error states.
- **Restaurant menu page (`/restaurants/:id/menu`):** dynamic meal categories, ingredients list, closed-restaurant banner, computed availability badges, and out-of-stock ingredient notes.
- **REST API (`foodhub`):** `GET /api/health`, `GET /api/restaurants`, and `GET /api/restaurants/{restaurantId}/menu`.
- **Database migrations & dev seed:** **Flyway** (`V1__init_schema.sql`) + Hibernate `ddl-auto: validate` + separated dev-only repeatable seed (`8` restaurants / `64` meals) + `docker-compose.yml` for PostgreSQL 19.
- **Design system & UX prototype (`ux/`):** WCAG AA color/typography tokens (`ux/DESIGN.md`) and full interactive MVP prototype (`ux/index.html`).

### Planned for `v1.0` (In Progress — see [docs/to-do-plan.md](docs/to-do-plan.md))
- Remaining Phase 1 cleanup: centralized CORS, Angular API proxy/config, `GET /api/restaurants/{id}`, global `ProblemDetail` error handling, real DB-backed health check, 404 route, and fixed Angular tests.
- **Authentication & Authorization** (`Spring Security`, `CUSTOMER` / `OWNER` roles, server-side ownership checks).
- **Customer End-to-End Ordering:** single-restaurant cart (`1..20` qty), delivery addresses, atomic `POST /api/orders` with server-side `BigDecimal` pricing & order-item snapshots, and **My Orders** tracking.
- **Thin Owner Portal:** incoming order queue with strict status transitions (`PLACED → ACCEPTED → PREPARING → READY` or `PLACED → REJECTED`) and meal availability toggle.
- Isolated backend test database, responsive QA, CI workflow, and live deployment.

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
| `DB_USERNAME` | Yes (prod) | `postgres` | PostgreSQL database username |
| `DB_PASSWORD` | Yes | *(empty)* | PostgreSQL database password |
| `FLYWAY_LOCATIONS` | No | `classpath:db/migration` | Flyway migration locations. Add `,classpath:db/dev-seed` in local dev only; keep default in production |
| `CORS_ALLOWED_ORIGINS` | Planned (Phase 1) | `http://localhost:4200` | Comma-separated allowed frontend origins |

---

## Testing & Build Commands

### Backend (`foodhub`)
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

> **Current status note (2026-12-25):** `npm run build` passes cleanly. `foodAngular/src/app/app.spec.ts` currently fails on the old starter template title assertion and is scheduled to be fixed in Phase 1 along with isolated backend integration tests (see [docs/what-is-done.md](docs/what-is-done.md)).

---

## Project Tracking

- Current progress, verified checks, and known gaps: [docs/what-is-done.md](docs/what-is-done.md)
- Actionable roadmap & checklist to `v1.0`: [docs/to-do-plan.md](docs/to-do-plan.md)
