# AGENTS.md — Machine-Readable Rules for AI Coding Agents

> **Audience:** AI Coding Agents only. Follow every rule below as a hard invariant. Do not deviate, invent parallel patterns, or bypass Redux.

---

## 1. Repository Map (Where Everything Lives)

- **Entry & Providers:** `app/main.tsx` (`Provider` → `ThemeProvider` → `LanguageProvider` → `ToastProvider` → `AuthProvider` → `App` + `GlobalLoadingOverlay`)
- **Router:** `app/routes/routes.tsx` (lazy-loaded via `lazyPage` in `src/components/common/lazyPage.tsx`)
- **Pages:** `app/routes/pages/{HomePage,LoginPage,PaymentsPage,BusinessesPage,SubscriptionsPage,AiImportsPage,GrowthPage,SupportPage,SecurityPage,NotFoundPage}.tsx`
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
- **Design Tokens & Docs:** `app/index.css`, `design.md`, `docs/SUPER_ADMIN_PRD_AND_ARCHITECTURE.md`

---

## 2. Hard Invariant Rules (MUST FOLLOW)

### Rule 1 — Always Link State, API Calls & Mutations to Redux
- **NEVER** call `superAdminApi.*` directly inside React page/UI components for data fetching or mutations (the only allowed direct calls outside slices are `AuthContext.tsx` login/logout and `impersonateReadOnly` token generation).
- **ALWAYS** add new endpoints as `createAsyncThunk` in `src/store/slices/superAdminSlice.ts`, store results in `superAdmin` slice state, and consume via `useAppDispatch()` + `useAppSelector()` from `src/store/hooks.ts`.
- Whenever a thunk runs, update `setDemoMode(superAdminApi.isDemoMode())` and refresh `fetchSidebarBadges()` if badge counts (`pendingPayments`, `expiringTrials`, `failedAi`, `openTickets`) can change.

### Rule 2 — Always Use the Unified Loading System (`Loader` & `GlobalLoadingOverlay`)
- **NEVER** create custom CSS/SVG spinners or ad-hoc `isLoading` full-screen overlays.
- **ALWAYS** use `src/components/common/Loader.tsx` and choose the appropriate `mode`:
  - `mode="spinner"` for inline/button/card spinners.
  - `mode="fullscreen"` or `mode="overlay"` for full-viewport blocking states.
- **ALWAYS** trigger global loading from Redux thunks using `dispatch(startLoading({ mode: 'fullscreen' | 'spinner', text?: string }))` in `try { ... } finally { dispatch(stopLoading()); }` so `<GlobalLoadingOverlay />` handles the UI automatically.

### Rule 3 — Always Reuse Mot7km UI Components & Design Tokens
- **ALWAYS** import `PageHeader` from `src/components/common/header` for page headers.
- **ALWAYS** import `TelemetryKpiCard` directly from `src/components/common/kpi/TelemetryKpiCard` (do **NOT** import from `src/components/common/kpi` barrel — that pulls in `recharts` ~340 kB).
- **NEVER** use raw HTML `<select>` elements; **ALWAYS** use `src/components/ui/Select.tsx`.
- **ALWAYS** use `SegmentedControl`, `Tabs`, `DropdownMenu`, and `Toast` (`useToast()`) instead of ad-hoc button strips or browser `alert()`.
- **ALWAYS** use Mot7km CSS variables (`var(--primary)`, `var(--secondary)`, `var(--accent)`, `var(--card)`, `var(--surface)`, `var(--background)`, `var(--color-border)`, `var(--card-shadow)`, `.bg-brand-gradient`, `.text-gradient`) and `/assets/logo/Mot7km_Logo.png` for branding. Never hardcode `#ffffff` / `#000000` backgrounds.

### Rule 4 — No 2FA & Strict Scope (No ERP Bloat)
- **DO NOT** add 2FA / TOTP inputs, fields, or gates to `LoginPage`, `AuthContext`, or `SecurityPage`.
- **DO NOT** re-introduce non-PRD routes (`/orders`, `/inventory`, `/employees`, `/branches`, `/menu`, `/users/*`, `/analytics/*`, `/system/storage`). Only the 8 PRD modules (`/`, `/payments`, `/tenants`, `/tenants/:id`, `/plans`, `/ai-imports`, `/growth`, `/support`, `/security`) belong in navigation.

### Rule 5 — Lazy Routing, Fast Refresh & Bi-Directional CSS
- **ALWAYS** register new routes in `app/routes/routes.tsx` using `lazyPage(() => import('./pages/...'))`.
- **NEVER** export non-component functions/constants from a file that exports React components (breaks Vite `react-refresh/only-export-components`).
- **ALWAYS** use RTL-safe logical Tailwind utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `inset-s-*`, `inset-e-*`, `text-start`, `text-end`). Never use `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`.

### Rule 6 — Mandatory Verification Before Finishing
- Run `npm run build` (`tsc -b && vite build`) and `npx eslint` on every modified/created file. Both must exit with code `0`.
