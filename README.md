# FoodHub

A full-stack food ordering web application built with **Angular**, **Spring Boot**, and **PostgreSQL**, targeting a real, cash-on-delivery (**COD**) v1.0 release for customers and restaurant owners.

---

## Project Status (Honest Scope)

FoodHub is being built iteratively toward a **Real Shippable MVP (`v1.0`)** — neither a read-only demo nor an over-scoped enterprise platform.

### Working Today (Sprint 1 — Browse)
- **Public restaurant storefront (`/restaurants`):** search by restaurant or cuisine, cuisine filter chips, open/closed status badges, delivery fees in `EGP`, and loading/empty/error states.
- **Restaurant menu page (`/restaurants/:id/menu`):** dynamic meal categories, ingredients list, closed-restaurant banner, computed availability badges, and out-of-stock ingredient notes.
- **REST API (`foodhub`):** `GET /api/health`, `GET /api/restaurants`, and `GET /api/restaurants/{restaurantId}/menu`.
- **Design system & UX prototype (`ux/`):** WCAG AA color/typography tokens (`ux/DESIGN.md`) and full interactive MVP prototype (`ux/index.html`).

### Planned for `v1.0` (In Progress — see [docs/to-do-plan.md](docs/to-do-plan.md))
- Reproducible database setup with **Docker Compose** + **Flyway** migrations + complete dev seed (`8` restaurants / `64` meals).
- **Authentication & Authorization** (`Spring Security`, `CUSTOMER` / `OWNER` roles, server-side ownership checks).
- **Customer End-to-End Ordering:** single-restaurant cart (`1..20` qty), delivery addresses, atomic `POST /api/orders` with server-side `BigDecimal` pricing & order-item snapshots, and **My Orders** tracking.
- **Thin Owner Portal:** incoming order queue with strict status transitions (`PLACED → ACCEPTED → PREPARING → READY` or `PLACED → REJECTED`) and meal availability toggle.
- Global `ProblemDetail` error handling, real DB-backed health checks, isolated backend tests, fixed Angular tests, and CI.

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
| **Backend** | Spring Boot 4.2 (`foodhub`), Java 25 (Maven Wrapper), Spring WebMVC, Spring Data JPA, Bean Validation |
| **Database** | PostgreSQL 19 (`database/`) — migrating to Docker Compose + Flyway in Phase 1 |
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
├── .env.example    # Environment variables template (copy to .env)
└── .gitignore      # Monorepo ignore rules
```

---

## Quick Start (Local Development)

### Prerequisites
- **Java 25+** (for `foodhub`, via included Maven Wrapper `./mvnw` / `.\mvnw.cmd`)
- **Node.js 22+ & npm** (for `foodAngular`)
- **PostgreSQL 19** (currently local via `database/start.ps1`; `docker compose up -d` is planned as the next Phase 1 step)

### 1. Configure environment variables
Copy the template file and set your local database credentials:

```powershell
Copy-Item .env.example .env
# Edit .env and set DB_PASSWORD to your local PostgreSQL password
```

*(On macOS/Linux: `cp .env.example .env`)*

### 2. Start PostgreSQL
Start the project-local PostgreSQL cluster (make sure no other PostgreSQL service is holding port `5432`):

```powershell
.\database\start.ps1
```

*(See [database/README.md](database/README.md) for pgAdmin setup and stop instructions.)*

### 3. Run the Spring Boot backend (`http://localhost:8080`)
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
| `DB_URL` | Yes (prod) | `jdbc:postgresql://localhost:5432/foodhub` | JDBC PostgreSQL connection URL |
| `DB_USERNAME` | Yes (prod) | `postgres` | PostgreSQL database username |
| `DB_PASSWORD` | Yes | *(empty)* | PostgreSQL database password |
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
