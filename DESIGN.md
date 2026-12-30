# Design System: **Mot7km Super Admin & Web (`mot7km.store` / `super-admin.mot7km.store`) — v3.0 (Canonical Single Source of Truth)**

> **Product:** **متحكم (`Mot7km`)** — *Smart Business Control* (Mobile-First Digital QR Menu, Restaurant Growth SaaS & Super Admin Control Plane in Egypt)
> **Scope:** Unified Design, Component, Responsive, Motion, and Engineering System for **`super-admin-dashboard`** (`super-admin.mot7km.store`), aligned 1:1 with **`mot7km.store`**.
> **Stack (Super Admin Dashboard):** `React 19` · `Vite 8` · `Tailwind CSS v4` · `Redux Toolkit` · `React Router v7` · `lucide-react`
> **Direction & Locale:** **Bilingual First-Class — Arabic (`ar-EG`, `dir="rtl"`) + English (`en`, `dir="ltr"`)** with strict BiDi isolation and tabular numerals.
> **Color Mode (Locked):** **Dark Obsidian Luxury ONLY (`#050914`) — NO Light/Dark theme toggle.**
> **Brand Lockup (Untouched):** Official emblem [`/assets/logo/Mot7km_Logo.png`](public/assets/logo/Mot7km_Logo.png) (paired with `/assets/logo/mot7km_logo (2).png` on `mot7km.store`) and **`Mot7km`** wordmark — never recolored, altered, or replaced with base64-wrapped SVGs (`logo-dark.svg`).
> **Companion Specs:** [`AGENTS.md`](AGENTS.md) · [`docs/SUPER_ADMIN_PRD_AND_ARCHITECTURE.md`](docs/SUPER_ADMIN_PRD_AND_ARCHITECTURE.md) · [`.agents/skills/responsive-and-adaptive-pro-max/SKILL.md`](.agents/skills/responsive-and-adaptive-pro-max/SKILL.md)

---

## 1. Visual Philosophy & 85 / 10 / 5 Restraint | النهج والجو البصري

**Mot7km** projects **quiet architectural authority paired with modern hospitality clarity** — disciplined like **Linear**, **Stripe**, and **Vercel**, built for ambitious restaurant, cafe, and bakery operators and the internal Mot7km SaaS operations team.

- **85 / 10 / 5 Color Restraint:**
  - **85% Quiet Obsidian & Crisp Ink:** Deep tonal obsidian canvases (`#050914` → `#070D1D` → `#0A1124` → `#0F1830`), crisp `1px–1.5px` luminous perimeter bezels, specular top catchlights, and high-contrast arctic white/silver typography (`≥ 35%` breathing space).
  - **10% Mot7km Brand Authority:** Ocean-to-Sky directional identity (`#106BA3 → #188AC2`), `.btn-primary` CTAs, active Sky sidebar rails/borders, and subtle top-edge studio lighting (`#38BDF8`).
  - **5% Strict Semantic Accents:** Growth Teal (`#14B8A6`), WhatsApp Green (`#16A34A` — WhatsApp contexts only), Brushed Champagne Gold (`#F3D98B` / `#D4AF37` — **`Pro Brand`** & **`Founding 30`** only), and Muted Rose (`#F43F5E` — Rejection/Overdue/Errors only).
- **Editorial & Operational Rhythm:**
  - Step subtle surface layers (`#040813` topbar/recessed wells → `#050914` canvas → `#0A1124` tonal cards → `#0F1830` interactive surfaces & drawers) separated by subtle `1px` specular bezels and `ScrollHorizonDivider` beams.
  - **Zero Rainbow Headings / Icon Rainbows:** Default headings use Pure Arctic White (`#F8FAFC`) or `.heading-metallic` with at most **one** `#38BDF8` or Champagne Gold focal phrase. Never decorate dashboard cards with random purple/magenta neon badges.
- **Bilingual Coded Micro-UI First:**
  - All KPI cards, CMS live previews (`FoundingPill`, Blog Preview Drawer, Legal Diff Viewer), and status matrices are **native bilingual React/CSS UI** rendering razor-sharp in both `AR` (`RTL`) and `EN` (`LTR`).

---

## 2. Canonical Color Palette & CSS Tokens | نظام الألوان والـ Tokens

Pure digital black (`#000000`) and generic "AI purple/magenta" neon glows (`#8B5CF6`, `violet-*`, `purple-*`) are **strictly banned**. All values below are the canonical contract for [`app/index.css`](app/index.css).

### 2.1 Surfaces & Depth Hierarchy (Dark Obsidian Family)

| CSS Variable | Tailwind v4 Token | Hex / Value | Functional Role |
| :--- | :--- | :---: | :--- |
| `--bg-void` | `--color-void` | `#040813` | Sticky topbar backdrop (`82%` + blur), sidebar recessed rail, footer anchor |
| `--bg-obsidian` | `--color-obsidian` | `#050914` | Primary page canvas (`--background`) across every route |
| `--bg-band` | `--color-band` | `#070D1D` | Sidebar panel, subtle alternating surface bands |
| `--bg-navy` | `--color-navy` | `#0A1124` | Tonal solid cards (`--card`, `--surface`: KPIs, Tables, Forms, Queues) |
| `--bg-surface` | `--color-surface` | `#0F1830` | Interactive panels, active hover surface (`--elevated`), modal/drawer body |
| `--bg-surface-elevated` | `--color-surface-elevated` | `#14203E` | Highlighted elevated interior panels & popovers (`--popover`) |
| `--glass-fill` | — | `rgba(255, 255, 255, 0.04)` | Nested pills, secondary ghost fills, subtle table rows |
| `--glass-fill-hover` | — | `rgba(255, 255, 255, 0.08)` | Hover state for whisper glass pills & controls |
| `--border-subtle` | `--color-border-subtle` | `rgba(255, 255, 255, 0.08)` | Default `1px` structural border (`--border`, `--color-border`) |
| `--border-strong` | `--color-border-strong` | `rgba(255, 255, 255, 0.16)` | Hovered cards, inputs, secondary buttons (`--border-strong`) |
| `--specular-top` | — | `rgba(255, 255, 255, 0.12)` | Top-edge `inset 0 1px 0` specular glass thickness |
| `--grid-hairline` | — | `rgba(148, 163, 184, 0.055)` | Pure CSS `80px × 80px` radially-masked blueprint grid |

### 2.2 Brand Signature & Semantic Accents

| CSS Variable | Tailwind v4 Token | Hex / Value | Functional Role & Restraint Rule |
| :--- | :--- | :---: | :--- |
| `--brand-ocean` | `--color-ocean` | `#106BA3` | Official logo base, deep directional brand tint, primary gradient start |
| `--brand-sky` | `--color-sky-brand` | `#188AC2` | Official logo highlight, `.btn-primary` gradient end, ambient top light |
| `--mot7km-glow` | `--color-sky-glow` | `#38BDF8` | Focal keyword (max `1` phrase), focus rings (`--ring`), active borders, primary charts |
| `--sky-soft` | `--color-sky-soft` | `#7DD3FC` | Eyebrow icons, inline links, active secondary text |
| `--growth-teal` | `--color-teal-growth` | `#14B8A6` | Positive proof, AI extraction ready, approved metrics, checkmarks |
| `--teal-soft` | `--color-teal-soft` | `#5EEAD4` | Soft positive text & copy-success checkmark (`Copy → Check`) |
| `--whatsapp-green` | `--color-wa-green` | `#16A34A` | WhatsApp CTAs (`01289099780`) & `0% Commission` proof only |
| `--whatsapp-green-deep` | — | `#15803D` | End stop of `.btn-whatsapp-solid` gradient |
| `--color-whatsapp` | `--color-wa-soft` | `#4ADE80` | Soft WhatsApp status dots & text highlights |
| `--founding-gold-deep` | `--color-gold-deep` | `#D4AF37` | **Restricted:** `Pro Brand ★` & `Founding 30` bezel/glow base only |
| `--founding-gold` | `--color-gold-vip` | `#F3D98B` | **Restricted:** `Pro Brand ★`, `Founding 30` (`665 EGP`), cohort badges |
| `--rose-pain` | `--color-rose-pain` | `#F43F5E` | Rejections, overdue SLA alerts (`> 30m`), destructive actions & validation errors |
| `--rose-soft` | `--color-rose-soft` | `#FDA4AF` | Soft error / negative label text |
| `--color-success` | `--color-success` | `#34D399` | System success feedback & live API indicator |
| `--color-warning` | `--color-warning` | `#FBBF24` | Pending queue counts, expiring trials (`48h`), beta/caution tags |
| `--color-danger` | `--color-danger` | `#F43F5E` | Destructive actions & hard compliance/lint errors |

### 2.3 Text Hierarchy (WCAG 2.1 AA+ — `≥ 7:1` Primary / `≥ 4.5:1` Secondary)

| CSS Variable | Hex | Functional Role |
| :--- | :---: | :--- |
| `--text-primary` | `#F8FAFC` | Page titles, KPI values, card titles, active nav labels |
| `--text-secondary` | `#CBD5E1` | Body paragraphs, table cells, subtitles |
| `--text-muted` | `#94A3B8` | Captions, timestamps, inactive tabs, category headers |
| `--text-subtle` | `#64748B` | Crossed-out legacy values, disabled states, legal footnotes |
| `--text-on-primary` | `#FFFFFF` | Text on `.btn-primary` and `.btn-whatsapp-solid` |

---

## 3. Bilingual Typography, Headings & RTL/BiDi Rules | الخطوط والعربي/الإنجليزي

Mot7km uses a **4-font precision system** loaded via Google Fonts (`display=swap`) in [`index.html`](index.html) and mapped dynamically via `html[lang="ar"]` / `html[lang="en"]` in [`app/index.css`](app/index.css).

### 3.1 Locked Font Stack

| Role | Arabic (`lang="ar"`, `dir="rtl"`) | English (`lang="en"`, `dir="ltr"`) | Weights | Usage |
| :--- | :--- | :--- | :---: | :--- |
| **Display & Headlines** | **`Alexandria`** *(`arabic`, `latin`)* | **`Plus Jakarta Sans`** *(`latin`)* | `600, 700, 800` | `H1`, `H2`, `H3`, page titles, primary CTAs |
| **Body & UI Copy** | **`IBM Plex Sans Arabic`** *(`arabic`, `latin`)* | **`Plus Jakarta Sans`** *(`latin`)* | `400, 500, 600, 700` | Subtitles, tables, forms, FAQ, blog, legal |
| **Pricing & Display Numbers** | **`Plus Jakarta Sans`** (`tabular-nums`) | **`Plus Jakarta Sans`** (`tabular-nums`) | `500, 700, 800` | MRR/ARR, prices (`590`, `950`, `665`), KPIs (`0%`, `+15%`) |
| **Technical Monospace** | **`JetBrains Mono`** (`tabular-nums`) | **`JetBrains Mono`** (`tabular-nums`) | `500, 600, 700` | Slugs, `?ref=` codes, URLs, InstaPay/WhatsApp numbers, request codes, JSON/XML |

> **Strictly Banned Fonts:** `Inter`, `Roboto`, `Cairo` (deprecated from v2), generic system Arabic fallbacks, and UI serifs (`Times New Roman`, `Georgia`, `Amiri`).

### 3.2 Fluid Responsive Type Scale (`rem`-based for 2K/4K Optical Scaling)

| Level | Size (`clamp`) | Weight | Line Height | Tracking (`AR` / `EN`) |
| :--- | :---: | :---: | :---: | :---: |
| **Hero / Auth `H1`** | `clamp(1.85rem, 3.2vw, 2.75rem)` | `800` | `1.18` (AR) / `1.10` (EN) | `0` / `-0.03em` |
| **Page Title `H1`** | `clamp(1.35rem, 2.1vw, 1.85rem)` | `800` | `1.24` (AR) / `1.16` (EN) | `0` / `-0.025em` |
| **Section / Card `H2`–`H3`** | `clamp(0.95rem, 1.25vw, 1.15rem)` | `700` | `1.34` (AR) / `1.25` (EN) | `0` / `-0.015em` |
| **Body & Table Copy** | `0.8125rem–0.9375rem` | `400–500` | `1.6` | `0` (`max-w-[65ch]` for prose) |
| **Eyebrow / Category Label** | `0.6875rem–0.75rem` | `700` | `1.2` | `0` (AR) / `0.10em` uppercase (EN) |
| **KPI / Pricing Figure** | `clamp(1.5rem, 2.4vw, 2.25rem)` | `800` | `1.05` | `-0.025em` (`tabular-nums`) |

### 3.3 Canonical Typography Utility Classes (`app/index.css`)
- **`.heading-metallic`:** Crisp arctic vertical gradient (`#FFFFFF → #CFDCEB`) for page & modal headings.
- **`.heading-metallic-muted`:** Muted slate tone (`#94A3B8`) for secondary contrasting phrase.
- **`.text-accent-sky`:** Luminous Ice Sky (`#38BDF8`) — safe inside `.heading-metallic` via `-webkit-text-fill-color`.
- **`.text-gradient`:** Sky gradient (`#7DD3FC → #38BDF8 → #188AC2`) — use sparingly (max `1` short focal phrase).
- **`.text-gradient-gold`:** Champagne Gold gradient (`#F8E7B2 → #F3D98B → #D4AF37`) — strictly `Pro Brand` & `Founding 30`.
- **`.num-display` / `.num-mono`:** Tabular numeral enforcement (`font-variant-numeric: tabular-nums`).
- **`.eyebrow-latin`:** Uppercase tracked Latin eyebrows; automatically resets to `letter-spacing: 0` & `text-transform: none` under `html[lang="ar"]`.

### 3.4 Mandatory RTL & BiDi Engineering Rules
1. **Zero Letter-Spacing on Arabic:** Never apply `tracking-tight` or `tracking-wide` to Arabic glyphs (`letter-spacing: 0` / `tracking-normal`).
2. **Isolate Inline Latin Spans via [`LtrNumber`](src/components/ui/LtrNumber.tsx):** Always wrap Latin handles, prices, URLs, slugs, IP addresses, and phone/InstaPay numbers in `<LtrNumber variant="mono" | "display">` (applies `dir="ltr"` + `[unicode-bidi:isolate]`).
3. **Never Wrap Arabic Time Suffixes in `dir="ltr"`:** Keep Cairo schedules (`4:00 م – 8:00 م`, `11:00 م – 3:00 ص`) in natural `RTL` flow.
4. **Arabic Descender Safety on Masked Reveals:** Whenever clipping Arabic headlines (`overflow-hidden`), add `pb-[0.12em] -mb-[0.12em]` so descenders (`ي، ر، ج، ح، ن`) never get clipped.
5. **Logical Tailwind Utilities Only:** Always use `ms-`, `me-`, `ps-`, `pe-`, `inset-s-`, `inset-e-`, `border-s`, `border-e`, `text-start`, `text-end` — never physical `ml-/mr-/pl-/pr-/left-/right-`.

---

## 4. Obsidian Glass Materiality, Surfaces & Backdrop | الأسطح والزجاج والخلفية

### 4.1 Crisp Full-Perimeter Obsidian Glass System
- **`.glass-bezel`:** `1px` specular gradient frame (`rgba(255,255,255,0.19 → 0.10)`) + deep obsidian shadow.
- **`.glass-bezel-sky`:** `1.5px` Mot7km Sky frame (`rgba(56,189,248,0.62 → 0.32)`) + subtle sky ambient glow.
- **`.glass-bezel-gold`:** `1.5px` Champagne Gold frame (`rgba(243,217,139,0.78 → 0.42)`) — **`Pro Brand ★` & `Founding 30` only**.
- **`.glass-obsidian`:** Frosted interior body (`rgba(13,19,34,0.90) → rgba(7,11,22,0.96)`, `backdrop-filter: blur(20px)`, `inset 0 1px 0 rgba(255,255,255,0.14)`).
- **`.glass-obsidian-recessed`:** Deeper inset panel (`#060B18`) for inner widgets, code/JSON/XML viewers, and comparison rows.
- **`.surface-card` / `.surface-card-interactive` / `.surface-card-elevated` / `.surface-card-gold`:** Single-element surface cards when nested bezel wrappers aren't needed.
- **`.comparison-card-positive` / `.comparison-card-negative`:** Subtle Teal (`8%`) vs Rose (`8%`) wash cards for Diff Viewer & Before/After proofs.
- **`.eyebrow-pill`:** Whisper-glass pill badge with `1px` subtle rim and `inset` top highlight.

### 4.2 Corner Radius System & Bezel Nesting Rule
- `--radius-sm: 8px` · `--radius-md: 12px` · `--radius-lg: 16px` · `--radius-xl: 20px` · `--radius-2xl: 24px` · `--radius-pill: 9999px`.
- **Bezel Nesting Rule:** Subtract the bezel padding (`1px–1.5px`) from the inner `.glass-obsidian` corner radius (e.g. outer `rounded-[20px]` → inner `rounded-[18.5px]`).

### 4.3 Pure CSS Backdrop & Performance Budget
- Global backdrop is mounted once via [`Mot7kmBackground`](src/components/ui/Mot7kmBackground.tsx): pure CSS radially-masked `80px` blueprint grid (`.bg-blueprint-radial`) + zero-network `2.5%` inline SVG film grain (`.bg-film-grain`) + restrained top directional Ocean/Sky studio light. Never stack giant `blur-3xl` purple/multi-color orbs across pages.

---

## 5. Buttons, Controls & Interactive States | الأزرار وحالات التفاعل

### 5.1 Unified Button Hierarchy (`app/index.css`)
- **Primary Brand CTA (`.btn-primary`):** Mot7km **Ocean → Sky** gradient (`#0D5A8A → #188AC2`), `#FFFFFF` ink, `1px solid rgba(56,189,248,0.42)`, `inset 0 1px 0 rgba(255,255,255,0.28)`, diagonal hover sheen sweep (`::after` `112deg`, `620ms`). Used for primary saves, `Publish & Revalidate`, login submit, and confirmations.
- **Secondary Ghost (`.btn-secondary`):** `rgba(255,255,255,0.08)` fill, `1px solid rgba(255,255,255,0.15)` border, `#F8FAFC` ink, hover `0.14` fill / `0.24` border.
- **WhatsApp Direct (`.btn-whatsapp-solid`):** `#16A34A → #15803D`, crisp white ink — reserved **exclusively** for direct WhatsApp outreach (`wa.me`) in InstaPay Queue & Leads CRM.
- **VIP Founding 30 CTA (`.btn-vip-gold`):** `#E5C158 → #F3D98B` with `#050914` obsidian ink (`> 11:1` contrast) — strictly inside **`Pro Brand`** & **`Founding 30`**.
- **Destructive Action (`.btn-danger`):** `rgba(244,63,94,0.12)` fill, `1px solid rgba(244,63,94,0.38)` border, `#FDA4AF` ink (hover solid `#F43F5E` / `#FFFFFF`) — rejections, suspensions, deletions.

### 5.2 Inputs, Sliders & Interactive State Matrix
- **Form Inputs / Textareas / `Select`:** `#0B1226` fill, `1px solid rgba(255,255,255,0.14)` stroke, label always cleanly above input, inline validation in `--rose-soft` (`#FDA4AF`), focus ring `ring-2 ring-[#38BDF8]/40 border-[#38BDF8]`.
- **No Raw `<select>`:** Always use `src/components/ui/Select.tsx` styled with Obsidian Glass surfaces.
- **Focus Visible:** `outline-none ring-2 ring-[#38BDF8] ring-offset-2 ring-offset-[#050914]`.
- **Hover Guard:** Elevation lifts (`.hover-elevate`) and cursor spotlights run strictly inside `@media (hover: hover) and (pointer: fine)` to protect touch/tablet ergonomics.
- **Active Press:** `active:scale-[0.98]`.
- **Disabled:** `opacity-45 cursor-not-allowed pointer-events-none`.
- **Loading & Skeletons:** Global/action blocking uses unified `Loader` (`mode="spinner" | "fullscreen" | "overlay"`) in Obsidian `#040813`/80 + Ocean→Sky conic ring; inline content placeholders use shimmer `rgba(248, 250, 252, 0.06)` matching final card geometry.

---

## 6. Canonical Reusable Primitives | المكونات الأساسية الموحّدة

| Component | Path | Key Props / API | Purpose |
| :--- | :--- | :--- | :--- |
| **`Mot7kmBackground`** | `src/components/ui/Mot7kmBackground.tsx` | Mounted once in App shell / Login | Fixed Obsidian blueprint grid + film grain + top studio lighting |
| **`SpotlightCard`** | `src/components/ui/SpotlightCard.tsx` | `variant: "default" \| "sky" \| "gold"`, `radiusClass`, `innerRadiusClass` | Zero-re-render 60fps cursor-tracking specular glass bezel (`--mx`/`--my`, touch-safe) |
| **`ScrollHorizonDivider`** | `src/components/ui/ScrollHorizonDivider.tsx` | `variant: "sky" \| "gold"` | Luminous center-fading horizon separator between header/sections |
| **`LtrNumber`** | `src/components/ui/LtrNumber.tsx` | `variant: "mono" \| "display"`, `className` | Isolates Latin numbers, URLs, slugs, EGP figures, and phones in `dir="ltr"` + `[unicode-bidi:isolate]` |
| **`ResponsiveContainer`** | `src/components/responsive/ResponsiveContainer.tsx` | `size: "narrow" \| "default" \| "wide" \| "stage" \| "full"` | Unified optical width rail (`--container-max`, `60rem` for `narrow` prose) |
| **`PageHeader`** | `src/components/common/header/PageHeader.tsx` | `title`, `subtitle`, `icon`, `iconVariant`, `badges`, `children` | Standardized Obsidian page header with metallic title & action slot |
| **`TelemetryKpiCard`** | `src/components/common/kpi/TelemetryKpiCard.tsx` | Direct import (never barrel!) | Obsidian telemetry KPI card with tabular figures & restrained semantic accents |
| **`Select` / `Tabs` / `SegmentedControl` / `DropdownMenu`** | `src/components/ui/*.tsx` | Unified Obsidian Glass controls | Accessible custom controls (`44×44px` minimum tap target) |
| **`Loader` & `GlobalLoadingOverlay`** | `src/components/common/Loader.tsx` | `mode: "spinner" \| "fullscreen" \| "overlay"` | Unified Redux-driven loading system |

---

## 7. Responsive & Adaptive Pro Max Architecture (`320px → 3840px`)

Governed by [`.agents/skills/responsive-and-adaptive-pro-max/SKILL.md`](.agents/skills/responsive-and-adaptive-pro-max/SKILL.md).

### 7.1 The 3×5 Viewport Layer

| Device Class | Width Range | Sub-tiers (`sm → xxl`) | Anchor Device |
| :--- | :--- | :--- | :--- |
| **`mobile`** | `320px – 767px` | `sm` (320–374) · `md` (375–413) · `lg` (414–479) · `xl` (480–639) · `xxl` (640–767) | iPhone 7 (`375×667`) |
| **`tablet`** | `768px – 1023px` | `sm` (768–819) · `md` (820–899) · `lg` (900–959) · `xl` (960–999) · `xxl` (1000–1023) | iPad (`768×1024`) |
| **`desktop`** | `1024px – 3840px+` | `sm` (1024–1279) · `md` (1280–1439) · `lg` (1440–1919) · `xl` (1920–2559) · `xxl` (2560–3840+) | `1440px` → `2K` → `4K` |

**Custom Tailwind v4 `@theme` Breakpoints (`app/index.css`):**
`mob-md: 375px` · `mob-lg: 414px` · `mob-xl: 480px` · `tab-md: 820px` · `tab-lg: 900px` · `fhd: 1920px` · `qhd: 2560px` · `4k: 3440px`. Always keep **`@source "../";`** at top of `app/index.css`.

### 7.2 2K / Ultrawide / 4K Optical Root Scaling (`app/index.css`)

| Min Viewport | Root `html font-size` | `--container-max` | Approximate Screen Coverage |
| :--- | :---: | :---: | :---: |
| `< 1440px` | `16px` | `78rem` (`1248px`) | Laptop `1280px` |
| `≥ 1440px` | `16px` | `85rem` (`1360px`) | Desktop `1440px` |
| `≥ 1920px` | `17px` | `96rem` (`1632px`) | Full HD (`~85%`) |
| `≥ 2560px` | `19px` | `108rem` (`2052px`) | 2K / QHD (`~80%`) |
| `≥ 3440px` | `21px` | `118rem` (`2478px`) | Ultrawide / 4K (`~65–72%`) |

### 7.3 Mandatory Viewport Safety Rules
- Use **`min-h-[100dvh]`** (never `h-screen` or `100vh`) to prevent iOS Safari toolbar jumps.
- Use **`overflow-x-clip`** (never `overflow-x-hidden` on ancestors of `position: sticky`) and **`w-full`** (never `100vw`).
- Minimum **`44×44px`** tap targets on every mobile/tablet control, sidebar button, tab, and modal action.
- Apply `.safe-padding`, `.pt-safe`, and `.pb-safe` (`env(safe-area-inset-*)`) on mobile drawers and edge bars.
- Never branch JSX directly on `window.innerWidth` during render — use `useViewport()` (`useSyncExternalStore` + `matchMedia`).

---

## 8. Motion & Micro-Interaction Standards | الحركة والتفاعل

- **Canonical Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (exponential deceleration) — no bouncy cartoon springs.
- **GPU-Only Properties:** Animate exclusively `transform` and `opacity` (never `top`, `left`, `width`, `height`).
- **Accessibility:** `@media (prefers-reduced-motion: reduce)` globally disables transitions, animations, and smooth scrolling in `app/index.css`.

---

## 9. Super Admin Shell & Page Blueprints | الهيكل الموحد للوحة التحكم

- **Shell (`src/components/layout/AppLayout.tsx`):**
  - Fixed Obsidian backdrop (`Mot7kmBackground`), collapsible **4-category Sidebar** (`SaaS Core Ops`, `Growth & Support`, `Website CMS`, `Compliance & Security`) in `#070D1D` with `1px` `--border-subtle` edge, Ocean→Sky active link glow + `inset-s-0` beam, aggregate alert pill when category collapsed, sticky `#040813`/82 topbar with `Live API / Demo Mode` pill, `EN / عربي` toggle, user dropdown — **NO Light/Dark button**.
- **Auth (`LoginPage.tsx`):** Centered `SpotlightCard variant="sky"`, untouched Mot7km logo lockup, `.heading-metallic` headline, Obsidian inputs, `.btn-primary` submit, **NO 2FA**, **NO Light/Dark toggle**.
- **Founding 30 & Pro Brand (`SubscriptionsPage.tsx`, `PaymentsPage.tsx`):** Champagne Gold (`.glass-bezel-gold`, `.text-gradient-gold`, `.btn-vip-gold`) is reserved **strictly** for `Pro Brand` tier and `Founding 30` cohort status/spots.
- **Bilingual CMS Editors (`WebsiteSettingsPage`, `BlogCmsPage`, `LegalCmsPage`, `DemoTemplatesPage`, `FeaturesRoadmapPage`, `FaqAboutPage`, `SeoMediaPage`):** Side-by-side `AR (RTL) | EN (LTR)` inputs inside `.glass-obsidian` panels, live Automated Brand & Compliance Linter card, Live Preview Drawer, and `.btn-primary` **`Publish & Revalidate`** CTA.

---

## 10. Strict Anti-Patterns, Guardrails & Verification Gate | الممنوعات وقائمة الفحص

### Hard Brand & Technical Guardrails
- ❌ **NO altering the Mot7km logo or name** — keep `/assets/logo/Mot7km_Logo.png` + `Mot7km` intact.
- ❌ **NO Light/Dark Mode Toggle** — Dark Obsidian Luxury (`#050914`) only.
- ❌ **NO Pure Black (`#000000`)**, **NO AI Purple/Magenta Neon Glows (`purple-*`, `violet-*`, `#8B5CF6`)**, and **NO multi-color icon rainbows**.
- ❌ **NO `Inter` / `Roboto` / `Cairo` / UI Serif fonts**, and **NO raw emojis** in UI chrome (use `lucide-react` SVGs exclusively).
- ❌ **NO 2FA / TOTP** inputs or gates (`AGENTS.md` Rule 4).
- ❌ **NO Competitor Names**, **NO Review-Gating Copy**, and **NO legacy `support@mot7km.com`** (always `support@mot7km.store`).
- ❌ **NO `letter-spacing` on Arabic**, **NO wrapping Arabic time suffixes (`4:00 م`) in `dir="ltr"`**, **NO `h-screen` / `100vw`**, and **NO `overflow-x-hidden` on sticky ancestors**.

### Mandatory 3-Command Verification Gate (Before Shipping Any UI Change)
```powershell
python .agents/skills/responsive-and-adaptive-pro-max/scripts/audit_responsive.py app --strict
npx eslint .
npm run build
```
*(Target: `0 error(s), 0 warning(s)` on responsive audit across `app` & `src/components/{layout,common,ui,responsive}`, exit code `0` on ESLint, and clean `tsc -b && vite build`.)*
