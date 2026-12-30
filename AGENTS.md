# AGENTS.md — Machine-Readable Rules for AI Coding Agents

> **Audience:** AI Coding Agents only. Follow every rule below as a hard invariant. Do not deviate, invent parallel patterns, or bypass Redux.

---

## 1. Repository Map (Where Everything Lives)

- **Entry & Providers:** `app/main.tsx` (`Provider` → `ThemeProvider` → `LanguageProvider` → `ToastProvider` → `AuthProvider` → `App` + `GlobalLoadingOverlay`)
- **Router:** `app/routes/routes.tsx` (lazy-loaded via `lazyPage` in `src/components/common/lazyPage.tsx`)
- **Pages:** `app/routes/pages/{HomePage,LoginPage,PaymentsPage,BusinessesPage,SubscriptionsPage,AiImportsPage,GrowthPage,SupportPage,SecurityPage,WebsiteSettingsPage,DemoTemplatesPage,BlogCmsPage,FeaturesRoadmapPage,FaqAboutPage,LegalCmsPage,LeadsCrmPage,SeoMediaPage,DeletionQueuePage,NotFoundPage}.tsx`
- **Redux Store:**
  - `src/store/index.ts` — `store`, `RootState`, `AppDispatch`
  - `src/store/hooks.ts` — `useAppDispatch`, `useAppSelector`
  - `src/store/slices/uiSlice.ts` — `startLoading`, `stopLoading`, `forceStopLoading`, `setDemoMode`, `setSidebarBadges`
  - `src/store/slices/superAdminSlice.ts` — all domain state & `createAsyncThunk` actions
- **API & Mock Fallback:** `src/api/superAdminApi.ts`, `src/data/superAdminMock.ts`, `src/types/superAdmin.ts`
- **Auth & RBAC:** `app/context/AuthContext.tsx` (`Owner`, `FinanceOps`, `SupportOnboarding`, `Analyst`; `can(permission)`)
- **Layout & Navigation:** `src/components/layout/AppLayout.tsx`
- **Reusable UI & Loading:**
  - `src/components/common/Loader.tsx` (`mode: 'spinner' | 'fullscreen' | 'overlay'`)
  - `src/components/common/GlobalLoadingOverlay.tsx`
  - `src/components/common/PageLoader.tsx`
  - `src/components/common/header/PageHeader.tsx`
  - `src/components/common/kpi/TelemetryKpiCard.tsx`
  - `src/components/ui/{Select,SegmentedControl,Tabs,DropdownMenu}.tsx`
- **Design Tokens & Docs:** `app/index.css`, `DESIGN.md`, `docs/SUPER_ADMIN_PRD_AND_ARCHITECTURE.md`

---

## 2. Hard Invariant Rules (MUST FOLLOW)

### Rule 1 — Always Link State, API Calls & Mutations to Redux
- **NEVER** call `superAdminApi.*` directly inside React page/UI components for data fetching or mutations (the only allowed direct calls outside slices are `AuthContext.tsx` login/logout and `impersonateReadOnly` token generation).
- **ALWAYS** add new endpoints as `createAsyncThunk` in `src/store/slices/superAdminSlice.ts`, store results in `superAdmin` slice state, and consume via `useAppDispatch()` + `useAppSelector()` from `src/store/hooks.ts`.
- Whenever a thunk runs, update `setDemoMode(superAdminApi.isDemoMode())` and refresh `fetchSidebarBadges()` if badge counts (`pendingPayments`, `expiringTrials`, `failedAi`, `openTickets`, `newLeads`, `pendingDeletions`) can change.

### Rule 2 — Always Use the Unified Loading System (`Loader` & `GlobalLoadingOverlay`)
- **NEVER** create custom CSS/SVG spinners or ad-hoc `isLoading` full-screen overlays.
- **ALWAYS** use `src/components/common/Loader.tsx` and choose the appropriate `mode`:
  - `mode="spinner"` for inline/button/card spinners.
  - `mode="fullscreen"` or `mode="overlay"` for full-viewport blocking states.
- **ALWAYS** trigger global loading from Redux thunks using `dispatch(startLoading({ mode: 'fullscreen' | 'spinner', text?: string }))` in `try { ... } finally { dispatch(stopLoading()); }` so `<GlobalLoadingOverlay />` handles the UI automatically.

### Rule 3 — Always Reuse Mot7km Design System v3.0 (Dark Obsidian Luxury)
- **ALWAYS** lock UI to **Dark Obsidian Luxury ONLY (`#050914` / `#0A1124` / `#0F1830`)** per `DESIGN.md` v3.0 — **NEVER** add a Light/Dark toggle, `#000000` backgrounds, AI purple/violet accents (`#8B5CF6`, `purple-*`, `violet-*`), or banned fonts (`Inter`, `Roboto`, `Cairo`).
- **ALWAYS** use the 4-font precision stack (`Alexandria`, `IBM Plex Sans Arabic`, `Plus Jakarta Sans`, `JetBrains Mono`) and isolate Latin slugs/numbers/phones/prices in `<LtrNumber />` (`src/components/ui/LtrNumber.tsx`).
- **ALWAYS** import `PageHeader` from `src/components/common/header`, `TelemetryKpiCard` directly from `src/components/common/kpi/TelemetryKpiCard` (never barrel), and reuse `Mot7kmBackground`, `SpotlightCard`, `ScrollHorizonDivider`, `ResponsiveContainer`, `Select`, `SegmentedControl`, `Tabs`, `DropdownMenu`, and `useToast()`.
- **ALWAYS** use `.glass-bezel` / `.glass-obsidian` surfaces, `.btn-primary` (Ocean→Sky), `.btn-secondary`, `.btn-whatsapp-solid` (WhatsApp only), `.btn-vip-gold` / `.glass-bezel-gold` (`Pro Brand` & `Founding 30` only), `.btn-danger`, and untouched `/assets/logo/Mot7km_Logo.png`.

### Rule 4 — No 2FA & Strict Scope (No Non-Mot7km Bloat)
- **DO NOT** add 2FA / TOTP inputs, fields, or gates to `LoginPage`, `AuthContext`, or `SecurityPage`.
- **DO NOT** re-introduce non-PRD tenant ERP routes (`/orders`, `/inventory`, `/employees`, `/branches`, `/menu`, `/users/*`, `/analytics/*`, `/system/storage`). Allowed navigation modules are the 8 core SaaS Ops modules (`/`, `/payments`, `/tenants`, `/tenants/:id`, `/plans`, `/ai-imports`, `/growth`, `/support`, `/security`) plus all Mot7km Website CMS & Ops modules (`/website/settings`, `/website/templates`, `/website/blog`, `/website/features`, `/website/content`, `/website/seo-media`, `/website/leads`, `/website/legal`, `/compliance/deletions`, and Website Pricing CMS inside `/plans`).
- Note: Website CMS mutations target Custom REST APIs + ISR Webhook (`superAdminApi.triggerWebsiteRevalidate`), not direct Supabase browser calls.

### Rule 5 — Lazy Routing, Fast Refresh & Bi-Directional CSS
- **ALWAYS** register new routes in `app/routes/routes.tsx` using `lazyPage(() => import('./pages/...'))`.
- **NEVER** export non-component functions/constants from a file that exports React components (breaks Vite `react-refresh/only-export-components`).
- **ALWAYS** use RTL-safe logical Tailwind utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `inset-s-*`, `inset-e-*`, `text-start`, `text-end`). Never use `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`.

### Rule 6 — Mandatory Verification Before Finishing
- Run `npm run build` (`tsc -b && vite build`) and `npx eslint` on every modified/created file. Both must exit with code `0`.
