# FoodHub — What Is Done (الموقف الحالي وسجل التقدم)

> **آخر تحديث:** 2026-12-26  
> **الهدف من الملف:** سجل حيّ وموثّق لكل اللي اتعمل في مشروع FoodHub حتى الآن، الحالة الفعلية وقت الفحص، والعيوب أو الفجوات المرصودة قبل الانتقال للخطوات الجاية.  
> **الخطة وقائمة المهام:** راجع [to-do-plan.md](./to-do-plan.md).

---

## 1. ملخص سريع للحالة الحالية

المشروع أتمّ **جميع مراحل بناء وتجهيز `v1.0` للرفع على GitHub (المراحل 1 إلى 6 — GitHub + Interactive Prototype عبر GitHub Pages)**: الدورة التشغيلية الكاملة للعميل وصاحب المطعم، عزل قاعدة الاختبارات، فحص التجاوب، GitHub Actions CI، ولقطات الشاشة الحقيقية مع عرض البروتوتايب التفاعلي.

| المحور | التقدم التقريبي | الحالة الحالية |
|---|---|---|
| **Sprint 0 — التأسيس والبيئة** | 100% ✅ | Git monorepo + `.gitignore` + `README.md` + `.env.example` + Flyway (`V1__init_schema.sql`) + `ddl-auto: validate` + Dev Seed + `docker-compose.yml` + CORS المركزي + Angular Proxy + `ProblemDetail` + Health يفحص DB |
| **Sprint 1 — التصفّح والمنيو** | 100% ✅ | شاشات المطاعم والمنيو + `GET /api/restaurants/{id}` + `404` حقيقي + `paramMap` تفاعلي + فلاتر cuisines ديناميكية + صفحة 404 + توحيد اللغة + اختبارات Spring وAngular خضراء |
| **Sprint 2 — الهوية والصلاحيات (Auth)** | 100% ✅ | Spring Security + JWT HS256 + BCrypt + Flyway `V2` (`users`, `owner_id`) + `/api/auth/**` + `/api/owner/restaurant(s)` (`401`/`403` + `BR-09`) + Angular `AuthService`/`authInterceptor`/Guards + `/login`, `/register`, `/owner` + `TopbarComponent` |
| **Sprint 3 — السلة والطلب الكاش (Checkout & Orders)** | 100% ✅ | Flyway `V3` (`addresses`, `orders`, `order_items`) + `/api/addresses/**` + `/api/orders/**` (`@Transactional`, `BigDecimal`, Snapshots, `BR-01..BR-09`) + Angular `CartService`, Menu Cart Sidebar/Modal, `/cart`, `/checkout`, `/orders`, `/orders/:id` |
| **Sprint 4 — بوابة صاحب المطعم (Owner Portal)** | 100% ✅ | `/api/owner/orders` + `PATCH /status` (`BR-10` State Machine) + `PATCH /restaurant/open` + `/api/owner/menu` (`GET/POST/PUT` + `PATCH /availability`) + شاشة `/owner` كاملة (طابور الطلبات + إدارة المنيو والتوفر + فتح/إغلاق المطبخ) |
| **Sprint 5 — الجودة والـ CI (Quality Gates)** | 100% ✅ | قاعدة اختبار معزولة `foodhub_test` (`@ActiveProfiles("test")` + `application-test.yaml`) + `14/14` Spring (صفر تحذيرات) + `17/17` Angular + `npm run build` + فحص Responsive حي (`1280px` & `375px`، صفر أخطاء Console وإصلاح 3 عيوب موبايل) + `.github/workflows/ci.yml` |
| **Phase 6 — GitHub وملف عرض البروتوتايب** | 100% ✅ | لقطات شاشة حقيقية (`docs/screenshots/`) + `README.md` نهائي بـ Badges وجدول `BR-01..BR-11` + GitHub Pages (`pages.yml`) لعرض `ux/index.html` أونلاين + مراجعة أمان شاملة لتاريخ Git + الرفع على GitHub (`abd-alluh/FoodHub`) |

---

## 2. التقنيات والنسخ الفعلية في المشروع (Stack)

- **Frontend (`foodAngular/`):** Angular `22.2.0` (Standalone Components + Signals), `@angular/ssr` `22.2.3`, Express `5.1.0`, TypeScript `~6.0.2`, Vitest `^5.0.0`.
- **Backend (`foodhub/`):** Spring Boot `4.2.1`, Java `25` (في `pom.xml`، ويعمل على JDK `26.0.1`), Spring Data JPA, Spring Validation, Spring WebMVC, PostgreSQL JDBC Driver, DevTools.
- **Database (`database/`):** PostgreSQL `19` (تثبيت محلي على Windows + محاولة عزل cluster في `database/data`).
- **UX & Design System (`ux/`):** عقد تصميم كامل موثّق بـ WCAG AA في `ux/DESIGN.md` وبروتوتايب تفاعلي شامل في `ux/index.html`.

---

## 3. الإنجازات المكتملة حتى الآن (Done Checklist)

### أ) الباك إند (`foodhub/`)
- [x] إعداد مشروع Spring Boot وربطه بـ PostgreSQL عبر JPA (`foodhub/pom.xml`, `foodhub/src/main/resources/application.yaml`).
- [x] إنشاء نقطة فحص أولية `GET /api/health` في `foodhub/src/main/java/com/food/hub/HealthController.java`.
- [x] إنشاء كيان وريبو المطاعم: `Restaurant.java` (`id`, `name`, `cuisine`, `open`, `deliveryFee` من نوع `BigDecimal`) و`RestaurantRepository.java`.
- [x] إنشاء كيان وريبو الوجبات: `MenuItem.java` (`id`, `name`, `category`, `price`, `available`, علاقة `ManyToOne` مع `Restaurant`, وقائمتَي `ingredients` و`outOfStockIngredients` بـ `@ElementCollection`) و`MenuItemRepository.java`.
- [x] إنشاء DTO للردود `MenuItemResponse.java` لتجنب إرجاع علاقات JPA مباشرة في المنيو.
- [x] إنشاء `RestaurantController.java` مع نقطتين شغالين:
  - `GET /api/restaurants`
  - `GET /api/restaurants/{restaurantId}/menu` (مع `@Transactional(readOnly = true)`).

### ب) الفرونت إند (`foodAngular/`)
- [x] تفعيل `provideHttpClient(withFetch())` و`provideRouter` و`provideClientHydration` في `foodAngular/src/app/app.config.ts`.
- [x] إنشاء نماذج البيانات والخدمة: `restaurant.ts`, `menu-item.ts`, `restaurants.service.ts`.
- [x] بناء شاشة قائمة المطاعم (`restaurants.component.ts` + `restaurants.component.css`):
  - بحث بالاسم أو نوع المطبخ + أزرار فلترة حسب نوع الأكل + مسح الفلاتر.
  - Skeleton loading state، Error state مع زر `Try again`، Empty state، وحالة Open/Closed ورسوم التوصيل (`EGP`).
- [x] بناء شاشة منيو المطعم (`restaurant-menu.component.ts` + `restaurant-menu.component.css`):
  - فلترة حسب التصنيف (Categories مشتقة ديناميكيًا من وجبات المطعم).
  - عرض المكونات لكل وجبة والسعر بالـ `EGP`.
  - شريط تنبيه للمطعم المغلق + حالة عرض محسوبة: لو المطعم مغلق تظهر كل الوجبات «في انتظار فتح المطعم»؛ ولو مفتوح تظهر «جاهز للطلب» أو «غير متاح حاليًا» مع ذكر المكوّن الناقص «خارج المخزون».
  - حالة "Restaurant not found" لو رقم المطعم غير صحيح أو غير موجود.
- [x] إنشاء صفحة `/health` في `health.component.ts` وربط المسارات الأساسية في `app.routes.ts`.
- [x] تطبيق Design Tokens أساسية (ألوان، خطوط، Responsive breakpoints، `prefers-reduced-motion`، `:focus-visible`) في `foodAngular/src/styles.css`.

### ج) قاعدة البيانات والتصميم (`database/`, `ux/`)
- [x] إنشاء مجلد `database/` بسكربتات تشغيل/إيقاف (`start.ps1`, `stop.ps1`) وملف توثيق (`database/README.md`) و`database/.gitignore` (يستبعد `data/` و`postgres.log`).
- [x] إضافة **Flyway** (`spring-boot-starter-flyway` + `flyway-database-postgresql`) وMigration `V1__init_schema.sql` مع `ddl-auto: validate` و`open-in-view: false`.
- [x] فصل بيانات التطوير في `foodhub/src/main/resources/db/dev-seed/R__dev_seed.sql` (مُفعّلة في التطوير عبر `FLYWAY_LOCATIONS` أو `dev` profile، ومغلقة افتراضيًا في الإنتاج) وإصلاح `database/seed.sql` ليضم الـ 8 مطاعم كاملة و64 وجبة.
- [x] إضافة `docker-compose.yml` لـ PostgreSQL 19 (بمسار الـ volume الرسمي `/var/lib/postgresql`).
- [x] التحقق الفعلي على قاعدة بيانات فاضية (dev: `8` مطاعم / `64` وجبة؛ prod: `0` مطاعم / Schema فقط) وعلى `foodhub` الحية (`8` مطاعم / `64` وجبة / `16` غير متاحة مع أسباب المخزون).
- [x] كتابة عقد التصميم الكامل `ux/DESIGN.md` وبروتوتايب تفاعلي لجميع شاشات الـ MVP (العميل، السلة، Checkout، طلباتي، بوابة المالك، وحالات 403/404/409/422) في `ux/index.html`.

### د) إدارة المشروع وGit (تم إضافتها في 2026-12-25)
- [x] تهيئة Git monorepo في جذر `FoodHub` على فرع `main` (بعد إزالة `foodAngular/.git` الافتراضي الفارغ).
- [x] إنشاء `.gitignore` جذري يحمي من رفع `database/data/` و`.env` و`application-local.yaml` و`node_modules/` و`target/`.
- [x] إنشاء `.env.example` وفصل كلمة مرور PostgreSQL خارج `application.yaml` إلى ملفات محلية متجاهلة (`.env` و`application-local.yaml`).
- [x] إنشاء `README.md` جذري صادق يوثّق الحالة الحالية، خارطة `v1.0`، التشغيل المحلي، متغيرات البيئة، وأوامر الاختبار.

- [x] **إكمال المرحلة 1 (2026-12-26):**
  - [x] `CorsConfig.java` مركزي من `CORS_ALLOWED_ORIGINS` وحذف `@CrossOrigin` المكرر.
  - [x] `RestaurantResponse` DTO + `GET /api/restaurants/{id}` + `404` للمطاعم غير الموجودة.
  - [x] `GlobalExceptionHandler.java` (`@RestControllerAdvice` + RFC 9457 `ProblemDetail`) + `server.error.include-stacktrace: never`.
  - [x] `HealthController.java` يفحص اتصال PostgreSQL فعليًا (`200 UP` / `503 DOWN`).
  - [x] `proxy.conf.json` + `API_BASE_URL` في Angular + `RenderMode.Client` + `NotFoundComponent` (`**`) + `paramMap` تفاعلي + `cuisines` ديناميكية + `focus-within` لحقل البحث + توحيد اللغة الإنجليزية.
  - [x] 5 اختبارات MockMvc في Spring Boot + 6 اختبارات Vitest في Angular — كلها خضراء.

- [x] **المرحلة 2 — الهوية والصلاحيات (2026-12-26):**
  - [x] `V2__users_and_ownership.sql` (جدول `users` وفهرس إيميل case-insensitive وعمود `restaurants.owner_id`).
  - [x] `SecurityConfig`, `JwtService`, `AuthService`, `AuthController`, `OwnerRestaurantController`, و`DevOwnerSeeder` (معطّل افتراضيًا في الإنتاج).
  - [x] Angular `core/auth/` (`AuthService`, `authInterceptor`, `authGuard`, `ownerGuard`, `guestOnlyGuard`), `shared/components/topbar.component.ts`, `features/auth/` (`/login`, `/register`), و`features/owner/` (`/owner`).
  - [x] `8/8` اختبارات Spring Boot MockMvc + `10/10` اختبارات Angular Vitest خضراء.

- [x] **المرحلة 3 — السلة والطلب الكاش (2026-12-26):**
  - [x] `V3__addresses_and_orders.sql` (جداول `addresses`, `orders`, `order_items` مع قيود `CHECK` وفهارس الأداء).
  - [x] `AddressController` (`GET/POST/DELETE /api/addresses`) و`OrderController`/`OrderService` (`POST/GET /api/orders`, `GET /api/orders/{id}`) محمية بـ `ROLE_CUSTOMER` مع تحقق الملكية وحساب السيرفر بـ `BigDecimal` والـ Snapshots داخل `@Transactional` (`BR-01..BR-09`).
  - [x] إضافة معالج `HttpMessageNotReadableException` في `GlobalExceptionHandler` لإرجاع `400 INVALID_REQUEST_BODY` بدل `500` عند إرسال قيم Enum أو JSON غير صالحة.
  - [x] Angular `CartService` (Signals + `localStorage` محمي من SSR + BR-01 switch modal)، تحديث المنيو والـ `TopbarComponent`، وبناء `/cart`, `/checkout`, `/orders`, `/orders/:id` بـ `OrderProgressStepper` وألوان `ux/DESIGN.md`.
  - [x] `11/11` اختبارات Spring Boot MockMvc (`FoodhubApplicationTests` + `AuthAndOwnershipTests` + `OrderAndCheckoutTests`) + `15/15` اختبارات Angular Vitest + `npm run build` خضراء.

- [x] **المرحلة 4 — بوابة صاحب المطعم (`Thin Owner Portal`) (2026-12-26):**
  - [x] `OrderStatus.canTransitionTo(...)` (`BR-10`) + `OwnerPortalService`, `OwnerOrderController`, `OwnerMenuController`, وتحديث `OwnerRestaurantController` (`PATCH /api/owner/restaurant/open`).
  - [x] `GET /api/owner/orders` (مع فلتر `status` اختياري)، `PATCH /api/owner/orders/{orderId}/status` (`409 INVALID_STATUS_TRANSITION` لأي انتقال غير صالح و`403` لتعدي ملكية مطعم آخر).
  - [x] `GET /api/owner/menu`، `POST /api/owner/menu`، `PUT /api/owner/menu/{itemId}`، و`PATCH /api/owner/menu/{itemId}/availability` (تبديل التوفر + أسباب المكونات الناقصة مع تأثير فوري على Checkout وحفظ Snapshots الطلبات القديمة).
  - [x] شاشة `OwnerPortalComponent` (`features/owner/`) بتبويبي **Incoming Orders** و**Menu Management** + زر فتح/إغلاق المطبخ + فلاتر الحالات + فورم إضافة/تعديل الوجبات + تبديل التوفر السريع.
  - [x] `14/14` اختبارات Spring Boot MockMvc (`OwnerPortalTests` ضمنها) + `17/17` اختبارات Angular Vitest (`owner-portal.component.spec.ts` ضمنها) + `npm run build` خضراء.

- [x] **المرحلة 5 — بوابات الجودة والـ CI (2026-12-26):**
  - [x] عزل قاعدة اختبار Spring Boot عبر `@ActiveProfiles("test")` و`foodhub/src/test/resources/application-test.yaml` على `foodhub_test` (مع اختبار آلي يتحقق من `current_database() != 'foodhub'`) + سكربت `database/docker-init/01-create-test-db.sql` في `docker-compose.yml`.
  - [x] إزالة تحذيرات الـ build/validator (`List<@Valid OrderItemRequest>` وJackson 3 `.asString()`).
  - [x] إضافة GitHub Actions CI في `.github/workflows/ci.yml` (وظيفة Backend مع خدمة `postgres:19` وJava 25 + وظيفة Frontend على Node 24 مع `npm ci`, `npm test -- --watch=false`, `npm run build`).
  - [x] فحص Responsive وConsole حيّ في المتصفح على `1280px` و`375px` واكتشاف وإصلاح 3 عيوب CSS على الموبايل (التفاف الـ Topbar بدون overflow أو قص لأزرار `Sign in`/`Create account`، إخفاء شريط التمرير أسفل الفلاتر، وإزالة الخط السفلي من روابط `.button` في صفحة 404).

---

## 4. نتائج الفحص الحيّ الأخير (2026-12-26)

### ما تم التحقق منه فعليًا
| الفحص | النتيجة المرصودة | الحالة |
|---|---|---|
| Git Monorepo (جذر `FoodHub`) | مهيأ على `main` + فروع نظيفة للمراحل 1–5 بدون أسرار أو ملفات DB | ✅ ناجح |
| عزل قاعدة الاختبارات (`foodhub_test`) | `14/14` اختبارات Spring Boot نفّذت `V1+V2+V3` على `foodhub_test` بدون لمس بيانات `foodhub` الحية (وصفر صفوف متبقية بعد الاختبار) | ✅ ناجح |
| اختبارات Angular (`npm test -- --watch=false`) | `8` ملفات / `17/17` اختبار Vitest ناجح | ✅ ناجح |
| بناء Angular (`npm run build`) | نجح (`exit 0`, `Prerendered 0 static routes`) | ✅ ناجح |
| فحص المتصفح Responsive (`1280px` & `375px`) | صفر أخطاء Console، صفر طلبات فاشلة، `overflowCount: 0` على `/restaurants`, `/restaurants/1/menu`, `/cart`, `/login`, `/register`, `/does-not-exist` بعد إصلاح 3 عيوب موبايل | ✅ ناجح |

### ما لم يُتحقّق منه بعد
- تشغيل `.github/workflows/ci.yml` فعليًا على GitHub Actions (سيُختبر عند أول Push إلى GitHub في المرحلة 6).
- تشغيل `docker compose up -d` عمليًا (لعدم تثبيت Docker على الجهاز الحالي).

---

## 5. قائمة العيوب والفجوات المرصودة (المتبقي بعد المرحلة 5)

### ✅ تم إغلاقه بالكامل في المراحل 1–5 (2026-12-25 → 2026-12-26)
- Git Monorepo + `.gitignore` + `.env.example` + `README.md` وفصل أسرار DB.
- Flyway (`V1` + `V2` + `V3`) + `ddl-auto: validate` + Dev Seed كامل + `DevOwnerSeeder` + `docker-compose.yml` + قاعدة اختبار معزولة `foodhub_test`.
- Spring Security + JWT `HS256` + BCrypt + CORS مركزي + `GlobalExceptionHandler` (`ProblemDetail`) + `/api/health` يفحص DB.
- دورة العميل الكاملة + دورة صاحب المطعم الكاملة (قواعد العمل `BR-01..BR-11`).
- `14/14` اختبارات Spring Boot + `17/17` اختبارات Angular + فحص Responsive حي (`1280px`/`375px`) + GitHub Actions CI.

### ⬜ المتبقي لـ `v1.0` (المرحلة 6 فقط)
1. **التغليف والنشر الحيّ (المرحلة 6):** Multi-stage Dockerfiles (`foodhub` و`foodAngular`/Nginx)، الرفع على GitHub (مع تفعيل CI)، والـ Deploy الحيّ + Smoke Test كامل.

---

## 6. متابعة قواعد العمل من الـ Handbook (`BR-01` .. `BR-12`)

| القاعدة | الوصف المختصر | الحالة الحالية |
|---|---|---|
| **BR-01** | السلة والطلب من مطعم واحد فقط | ✅ مطبّق في `CartService` (مع Modal تأكيد) + تحقق السيرفر في `OrderService` |
| **BR-02** | الكمية أرقام صحيحة بين `1` و`20` | ✅ مطبّق في `CartService` + `@Min(1)/@Max(20)` + قيد DB `CHECK` |
| **BR-03** | استخدام `BigDecimal` / `NUMERIC` للأسعار | ✅ مطبّق في `Restaurant`, `MenuItem`, `CustomerOrder`, `OrderItem` |
| **BR-04** | السيرفر يحسب الأسعار من DB ولا يثق بالفرونت | ✅ مطبّق ومختبر (الـ API يتجاهل أي `subtotal`/`total` من العميل) |
| **BR-05** | منع الطلب من مطعم مغلق أو وجبة غير متاحة | ✅ مطبّق في الواجهة + تحقق سيرفر يرجّع `409 RESTAURANT_CLOSED` / `ITEM_UNAVAILABLE` (مع تحكم المالك الحيّ) |
| **BR-06** | حفظ Snapshot لاسم وسعر الوجبة في `OrderItem` | ✅ مطبّق ومختبر (تعديل الوجبة وحذف العنوان لا يغيّران إيصال الطلب القديم) |
| **BR-07** | الإجمالي = مجموع `(الكمية × السعر الحالي)` + رسوم التوصيل | ✅ مطبّق في `OrderService` بـ `BigDecimal` + `RoundingMode.HALF_UP` |
| **BR-08** | إنشاء الطلب وعناصره في Transaction واحدة | ✅ مطبّق عبر `@Transactional` في `OrderService.createOrder` |
| **BR-09** | العميل يرى طلباته فقط؛ المالك يدير مطعمه فقط | ✅ مطبّق ومختبر بالكامل على كل مسارات العميل والمالك (`403 FORBIDDEN`) |
| **BR-10** | رفض انتقالات حالة الطلب غير الصالحة | ✅ مطبّق عبر `OrderStatus.canTransitionTo` ومختبر (`409 INVALID_STATUS_TRANSITION`) |
| **BR-11** | أخطاء API موحدة وواضحة بدون Stack Traces | ✅ مطبّق عبر `GlobalExceptionHandler` (`ProblemDetail`) و`include-stacktrace: never` |
| **BR-12** | Idempotency key لمنع تكرار الطلب (تحسين لاحق) | ⏭️ مؤجل لما بعد v1.0 |
