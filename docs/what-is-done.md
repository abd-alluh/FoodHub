# FoodHub — What Is Done (الموقف الحالي وسجل التقدم)

> **آخر تحديث:** 2026-12-25  
> **الهدف من الملف:** سجل حيّ وموثّق لكل اللي اتعمل في مشروع FoodHub حتى الآن، الحالة الفعلية وقت الفحص، والعيوب أو الفجوات المرصودة قبل الانتقال للخطوات الجاية.  
> **الخطة وقائمة المهام:** راجع [to-do-plan.md](./to-do-plan.md).

---

## 1. ملخص سريع للحالة الحالية

المشروع حاليًا في مرحلة **تصفّح المطاعم والمنيو (Sprint 1 مكتمل شكليًا + جزء من Sprint 0)**، مع نظام تصميم جاهز للـ MVP كامل في مجلد `ux/`.  
لكنه لسه **تطبيق قراءة فقط (Read-Only)**: مفيش Git repo، مفيش Auth/Security، مفيش Cart أو Checkout أو Orders، ومفيش Owner Portal — وده اللي مخليه حاليًا يظهر كـ "ديمو" مش مشروع جاهز للرفع.

| المحور | التقدم التقريبي | الحالة الحالية |
|---|---|---|
| **Sprint 0 — التأسيس والبيئة** | ~85% | Git monorepo + `.gitignore` + `README.md` + `.env.example` + **Flyway (`V1__init_schema.sql`) + `ddl-auto: validate` + Dev Seed كامل (8 مطاعم / 64 وجبة) + `docker-compose.yml`** تمّوا وتم التحقق منهم؛ متبقّي CORS المركزي، Angular API proxy، Health حقيقي، و`ProblemDetail` |
| **Sprint 1 — التصفّح والمنيو** | ~85% | شاشات المطاعم والمنيو شغالة ومتصلة بالـ API مع حالات Loading/Error/Empty وحالة المطعم المغلق والمكوّن الناقص؛ فاضل إصلاحات صغيرة في الـ API/Routes والاختبارات |
| **Sprint 2 — الهوية والصلاحيات (Auth)** | 0% | `spring-boot-starter-security` غير مضاف أصلًا في `pom.xml` |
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

---

## 4. نتائج الفحص الحيّ الأخير (2026-12-25)

### ما تم التحقق منه فعليًا
| الفحص | النتيجة المرصودة | الحالة |
|---|---|---|
| فحص Git في جذر `FoodHub` | `fatal: not a git repository` | ❌ غير مهيأ |
| بناء Angular (`npm run build`) | نجح (`exit 0`) — الحزمة الأولية `316.06 kB`، وعمل prerender لمسارين | ✅ ناجح |
| اختبارات Angular (`npm test -- --watch=false`) | فشل (`exit 1`) — 1 ناجح و1 فاشل في `app.spec.ts:22` (يبحث عن `Hello, foodAngular`) | ❌ فاشل |
| المنافذ والخدمات الحية (`4200`, `8080`, `5432`) | الثلاثة شغالين: `4200` يرجع `HTTP 200`، `8080` يرد، `5432` يعمل عليه PostgreSQL الخدمة القديمة | ⚠️ تعارض DB |
| حالة `database/data` (`pg_ctl status`) | `pg_ctl: no server running` (`exit 3`) | ❌ متوقفة |
| بيانات الـ API الحية (`GET /api/restaurants` و`/1/menu`) | يرجع **3 مطاعم و3 وجبات فقط** (من القاعدة القديمة، مش نسخة المشروع) | ⚠️ بيانات قديمة |

### ما لم يُتحقّق منه في جلسة الفحص الأخيرة
- `mvnw.cmd test`: لم يُشغّل لوجود الباك إند شغال بالفعل على `8080` (ومحاولة compile داخل sandbox توقفت عند lock ملفات `.m2`).
- مراجعة بصرية بلقطات شاشة (Desktop `1280px` / Mobile `375px`) للواجهة الحية.

---

## 5. قائمة العيوب والفجوات المرصودة (Must Fix / Tech Debt)

### أولوية حرجة (تمنع الرفع أو تكسر التشغيل النظيف)
1. ~~**لا يوجد Git Repo ولا `.gitignore` جذري ولا `README.md` جذري:**~~ ✅ **تم الحل (2026-12-25).**
2. ~~**تعارض نسختين PostgreSQL على المنفذ `5432`:**~~ ✅ **تم الحل (2026-12-25):** الـ Schema والـ Seed بقوا مُدارين بالكامل بـ Flyway، وقاعدة `foodhub` الحية على `5432` فيها الآن كل الـ 8 مطاعم والـ 64 وجبة ومتوافقة مع `ddl-auto: validate`.
3. ~~**`database/seed.sql` غير مكتمل على قاعدة جديدة:**~~ ✅ **تم الحل (2026-12-25):** تم إكماله بالـ 8 مطاعم، بالإضافة لـ `R__dev_seed.sql` التلقائي في التطوير.
4. **إعدادات التطوير لسه محتاجة استكمال:**
   - ✅ تم نقل كلمة مرور DB لـ `.env` واستبدال `ddl-auto: update` بـ Flyway + `ddl-auto: validate`.
   - عنوان `http://localhost:8080` ما زال مكتوبًا ثابتًا في `restaurants.service.ts` و`health.component.ts`.
   - `@CrossOrigin(origins = "http://localhost:4200")` ما زال مكررًا يدويًا على الـ controllers.
5. **غياب التدفق الأساسي للمنتج:** لا يوجد Auth/Spring Security ولا Cart ولا Checkout ولا Orders ولا Owner Portal، بينما نص الصفحة الرئيسية يعد العميل بالسلة والدفع عند الاستلام.

### أولوية عالية (عيوب جودة وثقة ومخاطر نشر)
6. **اختبارات مكسورة أو شبه معدومة:** `app.spec.ts` مكسور، و`FoodhubApplicationTests.java` فيه `contextLoads()` فاضي بيشتغل على قاعدة التطوير مش قاعدة اختبار معزولة.
7. **إعداد Angular SSR Prerender (`app.routes.server.ts`):** `RenderMode.Prerender` محطوط على `**` — خطر عند النشر إذا اعتمد البناء على API غير متاح وقت الـ build.
8. **عدم وجود Global Error Handler:** مفيش `@RestControllerAdvice` يرجّع عقد أخطاء موحد (`400/401/403/404/409/422` حسب BR-11).
9. **Health Endpoint غير صادق:** `HealthController.java` يرجع `{"status":"UP"}` دائمًا بدون فحص اتصال PostgreSQL.

### أولوية متوسطة (تحسينات API وUX)
10. **جلب غير فعّال للمطعم في صفحة المنيو:** `RestaurantMenuComponent.loadMenu()` ينادي `getAll()` بدل `GET /api/restaurants/{id}` (الـ endpoint ده غير موجود لسه).
11. **`GET /api/restaurants/{id}/menu` يرجع `200 []` لو المطعم غير موجود** بدل `404 Not Found`.
12. **`RestaurantController` يرجع كيان `Restaurant` مباشرة** بدل DTO، وفيه عدم اتساق بسيط في التنسيق.
13. **`route.snapshot.paramMap` غير تفاعلي** في `RestaurantMenuComponent` (لو المستخدم انتقل بين مطعمين مباشرة لن يُعاد التحميل).
14. **لا يوجد مسار `**` (404)** في `app.routes.ts`.
15. **خلط لغوي وإمكانية وصول (A11y):** `<html lang="en">` وواجهة إنجليزي بينما شارات توفر الوجبة بالعربي؛ وقائمة `cuisines` في `RestaurantsComponent` مكتوبة ثابتة؛ و`.search-field input` في `restaurants.component.css` يزيل `outline: 0`.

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
| **BR-09** | العميل يرى طلباته فقط؛ المالك يدير مطعمه فقط | ⬜ لم يبدأ |
| **BR-10** | رفض انتقالات حالة الطلب غير الصالحة | ⬜ لم يبدأ |
| **BR-11** | أخطاء API موحدة وواضحة بدون Stack Traces | ⬜ لم يبدأ |
| **BR-12** | Idempotency key لمنع تكرار الطلب (تحسين لاحق) | ⏭️ مؤجل لما بعد v1.0 |
