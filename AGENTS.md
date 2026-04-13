# AGENTS.md — TutorConnect Platform

## Project Overview

**TutorConnect Platform** (branded as **Kindleah InvePro**) is a React Native / Expo mobile + web application for an academic and business services company based in South Africa. It allows users to browse services, make bookings, contact the team, and manage their accounts.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Expo](https://expo.dev) SDK 54 (New Architecture enabled) |
| Language | TypeScript 5.9 (strict mode) |
| Navigation | Expo Router 6 (file-based routing) + React Navigation |
| Backend / Auth / DB | Supabase (`@supabase/supabase-js` v2) |
| UI Icons | `@expo/vector-icons` (Ionicons) |
| Animations | `react-native-reanimated` v4, `react-native-worklets` |
| Gestures | `react-native-gesture-handler` |
| Platforms | Android, iOS, Web (Metro bundler, static output) |

---

## Project Structure

```
tutoring-realtime-scalable-1/
├── app/
│   ├── _layout.tsx          # Root layout — wraps app in AuthProvider + Stack navigator
│   ├── (tabs)/
│   │   ├── _layout.tsx      # Tab bar layout (6 tabs)
│   │   ├── index.tsx        # Home screen
│   │   ├── services.tsx     # Services listing with category filter
│   │   ├── booking.tsx      # Multi-step booking form
│   │   ├── about.tsx        # About / company info
│   │   ├── contact.tsx      # Contact page
│   │   └── profile.tsx      # User profile & account management
│   ├── components/
│   │   ├── AuthModal.tsx        # Sign in / Sign up / Reset password modal
│   │   ├── CategoryFilter.tsx   # Horizontal category chip filter
│   │   ├── ChatWidget.tsx       # Floating AI/FAQ chat assistant (uses Supabase)
│   │   ├── FAQItem.tsx          # Expandable FAQ accordion item
│   │   ├── Footer.tsx           # App-wide footer with contact links
│   │   ├── Header.tsx           # App-wide header with auth button
│   │   ├── PricingCard.tsx      # Pricing package display card
│   │   ├── QuoteCalculator.tsx  # Interactive quote price calculator
│   │   ├── SectionTitle.tsx     # Reusable section heading component
│   │   ├── ServiceCard.tsx      # Individual service display card
│   │   ├── StatCard.tsx         # Stat/metric display card
│   │   └── TestimonialCard.tsx  # Customer testimonial card
│   └── lib/
│       ├── auth.tsx     # AuthContext + AuthProvider (React Context)
│       ├── supabase.ts  # Supabase client initialisation
│       └── theme.ts     # Design tokens, static data (SERVICES, TESTIMONIALS, etc.)
├── shims/
│   └── node-fetch.js    # Shim for @supabase/node-fetch (Metro compatibility)
├── app.json             # Expo app config
├── babel.config.js      # Babel config (babel-preset-expo + worklets plugin)
├── metro.config.js      # Metro bundler config (ESM, shims, alias resolution)
├── tsconfig.json        # TypeScript config (extends expo/tsconfig.base, @/* alias)
└── package.json
```

---

## Navigation

File-based routing via `expo-router`. The tab bar contains **6 tabs**:

| Tab | File | Icon |
|---|---|---|
| Home | `(tabs)/index.tsx` | `home` |
| Services | `(tabs)/services.tsx` | `grid` |
| Book Now | `(tabs)/booking.tsx` | `calendar` |
| About | `(tabs)/about.tsx` | `information-circle` |
| Contact | `(tabs)/contact.tsx` | `chatbubbles` |
| Profile | `(tabs)/profile.tsx` | `person-circle` |

---

## Authentication

- Handled via **Supabase Auth** (email + password).
- `AuthProvider` in `app/lib/auth.tsx` exposes an `AuthContext` with:
  - `user`, `profile`, `session`, `loading`
  - `signUp`, `signIn`, `signOut`, `resetPassword`, `updateProfile`, `refreshProfile`
- The `profiles` table in Supabase stores `id`, `full_name`, `email`, `phone`.
- `AuthModal` component handles sign-in, sign-up, and password reset flows as a modal overlay.

---

## Database (Supabase)

- **URL**: configured in `app/lib/supabase.ts`
- **Tables used**:
  - `profiles` — user profile data (linked to Supabase Auth uid)
  - `bookings` — service booking records (written from `booking.tsx`)
  - Used by `ChatWidget` for storing/retrieving chat messages

---

## Design System (`app/lib/theme.ts`)

All design tokens are centralised:

- **`COLORS`** — primary (`#1a5f7a`), accent, grays, semantic colors
- **`FONTS`** — `System` font (regular & bold)
- **`SPACING`** — xs/sm/md/lg/xl/xxl (4–48px scale)
- **`BORDER_RADIUS`** — sm/md/lg/xl/full
- **`SHADOWS`** — small/medium/large (cross-platform)
- **`IMAGES`** — CDN URLs for brand images/logo
- **`SERVICES`** — static array of 12 services (Research, Technical, Business categories)
- **`PRICING_PACKAGES`** — 3 bundled pricing packages
- **`TESTIMONIALS`** — 6 customer testimonials
- **`CONTACT_INFO`** — phone numbers, email, website, address

---

## Key Scripts

| Command | Description |
|---|---|
| `npm start` | Start Expo dev server |
| `npm run android` | Start on Android emulator |
| `npm run ios` | Start on iOS simulator |
| `npm run web` | Start web (browser) |
| `npm run lint` | Run ESLint (`expo lint`) |
| `npm run build` | Export static web build (`expo export --platform web`) |

---

## Coding Conventions

- **TypeScript strict mode** is enabled — always type props and function signatures.
- All styles use `StyleSheet.create` (React Native inline style objects).
- Design tokens from `app/lib/theme.ts` must be used for colors, spacing, shadows, and border radii — do not hardcode values.
- Icons come exclusively from `@expo/vector-icons` (`Ionicons`).
- Authentication state is consumed via the `useAuth()` hook — never access Supabase auth directly in screens.
- The `supabase` client is the single instance exported from `app/lib/supabase.ts`.
- Path alias `@/*` maps to the project root.
- No NativeWind / Tailwind — styles are written as `StyleSheet` objects only.
- Do **not** add comments to code unless explicitly asked.

---

## Business Domain

**Kindleah InvePro** offers South African academic and business services:

- **Research**: Thesis proposals, literature reviews, methodology, data analysis, full thesis writing
- **Technical**: Language editing, proofreading, academic editing
- **Business**: Company registration (CK), BBBEE, CSD, SARS, business plans, bookkeeping

Pricing is denominated in **ZAR (South African Rand)**.
