# 00 — وثيقة متطلبات المنتج والمعمارية التقنية: لوحة تحكم السوبر أدمن (`Mot7km Super Admin`)

> **المنتج:** Mot7km (متحكم) — منصة SaaS لإدارة المطاعم والكافيهات والمنيو الرقمي (`Egypt EGP`)  
> **الهدف:** بناء مركز قيادة تشغيلي ومالي وآمن لمؤسس وفريق **Mot7km** لإدارة المطاعم (`Tenants`)، مراجعة وتفعيل اشتراكات **`InstaPay (01278988474)`** خلال دقائق، مراقبة تكلفة الذكاء الاصطناعي، متابعة الإحالات الفيروسية، وحل مشاكل الدعم.  
> **المرتبط في الكود الحالي:** مسارات المصادقة الأساسية في `swagger_v2.json` (`/api/SuperAdmin/SignUp|Login|RefreshToken|Logout|Update|Delete`) — مع بناء موديولات التشغيل فوقها.

---

## 1. المشكلة والهدف التجاري (`Why Now?`)

بدون لوحة `Super Admin` حقيقية في الـ MVP، سيضطر المؤسس لفتح قاعدة البيانات يدوياً لتفعيل كل تحويل `InstaPay`، ولن يرى من توقف في منتصف الـ Onboarding، ولا كم يستهلك كل مطعم من توكنز الـ AI، ولا أي مطعم يجلب عملاء من شريط `Powered by Mot7km`.

**الأهداف القابلة للقياس (`Success Metrics`):**
- زمن مراجعة وتفعيل تحويل `InstaPay` من لحظة الطلب: **`≤ 15–30 دقيقة`** (عبر شاشة Queue واحدة بنقرتين).
- **صفر** تدخل مباشر في Database الإنتاج لأي عملية يومية (تجديد، تمديد Trial، حظر، خصم).
- رؤية لحظية لـ **MRR الحقيقي، التحويل من Trial لمدفوع، وتكلفة الـ AI بالـ EGP**.

---

## 2. المستخدمون والأدوار (`Admin Personas & RBAC`)

| الدور (`Role`) | المسؤولية | الصلاحيات الأساسية |
| :--- | :--- | :--- |
| **`Owner` (المؤسس)** | الإدارة الكاملة والتسعير والأمان | كل الصلاحيات + تعديل الباقات + إدارة المشرفين + Impersonation + سجل المراجعة |
| **`FinanceOps` (مراجع الدفع)** | مراجعة تحويلات `InstaPay` والفواتير | عرض الإيصالات (`Signed URL`) + `Approve / Reject` + تمديد/تصحيح فترة الاشتراك |
| **`SupportOnboarding` (الدعم والـ Onboarding)** | مساعدة المطاعم ورفع منيوهات المؤسسين | عرض المطاعم + تمديد Trial (`مرة واحدة ≤ 7 أيام`) + إعادة تصفير/منح حصة AI + رفع منيو بالنيابة + التذاكر |
| **`Analyst` (مراقبة نمو)** | متابعة الأرقام بدون تعديل | قراءة فقط للـ KPIs والإحالات (`K-factor`) |

---

## 3. المتطلبات الوظيفية حسب الأولوية (`P0` → `P1` → `P2`)

### 🔴 `P0` — إجباري لإطلاق الـ MVP
1. **`F1.` نظرة عامة تنفيذية (`/`):**
   - 4 بطاقات KPIs قابلة للنقر: طلبات `InstaPay` المعلّقة (`Pending` + تنبيه أحمر إذا تعدى `30` دقيقة)، `MRR` و`ARR` الفعلي، المطاعم النشطة vs. التجربة (`Trialing` + تنبيه انتهاء خلال `48` ساعة)، ونسبة التحويل `Trial → Paid` + تكلفة AI اليوم/الشهر.
2. **`F2.` طابور تفعيل تحويلات `InstaPay` (`/payments` — `01278988474`):**
   - تصميم **Split-Pane**: قائمة الطلبات يمين/يسار + معاينة صورة الإيصال (`Signed URL` مع Zoom & Rotate) + رابط واتساب مباشر للعميل + وسم خصم `Founding Member 30%` + أزرار **`Approve & Activate`** و**`Reject`** بأسباب جاهزة أو مخصصة.
3. **`F3.` إدارة المطاعم والمشتركين (`/tenants` و`/tenants/:id`):**
   - بحث فوري + فلاتر ذكية بضغطة واحدة (`تنتهي تجربتهم خلال 48 ساعة`، `0 منتجات`، `وصلوا لحد 20 منتج في Free`).
   - ملف المطعم `360°` بـ `5` تبويبات: الملخص، الاشتراك والفواتير (تمديد التجربة `+7/+14` وتعديل الباقة)، سجل الـ AI (رفع بالنيابة + `+3` محاولات)، النشاط والشكاوى، والإجراءات الحساسة (دخول قراءة فقط `View-as-Tenant` + إيقاف مؤقت `Suspend`).
4. **`F4.` إدارة الباقات وأكواد الخصم (`/plans`):**
   - تعديل حدود باقات `Option A` (`free`, `starter`, `pro_brand`)، أكواد الخصم (`FOUNDING30`, `RAMADAN27`)، وإعدادات `instaPayNumber` و`supportWhatsapp`.

### 🟠 `P1` — التشغيل والنمو
5. **`F5.` مراقب الذكاء الاصطناعي (`/ai-imports`):**
   - طابور `MenuImportJobs` (`pending`, `processing`, `ready`, `committed`, `failed`) + مؤشر التوكنز والتكلفة بـ EGP + فحص أخطاء الـ JSON + رفع منيو بالنيابة + منح `+3` محاولات.
6. **`F6.` لوحة النمو الفيروسي والإحالات (`/growth`):**
   - قمع التحويل (`Activation Funnel`) + تقرير `K-factor` لشريط `Powered by Mot7km` + زر **"منح شهر Pro مجاني كمكافأة إحالة"** + إجمالي طلبات واتساب والعمولات الموفّرة.
7. **`F7.` الدعم الفني والرقابة والإعلانات (`/support`):**
   - تذاكر `help_support` وبلاغات المحتوى المخالف + محرر إشعارات FCM المستهدفة (`Broadcast`) مع معاينة حية.

### 🟡 `P2` — الحوكمة والتوسع
8. **`F8.` سجل التدقيق وفريق المشرفين وصحة النظام (`/security`):**
   - سجل `AdminAuditLogs` غير قابل للتعديل + إدارة أدوار المشرفين (`RBAC`) + مراقبة API وHangfire وSupabase Storage.

---

## 4. المعمارية التقنية وكيفية عمل النظام (`Technical Architecture & How It Works`)

### 4.1 دورة حياة التطبيق (`App Boot & Data Flow`)
1. **`index.html` → `app/main.tsx`:**
   - يلتف التطبيق حول `<Provider store={store}>` (Redux Toolkit)، ثم `ThemeProvider` (Light/Dark عبر CSS class `.dark`)، `LanguageProvider` (`ar` RTL / `en` LTR مع خطوط `Cairo` و`Roboto`)، `ToastProvider`، و`AuthProvider`.
   - يتم عرض `<GlobalLoadingOverlay />` على مستوى الجذر ليعكس حالة التحميل العامة في Redux (`state.ui.globalLoading`).
2. **التوجيه وتقسيم الحزم (`app/routes/routes.tsx` + `src/components/common/lazyPage.tsx`):**
   - جميع الصفحات محمّلة كسولاً (`React.lazy` + `Suspense` مع `PageLoader`) لتقليل الحزمة الأولية.
   - `vite.config.ts` يقسم مكتبات `react-vendor` و`icons-vendor` في حزم مستقلة قابلة للتخزين المؤقت.
3. **إدارة الحالة عبر Redux Toolkit (`src/store/`):**
   - **`src/store/index.ts`:** يجمع `uiReducer` و`superAdminReducer`.
   - **`src/store/slices/uiSlice.ts`:** يدير `globalLoading`، `loadingMode` (`'fullscreen' | 'spinner'`)، `loadingText`، `isDemoMode`، وعدادات الشريط الجانبي (`badges`).
   - **`src/store/slices/superAdminSlice.ts`:** يحتوي على كافة الـ `AsyncThunks` (`fetchOverviewData`, `fetchPaymentRequestsThunk`, `approvePaymentThunk`, `rejectPaymentThunk`, `fetchTenantsThunk`, `fetchTenantDetailThunk`, `extendTrialThunk`, `overrideSubscriptionThunk`, `suspendTenantThunk`, `fetchPlansAndConfigThunk`, `savePlanThunk`, `savePaymentConfigThunk`, `upsertPromoCodeThunk`, `fetchAiImportsThunk`, `submitWhiteGloveImportThunk`, `grantAiQuotaThunk`, `fetchGrowthDataThunk`, `grantReferralRewardThunk`, `fetchSupportDataThunk`, `updateTicketStatusThunk`, `sendBroadcastThunk`, `fetchSecurityDataThunk`, `updateAdminRoleThunk`).
   - **`src/store/hooks.ts`:** يوفّر `useAppDispatch` و`useAppSelector` بالأنواع الكاملة.
4. **نظام التحميل الموحّد (`src/components/common/Loader.tsx` & `GlobalLoadingOverlay.tsx`):**
   - مكوّن `Loader` يدعم 3 أوضاع عبر خاصية `mode`:
     - `mode="spinner"`: مؤشر دوران مدمج داخل الأزرار أو البطاقات أو زاوية الشاشة.
     - `mode="fullscreen"`: شاشة تحميل كاملة مع خلفية ضبابية (`backdrop-blur`).
     - `mode="overlay"`: شاشة تحميل كاملة مع بطاقة مرتفعة (`card`) فوق التطبيق.
   - `GlobalLoadingOverlay` يقرأ `state.ui.globalLoading` و`state.ui.loadingMode` (`'fullscreen'` يعرض Overlay كامل الشاشة، و`'spinner'` يعرض كبسولة تحميل عائمة في الزاوية).
5. **طبقة الـ API والوضع التجريبي (`src/api/superAdminApi.ts` + `src/data/superAdminMock.ts`):**
   - تتصل بالمسارات `/api/SuperAdmin/*` على `VITE_API_BASE_URL` (افتراضياً `https://mot7km.runasp.net`) مع إرسال `Bearer` token.
   - في حال تعذر الوصول للخادم أو عدم نشر الـ Endpoints بعد، يتم التحويل تلقائياً إلى المخزن التفاعلي المحلي (`demoState`) مع تحديث شارة `Demo Mode` / `Live API` في الشريط العلوي.
6. **هوية التصميم (`Mot7km Design System`):**
   - الألوان في `app/index.css` و`design.md`: `--primary: #1683C7`، `--secondary: #0F766E`، `--accent: #06B6D4`، مع `.bg-brand-gradient` و`.text-gradient` وشعار `/assets/logo/Mot7km_Logo.png`.
   - المكوّنات القياسية الإلزامية: `PageHeader`، `TelemetryKpiCard`، `Select`، `SegmentedControl`، `Tabs`، `DropdownMenu`.
