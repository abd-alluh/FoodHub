# FoodHub — To-Do Plan (خطة الوصول إلى v1.0 حقيقي جاهز للرفع)

> **آخر تحديث:** 2026-12-26  
> **المرجع الحالي:** راجع [what-is-done.md](./what-is-done.md) لمعرفة كل ما أُنجز والعيوب المرصودة.  
> **مصادر الخطة:** تحليل الكود الفعلي + `fork-1.md` + مشاورات **Astra** (`apifuli/gpt-6.3-astra#high`) و**Sol** (`hollow/gpt-6.2-sol#high`) عبر OpenCode.

---

## 1. الهدف العام (The North Star): «مش كامل ومش ديمو»

الهدف هو رفع **FoodHub v1.0** كـ **Real Shippable MVP** — يعني:
- **مش ديمو:** مش واجهة قراءة فقط، مش بيانات ثابتة على جهاز المطور، مش اختبارات مكسورة، ومش أمان شكلي في الفرونت فقط.
- **مش مشروع عملاق لا ينتهي:** نطاق مضبوط وواضح (2–4 أسابيع عمل جزئي) يقفّل دورة منتج حقيقية ويؤجل كل ميزات Phase 2 بصراحة في الـ README.

### مقياس النجاح عند الرفع (Definition of Shipped v1.0)
مستخدم جديد يفتح الرابط العام → يتصفّح المطاعم والمنيو → يضيف وجبات متاحة من مطعم مفتوح للسلة → يسجّل/يدخل → يطلب كاش عند الاستلام (`COD`) → السيرفر يتحقق ويحسب السعر ويحفظ الطلب → صاحب المطعم يدخل لبوابته ويرى الطلب ويقبله ويحدّث حالته (`PLACED → ACCEPTED → PREPARING → READY` أو `REJECTED`) ويقدر يوقف/يشغّل توفر وجبة → العميل يعمل refresh ويرى الحالة المحدّثة — فوق كود موجود على GitHub قابل للتشغيل من الصفر بأمر واحد.

---

## 2. حدود النطاق (In-Scope vs. Out-of-Scope)

### ✅ داخل v1.0 (الحد الأدنى لمشروع حقيقي)
1. **إعادة تشغيل نظيفة وقابلة للتكرار:** Git + `.gitignore` + Docker Compose لـ PostgreSQL + Flyway migrations + Seed كامل للتطوير فقط + Environment Variables.
2. **هوية وصلاحيات بسيطة وحقيقية:** دوران فقط (`CUSTOMER`, `OWNER`)، تشفير BCrypt، حماية مسارات الـ API وملكية المطعم/الطلبات على السيرفر (`401`/`403`).
3. **دورة العميل كاملة:** سلة لمطعم واحد (`1..20`) + عنوان التوصيل + Checkout كاش (`COD`) بحساب أسعار وتحقق كامل في الباك إند + حفظ Snapshot في `order_items` + صفحة **My Orders** وتفاصيل الطلب.
4. **بوابة مالك رفيعة (Thin Owner Portal):** دخول المالك → عرض طلبات مطعمه فقط → قبول/رفض/تحضير/جاهز وفق State Machine محكومة → التحكم في توفر الوجبات (`available` + سبب اختياري) وتعديل/إضافة وجبة أساسية (حسب القرار أدناه).
5. **جودة ونشر فعلي:** عقد أخطاء موحد (`ProblemDetail`)، Health/Readiness صادق، اختبارات للـ API والواجهة خضراء، CI بسيط، وDeploy حيّ + README صادق.

### ⏭️ مؤجّل عمدًا لما بعد v1.0 (لا يدخل الآن)
- الدفع الإلكتروني (Stripe/Paymob)، الاسترجاع (Refunds)، الفواتير الضريبية.
- حسابات المندوبين، الخرائط والـ GPS، وتتبع التوصيل الحي (`OUT_FOR_DELIVERY` / `DELIVERED` مرحلة لاحقة).
- WebSockets / Real-time push / إشعارات SMS أو Email.
- نظام مخزون كميات ERP وخصم مكونات تلقائي (نكتفي في v1.0 بتوفر صريح `available` وسبب عرض اختياري).
- سلة متعددة المطاعم، الكوبونات، نقاط الولاء، التقييمات، الشات، لوحات التحليلات، Self-service onboarding للمطاعم.
- Microservices، Event Bus، Kubernetes، OAuth/MFA/Social login.

---

## 3. خلاصة التوافق والتمايز بين Astra و Sol (OpenCode)

- **الإجماع الكامل:**
  - اختيار **Customer End-to-End + Thin Owner Portal** (وليس Customer فقط)، لأن طلب COD لا يراه صاحب المطعم يظل ناقص الدورة.
  - التخلص من تعارض `database/data` والخدمة القديمة بـ **Docker Compose + Flyway + `ddl-auto: validate`**.
  - التحقق من الأسعار والتوفر والملكية داخل الباك إند في `@Transactional` واحدة.
  - عدم تحويل `outOfStockIngredients` لنظام مخزون كميات في v1.0.
- **نقطتا التمايز (حسمهم متروك لقرارنا قبل التنفيذ):**
  1. **الـ Auth (Session Cookies vs JWT):**
     - **Astra** يفضل `Spring Security Sessions + HttpOnly/Secure Cookies + CSRF` إذا كان الفرونت والباك على **نفس الدومين** عبر Reverse Proxy (`/api`) لتجنب تعقيد Refresh Tokens.
     - إذا كان النشر على **دومينين منفصلين** (مثل Vercel + Render)، يكون `JWT Bearer` أكثر عملية.
  2. **مساحة إدارة المنيو للمالك في v1.0:**
     - **Astra** يقترح إضافة CRUD أساسي للوجبات (إضافة/تعديل/توفر).
     - **Sol** يقترح إمكانية الاكتفاء في v1.0 بـ **Toggle لتوفر الوجبات + إدارة الطلبات** وتأجيل فورمات الإضافة/التعديل الكاملة إلى `v1.1` لو الوقت ضيق (2–4 أسابيع).

---

## 4. قرارات مطلوبة قبل بدء التنفيذ (Decide Before Coding)

| # | القرار | الخيارات | التوصية | القرار النهائي |
|---|---|---|---|---|
| **D1** | تشغيل PostgreSQL محليًا | **(أ) Docker Compose + Flyway** / (ب) Postgres محلي + Flyway | **(أ)** لو Docker شغال على جهازك | ✅ **تم الحسم (2026-12-25):** Flyway + `ddl-auto: validate` على Postgres 19 المحلي (لعدم تثبيت Docker حاليًا) + `docker-compose.yml` جاهز لأي جهاز فيه Docker |
| **D2** | نطاق v1.0 | **(أ) Customer E2E + Thin Owner Portal** / (ب) Customer فقط (v0.9) | **(أ)** | ✅ **تم الحسم (2026-12-26):** Customer E2E + Thin Owner Portal |
| **D3** | شكل النشر والـ Auth | **(أ) دومين واحد + Reverse Proxy + Session Cookies** / (ب) دومينان منفصلان + JWT | حسب منصة النشر المختارة | ✅ **تم الحسم (2026-12-26):** **JWT Bearer Token** (`HS256` عبر `spring-boot-starter-oauth2-resource-server`) + Angular `authInterceptor` |
| **D4** | إدارة منيو المالك في v1.0 | **(أ) Toggle توفر فقط (أسرع)** / (ب) CRUD وجبات أساسي (إضافة/تعديل/توفر) | **(أ)** للسرعة أو **(ب)** لو الوقت يسمح | ✅ **تم الحسم (2026-12-26):** CRUD وجبات أساسي (`POST/PUT`) + Toggle التوفر وأسباب المخزون + فتح/إغلاق المطبخ |
| **D5** | لغة الواجهة | **(أ) توحيدها English** / (ب) توحيدها Arabic RTL / (ج) ثنائية اللغة | **(أ)** أو **(ب)** في v1.0 لتجنب الخلط | ✅ **تم الحسم (2026-12-26):** توحيد واجهة v1.0 إلى English متطابقة مع `<html lang="en">` و`ux/DESIGN.md` |

---

## 5. خطة التنفيذ التفصيلية (Master To-Do Checklist)

### المرحلة 1 — تثبيت الأساس والبيئة النظيفة (Foundation & Cleanup)
> **الهدف:** أي شخص يعمل clone للمشروع يشغّله ببيانات كاملة واختبارات خضراء بدون تعديل يدوي أو تعارض منافذ.

- [x] **Git & Repo Hygiene:**
  - [x] تشغيل `git init` في جذر `FoodHub` (مع إزالة `foodAngular/.git` الافتراضي المولّد من `ng new` ليعمل المشروع كـ Monorepo واحد).
  - [x] إنشاء `.gitignore` جذري (يستبعد `database/data/`, `database/postgres.log`, `foodAngular/node_modules/`, `foodAngular/dist/`, `foodAngular/.angular/`, `foodhub/target/`, `.env*`, `**/application-local.yaml`).
  - [x] إنشاء `README.md` جذري واضح وصادق و`.env.example` (وفصل كلمة مرور DB من `application.yaml` إلى ملفات محلية متجاهلة قبل أول Commit).
  - [x] عمل أول Commit نظيف لحالة Sprint 1 الحالية (بدون أي كلمات مرور أو ملفات بيانات).
- [x] **قاعدة البيانات والـ Migrations:**
  - [x] حسم القرار `D1`: إضافة `docker-compose.yml` لـ PostgreSQL 19 (بـ volume `/var/lib/postgresql` الرسمي) + توحيد العمل مع PostgreSQL 19 المحلي عبر Flyway.
  - [x] إضافة **Flyway** (`spring-boot-starter-flyway` + `flyway-database-postgresql`) في `foodhub/pom.xml` وكتابة `V1__init_schema.sql` لكل الجداول والفهارس.
  - [x] تغيير `spring.jpa.hibernate.ddl-auto` إلى `validate` وتفعيل `open-in-view: false`.
  - [x] إصلاح `database/seed.sql` وإنشاء `db/dev-seed/R__dev_seed.sql` كامل (8 مطاعم / 64 وجبة / 16 مكوّن ناقص) مفصول لوضع التطوير فقط (لا يعمل تلقائيًا في الإنتاج)، والتحقق منه على قاعدة فاضية (dev وprod) وقاعدة `foodhub` الحية.
- [x] **الإعدادات والـ API الأساسي:**
  - [x] نقل `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS` إلى Environment Variables في `application.yaml` مع `.env.example`.
  - [x] إزالة `@CrossOrigin` المكرر واستبداله بـ `CorsConfig` (`WebMvcConfigurer`) المركزي.
  - [x] إزالة `http://localhost:8080` الثابت من Angular (`restaurants.service.ts`, `health.component.ts`) واستخدام `API_BASE_URL` (`/api`) + Angular Dev Proxy (`proxy.conf.json`).
  - [x] إضافة `GET /api/restaurants/{id}` وإرجاع `404` عند طلب مطعم أو منيو لمطعم غير موجود، وإرجاع `RestaurantResponse` DTO بدل Entity `Restaurant`.
  - [x] إضافة `GlobalExceptionHandler` (`@RestControllerAdvice`) موحد يرجّع `ProblemDetail` (`400`, `404`, `409`, `500`) مع `server.error.include-stacktrace: never`.
  - [x] جعل `/api/health` صادقًا بفحص اتصال PostgreSQL فعليًا (`200 UP` أو `503 DOWN` بدون تسريب تفاصيل حساسة).
- [x] **إصلاحات الواجهة والاختبارات الأولية:**
  - [x] إصلاح `foodAngular/src/app/app.spec.ts` وإضافة اختبارات `restaurants.component.spec.ts` و`restaurant-menu.component.spec.ts` (6/6 خضراء) + 5 اختبارات MockMvc في Spring Boot.
  - [x] تعديل `RestaurantMenuComponent` لاستخدام `GET /api/restaurants/{id}` و`paramMap` التفاعلي بدل `snapshot`، مع معالجة `404`.
  - [x] إضافة `NotFoundComponent` ومسار `**` (404) في `app.routes.ts`، وضبط `app.routes.server.ts` على `RenderMode.Client`.
  - [x] توحيد لغة الواجهة إلى English، وإصلاح `focus-within` لحقل البحث، واشتقاق `cuisines` ديناميكيًا، وتحديث نص الصفحة الرئيسية ليكون صادقًا مع المرحلة الحالية.

**Definition of Done (المرحلة 1):** تشغيل نظيف على DB فاضية يُنشئ الـ Schema عبر Flyway ويزرع 8 مطاعم / 64 وجبة؛ `npm run build` و`npm test -- --watch=false` و`mvnw test` كلها خضراء؛ لا توجد أسرار في الريبو.

---

### المرحلة 2 — الهوية والصلاحيات (Authentication & Ownership) ✅
> **الهدف:** فصل حقيقي بين العميل وصاحب المطعم على السيرفر (BR-09).

- [x] إضافة `spring-boot-starter-security`, `spring-boot-starter-oauth2-resource-server`, `spring-boot-starter-security-test` في `foodhub/pom.xml`.
- [x] Flyway Migration `V2__users_and_ownership.sql`:
  - [x] جدول `users` (`id`, `full_name`, `email` UNIQUE case-insensitive, `password_hash`, `role` `CUSTOMER`/`OWNER`, `created_at`).
  - [x] ربط كل مطعم بمالكه (`owner_id` FK على `restaurants` مع فهرس).
- [x] تطبيق Register/Login/Logout/Me Endpoints (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`) بـ **JWT HS256** و`BCryptPasswordEncoder` (بدون قبول أي `role` من المتصفح، مع `JWT_SECRET` إلزامي >= 32 بايت).
- [x] تطبيق سياسة الصلاحيات في `SecurityConfig`:
  - [x] المسارات العامة: `GET /api/restaurants/**`, `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`.
  - [x] مسارات محمية بـ `401 ProblemDetail` للمجهول و`403 ProblemDetail` للصلاحية الخطأ.
  - [x] مسارات المالك (`/api/owner/**`): تتطلب `ROLE_OWNER` + تحقق ملكية المطعم (`restaurant.owner.id == currentUser.id`) على السيرفر في `OwnerRestaurantController`.
- [x] في Angular (`core/auth/`, `features/auth/`, `features/owner/`, `shared/components/`): `AuthService` + `authInterceptor` + `authGuard`/`ownerGuard`/`guestOnlyGuard` + شاشات `/login` و`/register` + `TopbarComponent` المشترك + هيكل `/owner` متصل بـ `/api/owner/restaurant`.
- [x] اختبارات Integration في Spring (`AuthAndOwnershipTests` — 8/8 خضراء) واختبارات Vitest في Angular (`auth.interceptor.spec.ts`, `auth.guards.spec.ts` — 10/10 خضراء).

**Definition of Done (المرحلة 2):** كل مسار محمي يرفض المجهول بـ `401` والصلاحية الخطأ بـ `403` مع اختبارات آلية خضراء، ولا توجد كلمات مرور إنتاج ثابتة في الكود.

---

### المرحلة 3 — السلة والطلب الكاش (Customer Cart, Checkout & My Orders) ✅
> **الهدف:** إقفال تجربة العميل من تصفح المنيو لحد تأكيد الطلب ومتابعته (BR-01 .. BR-08).

- [x] Flyway Migration `V3__addresses_and_orders.sql`:
  - [x] جدول `addresses` (`id`, `user_id`, `label`, `street`, `city`, `phone`, `notes`, `created_at`).
  - [x] جدول `orders` (`id`, `customer_id`, `restaurant_id`, `restaurant_name_snapshot`, `status`, `payment_method` = `CASH`, `delivery_address_snapshot`, `phone_snapshot`, `delivery_notes`, `subtotal`, `delivery_fee`, `total`, `created_at`, `updated_at`).
  - [x] جدول `order_items` (`id`, `order_id`, `menu_item_id`, `meal_name_snapshot`, `unit_price_snapshot`, `quantity`, `line_total`).
- [x] Endpoints العناوين والطلبات في Spring:
  - [x] `GET/POST/DELETE /api/addresses` (خاصة بالعميل المسجّل مع تحقق الملكية).
  - [x] `POST /api/orders` داخل `@Transactional`:
    - [x] التحقق أن كل العناصر من نفس المطعم (`BR-01`) وعدم التكرار والكميات `1..20` (`BR-02`).
    - [x] التحقق أن المطعم مفتوح (`open = true`) وكل الوجبات متاحة (`available = true`) (`BR-05`)، وإلا رفض بـ `409` (`RESTAURANT_CLOSED` / `ITEM_UNAVAILABLE`).
    - [x] قراءة الأسعار الحالية ورسوم التوصيل من DB وحساب `subtotal` و`total` بـ `BigDecimal` (`BR-03/04/07`).
    - [x] حفظ `Order` و`OrderItem` مع Snapshots (`BR-06/08`) وإرجاع `201 Created`.
  - [x] `GET /api/orders` (أحدث أولًا، للعميل فقط) و`GET /api/orders/{id}` (مع تحقق ملكية العميل `BR-09`).
- [x] شاشات Angular (وفق `ux/DESIGN.md` و`ux/index.html`):
  - [x] `CartService` بـ Signals (سلة لمطعم واحد + Modal تأكيد مسح السلة عند التبديل لمطعم آخر + حفظ مؤقت في `localStorage` محمي ضد SSR).
  - [x] زر `Add to cart` و`QuantityStepper` (`1..20`) داخل شاشة المنيو (معطّل للوجبة غير المتاحة أو المطعم المغلق) + ملخص السلة الجانبي/الشريط السفلي للموبايل.
  - [x] شاشة `Cart` (`/cart`) وشاشة `Checkout` (`/checkout`: اختيار/إضافة/حذف عنوان + الهاتف + مراجعة الإجمالي + Cash on Delivery + عرض أخطاء `409`/`400` بوضوح).
  - [x] شاشة `My Orders` (`/orders`) وتفاصيل الطلب (`/orders/:id`) مع `OrderProgressStepper` (`PLACED → ACCEPTED → PREPARING → READY` أو `REJECTED`) وزر Refresh.
- [x] اختبارات Integration للـ `OrderService` (`OrderAndCheckoutTests` — 11/11 خضراء): سعر مزوّر، Snapshot بعد تغيير الأسعار وحذف العنوان، كمية 0/21، دفع غير كاش، مطعم مغلق، وجبة غير متاحة، سلة من مطعمين، وتعدّي عميل/مالك على طلبات وعناوين غيره.

**Definition of Done (المرحلة 3):** العميل ينشئ طلب COD حقيقي ينحفظ بـ Snapshot في PostgreSQL، وكل حالات التحقق السيئة مرفوضة ومختبرة. ✅

---

### المرحلة 4 — بوابة صاحب المطعم الرفيعة (Thin Owner Portal) ✅
> **الهدف:** إغلاق الدورة التشغيلية بحيث الطلب يُستقبل ويُعالج فعليًا (BR-09, BR-10).

- [x] Backend `/api/owner/**` (بالتحقق من ملكية المطعم في كل طلب):
  - [x] `GET /api/owner/orders` (الطلبات الواردة لمطعم المالك فقط، قابلة للفلترة حسب الحالة).
  - [x] `PATCH /api/owner/orders/{orderId}/status` مع State Machine صارمة (`BR-10`):
    - المسموح فقط: `PLACED → ACCEPTED`, `PLACED → REJECTED`, `ACCEPTED → PREPARING`, `PREPARING → READY`.
    - أي انتقال غير صالح (مثل `REJECTED → PREPARING` أو `PLACED → READY`) يُرفض بـ `409 Conflict` (`INVALID_STATUS_TRANSITION`).
  - [x] `PATCH /api/owner/restaurant/open` لفتح/إغلاق المطبخ حيًّا مع انعكاس فوري على Checkout (`BR-05`).
  - [x] `GET /api/owner/menu` و`PATCH /api/owner/menu/{itemId}/availability` (لتغيير `available` و`outOfStockIngredients` اختياريًا).
  - [x] `POST /api/owner/menu` و`PUT /api/owner/menu/{itemId}` لإضافة وتعديل الوجبات (السعر > 0 مع حفظ Snapshots الطلبات القديمة).
- [x] Frontend `features/owner/` (بـ `OwnerSidebar` الداكن `#1C1917` من `ux/DESIGN.md`):
  - [x] شاشة **Incoming Orders** تعرض الطلبات وتفاصيلها وفلاتر الحالة وأزرار الانتقال المتاحة فقط لكل حالة (`Accept order` / `Reject` / `Start preparing` / `Mark ready`) مع معالجة `409`.
  - [x] شاشة **Menu Management** (تبديل توفر الوجبة مع سبب اختياري + فورم الإضافة والتعديل + زر فتح/إغلاق المطبخ).
- [x] اختبارات Integration (`OwnerPortalTests` — `14/14` خضراء) واختبارات Angular (`owner-portal.component.spec.ts` — `17/17` خضراء): مالك A يعدّل طلباته ووجباته بنجاح؛ مالك B يأخذ `403` على مطعم A؛ انتقال حالة غير صالح يأخذ `409`.

**Definition of Done (المرحلة 4):** دورة كاملة تعمل: العميل يطلب → المالك يقبل ويحضّر ويجهّز → العميل يعمل refresh ويرى `READY`، وتعديل توفر وجبة أو إغلاق المطعم يمنع طلبها فورًا. ✅

---

### المرحلة 5 — الجودة، SSR، الاختبارات وCI (Quality Gates) ✅
> **الهدف:** التأكد إن المشروع صلب عند البناء والتشغيل النظيف وعلى الموبايل والديسكتوب.

- [x] مراجعة `foodAngular/src/app/app.routes.server.ts`: جعل الصفحات الديناميكية تستخدم `RenderMode.Client` بدون الاعتماد على DB وقت `ng build` (أُنجزت مبكرًا ضمن المرحلة 1).
- [x] إعداد قاعدة اختبار معزولة في Spring (`@ActiveProfiles("test")` + `application-test.yaml` على `foodhub_test` + `database/docker-init/01-create-test-db.sql`) مع اختبار يتحقق من عدم لمس قاعدة `foodhub` الحية أبدًا.
- [x] كتابة اختبارات Angular أساسية للـ `CartService` و`RestaurantsComponent` و`Checkout` و`OwnerPortalComponent` (`17/17` خضراء).
- [x] فحص Responsive + Keyboard Focus + Empty/Loading/Error states على `375px` و`1280px` وإصلاح 3 عيوب موبايل (التفاف الـ Topbar بدون overflow، إخفاء scrollbar أسفل الفلاتر، وإزالة underline من روابط `.button`).
- [x] إضافة GitHub Actions workflow (`.github/workflows/ci.yml`) يشغّل:
  - `foodhub`: `postgres:19` service + Java 25 `./mvnw -B test`
  - `foodAngular`: Node 24 `npm ci && npm test -- --watch=false && npm run build`

**Definition of Done (المرحلة 5):** الـ CI جاهز بالكامل على Clean Checkout، قاعدة الاختبارات معزولة عن التطوير، ولا توجد أخطاء Console أو Overflow في المتصفح على موبايل وديسكتوب. ✅

---

### المرحلة 6 — الرفع على GitHub وعرض البروتوتايب التفاعلي (GitHub & Prototype Showcase) ✅
> **الهدف:** مستودع GitHub نظيف وموثّق بالكامل، مع رابط عرض حيّ للبروتوتايب التفاعلي عبر GitHub Pages ولقطات شاشة حقيقية وCI أخضر (تم تأجيل استضافة السيرفر السحابي والـ Dockerfiles باختيار المستخدم).

- [x] التقاط لقطات شاشة حقيقية من تطبيق Angular الحيّ (`docs/screenshots/storefront-desktop.png`, `menu-cart-desktop.png`, `menu-cart-mobile.png`).
- [x] إضافة workflow نشر GitHub Pages (`.github/workflows/pages.yml`) لعرض البروتوتايب التفاعلي `ux/index.html` أونلاين على `https://abd-alluh.github.io/FoodHub/`.
- [x] كتابة `README.md` نهائي صادق ومنظم يحتوي على:
  - Badges لحالة CI وGitHub Pages + رابط البروتوتايب التفاعلي الحيّ.
  - لقطات الشاشة الحقيقية (ديسكتوب وموبايل).
  - ما يعمل الآن في `v1.0` + ما هو مؤجل لـ `v1.1` / `v2.0` + جدول قواعد الأعمال (`BR-01..BR-11`) + خطوات التشغيل المحلي ومتغيرات البيئة والاختبارات.
- [x] مراجعة نهائية كاملة لتاريخ Git (Zero secrets / Zero `.env` / Zero `database/data`) وإنشاء ريبو `abd-alluh/FoodHub` ورفع فرع `main` وتفعيل GitHub Pages.
- [ ] *(مؤجل حسب قرار المستخدم):* Multi-stage Dockerfiles والنشر السحابي المدفوع للباك إند والداتابيز.

**Definition of Done (المرحلة 6 — GitHub Showcase):** GitHub repo نظيف + CI أخضر + رابط GitHub Pages شغال للبروتوتايب + توثيق صادق بلقطات شاشة حقيقية. ✅

---

## 6. أهم 4 أفخاخ لازم نتجنبها (Guardrails)

1. **لا ترفع النسخة الحالية (Browse-only) وتسوّقها كمشروع طلب طعام** — إما نكمّل دورة الطلب والمالك أو نعدّل النص بوضوح لو هترفع Preview مبكر.
2. **لا تعتمد على `ddl-auto: update` أو على `database/data` المحلي كطريقة نشر** — Flyway + Docker Compose هم الضمان إن الـ Schema والبيانات تتكرر بنفس الشكل على أي جهاز أو سيرفر.
3. **لا تثق أبدًا في الأسعار أو الصلاحيات أو التوفر القادم من المتصفح** — كلهم يتحسبوا ويتحققوا في الباك إند داخل Transaction واحدة.
4. **لا تقع في فخ التوسع المبكر (Over-engineering):** لا Microservices، لا مخزون كميات ERP، لا دفع إلكتروني، لا WebSockets قبل ما v1.0 يترفع ويشتغل بثبات.

---

## 7. سجل الجلسات والتحديثات (Progress Log)

| التاريخ | الجلسة / المرحلة | الملخص |
|---|---|---|
| 2026-12-20 → 2026-12-21 | Sprint 0 (جزئي) + Sprint 1 | بناء API المطاعم والمنيو، واجهات Angular للمطاعم والمنيو وحالات الإغلاق والمخزون، وإعداد `database/data` و`ux/` |
| 2026-12-25 | المراجعة الشاملة + مشاورة Astra & Sol | رصد الحالة الحية وتعارض PostgreSQL واختبار Angular المكسور، والاتفاق على خطة v1.0 وتوثيقها في `docs/` |
| 2026-12-25 | المرحلة 1 — خطوة 1 (Git + Hygiene) | تهيئة Git monorepo في الجذر (وإزالة `foodAngular/.git` الافتراضي)، إضافة `.gitignore` جذري و`.env.example` و`README.md`، فصل كلمة مرور DB من `application.yaml`، وأول Commit نظيف |
| 2026-12-25 | المرحلة 1 — خطوة 2 (Database + Flyway) | إضافة Flyway (`V1__init_schema.sql`) + `ddl-auto: validate` + `R__dev_seed.sql` (dev-only) + إصلاح `database/seed.sql` + `docker-compose.yml`؛ التحقق بنجاح على DB فاضية (dev/prod) وترقية `foodhub` الحية إلى 8 مطاعم / 64 وجبة |
| 2026-12-26 | المرحلة 1 — خطوة 3 (إكمال المرحلة 1 بالكامل!) | CORS مركزي، `RestaurantResponse` DTO و`GET /api/restaurants/{id}`، `GlobalExceptionHandler` (`ProblemDetail`)، فحص DB حقيقي في `/api/health`، Angular Dev Proxy + `API_BASE_URL`، `paramMap` تفاعلي، صفحة 404، `RenderMode.Client`، توحيد اللغة الإنجليزية، 5 اختبارات MockMvc + 6 اختبارات Vitest خضراء |
| 2026-12-26 | المرحلة 2 (Authentication & Ownership — JWT) | Flyway `V2__users_and_ownership.sql`، `SecurityConfig` + JWT HS256 + BCrypt، `/api/auth/**` و`/api/owner/**` بملكية المطعم (`BR-09`)، `DevOwnerSeeder` (dev-only)، `AuthService` + `authInterceptor` + Guards + `/login`, `/register`, `/owner` + `TopbarComponent`؛ 8/8 اختبارات Spring و10/10 اختبارات Angular خضراء |
| 2026-12-26 | المرحلة 3 (Customer Cart, Checkout & My Orders) | Flyway `V3__addresses_and_orders.sql`، `AddressController` و`OrderController`/`OrderService` الذري (`BR-01..BR-09`)، `CartService` بـ Signals + BR-01 modal، شاشات `/cart`, `/checkout`, `/orders`, `/orders/:id` بـ `OrderProgressStepper`؛ 11/11 اختبارات Spring و15/15 اختبارات Angular + build خضراء |
| 2026-12-26 | المرحلة 4 (Thin Owner Portal) | `OrderStatus.canTransitionTo` (`BR-10`), `OwnerPortalService` + `OwnerOrderController` + `OwnerMenuController` + `PATCH /restaurant/open`، واجهة `/owner` الكاملة (Incoming Orders + Menu Management + فتح/إغلاق المطبخ)؛ `14/14` اختبارات Spring و`17/17` اختبارات Angular + build خضراء |
| 2026-12-26 | المرحلة 5 (Quality Gates & GitHub Actions CI) | عزل قاعدة الاختبار `foodhub_test` (`@ActiveProfiles("test")` + `application-test.yaml` + `01-create-test-db.sql`)، إزالة تحذيرات الـ build/validator، إضافة `.github/workflows/ci.yml` (`postgres:19` + Java 25 + Node 24)، وفحص المتصفح الحي على `1280px` & `375px` مع إصلاح 3 عيوب CSS موبايل (0 أخطاء Console، 0 overflow) |
| 2026-12-26 | المرحلة 6 (GitHub Release & Interactive Prototype Showcase) | دمج تحسينات `database/start.ps1` و`application.yaml`، التقاط 3 لقطات شاشة حقيقية (`docs/screenshots/`)، إضافة GitHub Pages workflow (`pages.yml`) لعرض `ux/index.html` أونلاين، إنهاء `README.md` الاحترافي، فحص أمان تاريخ Git بالكامل، وإنشاء ورفع ريبو `abd-alluh/FoodHub` |
