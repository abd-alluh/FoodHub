# DESIGN.md — FoodHub Design System Contract

> Drop this file at the root of your OpenDesign / Angular workspace. Every prompt executed in OpenDesign should reference these tokens so the Customer storefront and Restaurant Owner portal share one cohesive visual identity without drift.

---

## 1. Visual Theme & Atmosphere

- **Brand personality:** Warm, appetizing, fast, and dependable — inspired by Talabat's clarity for consumer food ordering, paired with clean, low-friction SaaS operational precision for the Restaurant Owner Portal.
- **Mode:** Light mode primary (warm off-white canvas lets food photography, price hierarchy, and status pills pop effortlessly). The Restaurant Owner Portal uses a high-contrast dark stone left sidebar (`#1C1917`) paired with the same clean warm-light workspace (`#FAFAF8`) so an owner switching roles immediately feels the shift from *storefront* to *operations*.
- **Aesthetic principles:**
  - **Clarity over decoration:** Clear price alignment (`tabular-nums`), unmistakable open/closed and order-status badges, and zero clutter from out-of-scope features.
  - **Tactile warmth:** Subtle warm borders (`#E7E5E4`), soft elevated cards, crisp photography with `16:10` (restaurant) and `4:3` / `1:1` (meal) crops, and appetizing burnt-tangerine accents.
  - **Honest operational affordances:** Disabled states (unavailable meals, closed restaurants, invalid transitions) look visibly non-interactive and explain *why* in plain language.

---

## 2. Color Palette (WCAG AA Verified)

Every foreground/background pair below is mathematically verified to pass WCAG 2.1 AA (`>= 4.5:1` for normal text).

### Brand & Surfaces

| Token | Hex | Contrast Proof | Usage |
|---|---|---|---|
| `--color-bg-canvas` | `#FAFAF8` | — | Page background (warm alabaster) |
| `--color-bg-surface` | `#FFFFFF` | — | Cards, modals, checkout summary, tables |
| `--color-bg-subtle` | `#F5F5F2` | — | Input backgrounds, category pill idle, table headers |
| `--color-border` | `#E7E5E4` | — | Card outlines, dividers, input borders |
| `--color-border-strong` | `#D6D3D1` | — | Hover borders, active neutral outlines |
| `--color-ink-primary` | `#1C1917` | `17.49:1` on `#FFFFFF` | Headings, prices, primary labels |
| `--color-ink-secondary` | `#57534E` | `7.63:1` on `#FFFFFF` | Descriptions, metadata, addresses |
| `--color-ink-muted` | `#6B6661` | `5.68:1` on `#FFFFFF` | Helper text, timestamps, placeholders |
| `--color-brand` | `#C8410B` | `4.98:1` with `#FFFFFF` text | Primary CTAs (`Add to Cart`, `Place Order`, `Accept Order`) |
| `--color-brand-hover` | `#A93508` | `6.56:1` with `#FFFFFF` text | Primary CTA hover/pressed state |
| `--color-brand-accent` | `#EA580C` | Non-text / icons / active underlines | Logo mark, active category underline, icon highlights |
| `--color-brand-tint` | `#FFF4ED` | `5.49:1` with `#B53808` text | Active pill fill, selected address card, promo-free subtle callouts |
| `--color-brand-tint-ink` | `#B53808` | `5.49:1` on `#FFF4ED` | Text inside brand-tinted pills and callouts |
| `--color-owner-rail` | `#1C1917` | `16.03:1` with `#F5F5F4` text | Owner Portal sidebar navigation background |
| `--color-owner-rail-ink` | `#F5F5F4` | `16.03:1` on `#1C1917` | Owner Portal sidebar text & icons |

### Order Lifecycle & Semantic Status Tokens (MVP States Only)

| Status / Semantic | Text Hex | Surface Hex | Contrast | Usage |
|---|---|---|---|---|
| **Open** / **`READY`** / Success | `#166534` | `#DCFCE7` | `6.49:1` | Restaurant Open badge, Order `READY` badge, success toast |
| **`PLACED`** / Info | `#1E40AF` | `#DBEAFE` | `7.15:1` | New incoming order badge (`PLACED`), Cash on Delivery info |
| **`ACCEPTED`** | `#3730A3` | `#E0E7FF` | `8.06:1` | Confirmed order awaiting prep (`ACCEPTED`) |
| **`PREPARING`** / Warning | `#92400E` | `#FEF3C7` | `6.37:1` | Kitchen preparing badge (`PREPARING`), switch-restaurant warning |
| **`REJECTED`** / Error / Destructive | `#991B1B` | `#FEE2E2` | `6.80:1` | Order `REJECTED`, `400`/`403`/`409`/`422` banners, Remove/Reject actions |
| **Closed** / **Unavailable** / Muted | `#44403C` | `#E7E5E4` | `8.18:1` | Closed restaurant badge, Unavailable meal pill, disabled controls |

---

## 3. Typography

- **Display / Headings:** `Plus Jakarta Sans` (fallback: `Inter`, system-ui, sans-serif) — friendly geometric warmth with sharp legibility.
- **Body / UI Controls:** `Inter` (fallback: system-ui, sans-serif).
- **Order IDs & Currency:** Enable `font-variant-numeric: tabular-nums` on **every** price, quantity, subtotal, delivery fee, grand total, and order ID (`#1001`) so columns align cleanly.

| Role | Size / Line-Height | Weight | Tracking |
|---|---|---|---|
| Page Title (`h1`) | `28px–32px` / `1.2` (`24px` mobile) | `700` | `-0.02em` |
| Section Heading (`h2`) | `20px–22px` / `1.3` | `700` | `-0.015em` |
| Card Title (`h3`) | `16px–18px` / `1.35` | `600` | `-0.01em` |
| Body Default | `14px–15px` / `1.5` | `400` | `0` |
| Price / Emphasis | `15px–16px` / `1.3` | `600` (`tabular-nums`) | `0` |
| Caption / Badge / Meta | `12px–13px` / `1.4` | `500`–`600` | `+0.01em` |

---

## 4. Layout, Spacing & Responsive Grid

- **Base scale:** `4px` grid (`4, 8, 12, 16, 20, 24, 32, 48, 64`).
- **Max container width:** `1280px` centered with `24px` desktop horizontal padding (`16px` mobile).
- **Breakpoints:**
  - **Mobile:** `375px` (`< 768px`) — single-column stacks, full-width bottom sticky cart/checkout bar (`min-height: 56px`), bottom-drawer or dedicated page for Cart, collapsible mobile navigation.
  - **Tablet:** `768px–1023px` — 2-column restaurant/meal grids.
  - **Desktop:** `1280px+` — 3-column restaurant grid; 2-column split on Restaurant Details (main menu ~68% + sticky cart summary ~32%) and Checkout (delivery details ~62% + sticky order summary ~38%); fixed `240px` left sidebar + fluid workspace in Owner Portal.
- **Directionality & i18n readiness:** Prefer CSS logical properties (`padding-inline`, `margin-inline`, `text-align: start`) so Arabic RTL can be layered later without layout breakage.

---

## 5. Component Rules & Elevation

- **Border radii:** Cards `12px`, Buttons/Inputs `8px`, Badges/Pills `9999px`, Modals `16px`.
- **Elevation:**
  - Default cards: `1px solid #E7E5E4`, subtle shadow `0 1px 2px rgba(28, 25, 23, 0.04)`.
  - Card hover: border `#D6D3D1`, shadow `0 6px 18px rgba(28, 25, 23, 0.08)`, gentle `translateY(-1px)`.
  - Sticky drawers / modals / toasts: `0 16px 40px rgba(28, 25, 23, 0.14)`.
- **Touch targets & Accessibility:**
  - Minimum interactive height: `44px` on mobile (`40px`–`44px` desktop) for buttons, steppers, toggles, and form fields.
  - Visible focus ring: `2px solid #C8410B` with `2px` offset (`focus-visible`).
  - Never communicate state by color alone — pair every status color with an explicit text label and small icon (e.g., clock for `PREPARING`, check for `READY`, lock/ban for `Closed`).
- **Reusable Component Primitives (map 1:1 to Angular `shared/components`):**
  1. `TopNavBar` (Customer/Guest header: Logo, Search shortcut, My Orders, Role/Auth CTA, Cart badge with item count + live subtotal).
  2. `OwnerSidebar` (Owner Portal shell: Restaurant identity pill, `Menu Management`, `Incoming Orders` with pending `PLACED` count badge, `Sign Out`).
  3. `RestaurantCard` (Image `16:10`, Open/Closed pill, Restaurant Name, Cuisine tag, Delivery Fee).
  4. `MealCard` (Thumbnail, Meal Name, 2-line description, Price `tabular-nums`, Availability pill, `Add to Cart` or inline `- [qty] +` stepper bounded `1..20`).
  5. `QuantityStepper` (`-` / value / `+`, hard bounds `1..20`, disabled affordance at `1` and `20`, trash icon option in Cart).
  6. `StatusBadge` (Semantic pill strictly covering `Open`, `Closed`, `Available`, `Unavailable`, `PLACED`, `ACCEPTED`, `PREPARING`, `READY`, `REJECTED`).
  7. `OrderProgressStepper` (4-step MVP tracker: `Placed → Accepted → Preparing → Ready`, plus distinct `Rejected` red terminal banner).
  8. `OrderSummaryCard` (Line items, Subtotal, Delivery Fee, Grand Total, server-calculation reassurance note, primary CTA).
  9. `ConfirmModal` (Used for BR-01 "Clear cart to switch restaurant?" and destructive Owner confirmations).
  10. `StateViews` (Reusable Skeleton shimmer cards, Empty state with icon + CTA, Error banner/toast for `400`/`401`/`403`/`404`/`409`/`422`).
