# FoodHub — What Is Done (الموقف الحالي وسجل التقدم)

> **آخر تحديث:** 2026-12-26  
> **الهدف من الملف:** سجل حيّ وموثّق لكل اللي اتعمل في مشروع FoodHub حتى الآن، الحالة الفعلية وقت الفحص، والعيوب أو الفجوات المرصودة قبل الانتقال للخطوات الجاية.  
> **الخطة وقائمة المهام:** راجع [to-do-plan.md](./to-do-plan.md).

---

## 1. ملخص سريع للحالة الحالية

المشروع حاليًا في مرحلة **تصفّح المطاعم والمنيو (Sprint 1 مكتمل شكليًا + جزء من Sprint 0)**، مع نظام تصميم جاهز للـ MVP كامل في مجلد `ux/`.  
لكنه لسه **تطبيق قراءة فقط (Read-Only)**: مفيش Git repo، مفيش Auth/Security، مفيش Cart أو Checkout أو Orders، ومفيش Owner Portal — وده اللي مخليه حاليًا يظهر كـ "ديمو" مش مشروع جاهز للرفع.

| المحور | التقدم التقريبي | الحالة الحالية |
|---|---|---|
| **Sprint 0 — التأسيس والبيئة** | 100% ✅ | Git monorepo + `.gitignore` + `README.md` + `.env.example` + Flyway (`V1__init_schema.sql`) + `ddl-auto: validate` + Dev Seed + `docker-compose.yml` + CORS المركزي + Angular Proxy + `ProblemDetail` + Health يفحص DB |
| **Sprint 1 — التصفّح والمنيو** | 100% ✅ | شاشات المطاعم والمنيو + `GET /api/restaurants/{id}` + `404` حقيقي + `paramMap` تفاعلي + فلاتر cuisines ديناميكية + صفحة 404 + توحيد اللغة + 5 اختبارات Spring + 6 اختبارات Angular خضراء |
| **Sprint 2 — الهوية والصلاحيات (Auth)** | 100% ✅ | Spring Security + JWT HS256 + BCrypt + Flyway `V2` (`users`, `owner_id`) + `/api/auth/**` + `/api/owner/restaurant(s)` (`401`/`403` + `BR-09`) + Angular `AuthService`/`authInterceptor`/Guards + `/login`, `/register`, `/owner` + `TopbarComponent` |
| **Sprint 3 — السلة والطلب الكاش (Checkout & Orders)** | 0% | غير مبني لا في الباك إند ولا في الفرونت إند (رغم إن النص في الصفحة الرئيسية بيعد بيه) |
| **Sprint 4 — بوابة صاحب المطعم (Owner Portal)** | 0% | التصميم جاهز في `ux/` فقط؛ مفيش API أو شاشات في Angular |
| **Sprint 5 — الجودة والنشر (Quality & Deploy)** | ~10% | `npm run build` ناجح، لكن اختبار Angular بيفشل واختبار Spring وحيد وفاضي، ومفيش CI أو إعداد إنتاج |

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

---

## 4. نتائج الفحص الحيّ الأخير (2026-12-26)

### ما تم التحقق منه فعليًا
| الفحص | النتيجة المرصودة | الحالة |
|---|---|---|
| Git Monorepo (جذر `FoodHub`) | مهيأ على `main` + فروع نظيفة للمرحلة 1 بدون أسرار أو ملفات DB | ✅ ناجح |
| Flyway + `ddl-auto: validate` | نجح على DB فاضية (`dev`: 8 مطاعم/64 وجبة، `prod`: 0 مطاعم) وعلى `foodhub` الحية | ✅ ناجح |
| اختبارات Spring Boot (`mvnw test`) | `8/8` اختبارات MockMvc ناجحة (`health`, `restaurants`, `menu`, `404/400`, `CORS`, `register/login/me`, `401/403`, وملكية المطاعم `BR-09`) | ✅ ناجح |
| اختبارات Angular (`npm test -- --watch=false`) | `5` ملفات / `10/10` اختبارات Vitest ناجحة | ✅ ناجح |
| بناء Angular (`npm run build`) | نجح (`exit 0`, `396.23 kB` initial, `Prerendered 0 static routes`) | ✅ ناجح |
| الـ API الحي (`http://localhost:8080`) | `/api/health` (`200`, `database: UP`), `/api/restaurants/1` (`200`), `/999999` و`/999999/menu` (`404 ProblemDetail`), `/abc` (`400 ProblemDetail`) | ✅ ناجح |

### ما لم يُتحقّق منه بعد
- تشغيل `docker compose up -d` عمليًا (لعدم تثبيت Docker على الجهاز الحالي).
- مراجعة بصرية بلقطات شاشة (Desktop `1280px` / Mobile `375px`) بعد إعادة تشغيل `ng serve` بملف `proxy.conf.json`.

---

## 5. قائمة العيوب والفجوات المرصودة (المتبقي بعد المرحلة 1)

### ✅ تم إغلاقه بالكامل في المرحلة 1 (2026-12-25 → 2026-12-26)
- Git Monorepo + `.gitignore` + `.env.example` + `README.md` وفصل أسرار DB.
- Flyway (`V1__init_schema.sql`) + `ddl-auto: validate` + Dev Seed كامل (8 مطاعم / 64 وجبة) + `docker-compose.yml`.
- `CorsConfig` المركزي + `API_BASE_URL` + `proxy.conf.json` + `RenderMode.Client`.
- `RestaurantResponse` DTO + `GET /api/restaurants/{id}` + `404` حقيقي + `GlobalExceptionHandler` (`ProblemDetail`) + `HealthController` يفحص DB.
- إصلاح وتوسيع اختبارات Angular (`6/6`) وSpring Boot (`5/5`) + `NotFoundComponent` (`**`) + `paramMap` التفاعلي + توحيد اللغة + `focus-within` لحقل البحث + تعديل نص الصفحة الرئيسية ليعكس الوضع الحالي بصدق.

### ⬜ المتبقي لـ `v1.0` (المراحل 3 إلى 6)
1. **غياب التدفق الأساسي للطلب الكاش (المرحلة 3):** السلة لمطعم واحد (`BR-01`)، العناوين، `POST /api/orders` داخل `@Transactional` بحساب السيرفر والـ Snapshot (`BR-02..BR-08`)، وشاشة **My Orders**.
2. **غياب بوابة صاحب المطعم التشغيلية (المرحلة 4):** عرض الطلبات الواردة، State Machine صارمة (`BR-10`)، والتحكم في توفر الوجبات (الهيكل المحمي بـ JWT جاهز في `/owner`).
3. **عزل قاعدة الاختبار وCI والنشر (المراحل 5–6):** قاعدة اختبار معزولة في Spring، فحص بصري Responsive، GitHub Actions CI، Dockerfiles، وDeploy حيّ.

---

## 6. متابعة قواعد العمل من الـ Handbook (`BR-01` .. `BR-12`)

| القاعدة | الوصف المختصر | الحالة الحالية |
|---|---|---|
| **BR-01** | السلة والطلب من مطعم واحد فقط | ⬜ لم يبدأ |
| **BR-02** | الكمية أرقام صحيحة بين `1` و`20` | ⬜ لم يبدأ |
| **BR-03** | استخدام `BigDecimal` / `NUMERIC` للأسعار | 🟨 مطبّق في `Restaurant` و`MenuItem`، ينتظر `Order`/`OrderItem` |
| **BR-04** | السيرفر يحسب الأسعار من DB ولا يثق بالفرونت | ⬜ لم يبدأ |
| **BR-05** | منع الطلب من مطعم مغلق أو وجبة غير متاحة | 🟨 معروض في الواجهة فقط — لا يوجد تحقق سيرفر للطلبات بعد |
| **BR-06** | حفظ Snapshot لاسم وسعر الوجبة في `OrderItem` | ⬜ لم يبدأ |
| **BR-07** | الإجمالي = مجموع `(الكمية × السعر الحالي)` + رسوم التوصيل | ⬜ لم يبدأ |
| **BR-08** | إنشاء الطلب وعناصره في Transaction واحدة | ⬜ لم يبدأ |
| **BR-09** | العميل يرى طلباته فقط؛ المالك يدير مطعمه فقط | 🟨 مطبّق على `/api/owner/**` (تم التحقق منه في `AuthAndOwnershipTests`)، وسيُطبّق على الطلبات في المرحلة 3 |
| **BR-10** | رفض انتقالات حالة الطلب غير الصالحة | ⬜ لم يبدأ |
| **BR-11** | أخطاء API موحدة وواضحة بدون Stack Traces | ✅ مطبّق عبر `GlobalExceptionHandler` (`ProblemDetail`) و`include-stacktrace: never` |
| **BR-12** | Idempotency key لمنع تكرار الطلب (تحسين لاحق) | ⏭️ مؤجل لما بعد v1.0 |
