# 8. Mobile app strategy

Goal: publish an Android app on Google Play (and later iOS) that agency staff use for daily work.

## 8.1 Options compared

| Criteria                       | PWA (installable web app) | Capacitor (wrap the web app)   | Expo / React Native (new native UI)     |
| ------------------------------ | ------------------------- | ------------------------------ | --------------------------------------- |
| Reuse of current code          | 100%                      | ~95% (same React app)          | Logic only (~30%); UI rewritten         |
| Time to Play Store             | Days (via TWA)            | 1–2 weeks                      | 2–4 months                              |
| Native feel                    | Web                       | Web, with native plugins       | Native                                  |
| Push notifications             | Web push (Android yes)    | Native (FCM / APNs)            | Native (Expo Notifications)             |
| Camera / passport scan / files | Basic                     | Native plugins                 | Native                                  |
| Offline                        | Service worker            | Service worker + SQLite plugin | SQLite / WatermelonDB                   |
| One codebase for web + mobile  | Yes                       | Yes                            | Separate app (shared packages possible) |
| Team skills needed             | Web                       | Web + a little native config   | React Native                            |

## 8.2 Recommendation

**Phase 1 (now): PWA + Capacitor.** The app is already responsive React. Wrap it with
Capacitor for Android, ship to Play Store, and add native plugins only where they matter
(push notifications, camera for passport scans, file sharing for invoices). This gets a store
listing in weeks with one codebase.

**Phase 2 (only if needed): Expo for a focused companion app.** If field staff need a fast,
offline-first native experience (for example a "today's departures, dues and visa deadlines"
app), build a small Expo app that talks to the same Supabase backend and RPCs. Do not rewrite
the whole ERP in React Native: accounting screens are desktop-first and work fine in a web view.

Why this works with the current architecture: the backend is Supabase plus PL/pgSQL RPCs, so any
client (web, Capacitor, Expo) calls the same `supabase.rpc(...)` functions with the user's JWT
and gets the same RLS protection. No separate mobile API is needed.

## 8.3 Capacitor implementation plan

1. **Make the web app shell-friendly**
   - Add a web manifest and icons, `theme-color`, and a service worker (e.g. `vite-plugin-pwa`)
     for asset caching and an offline fallback page.
   - Use safe-area CSS (`env(safe-area-inset-*)`) in the app shell header and sidebar sheet.
   - Ensure every dialog fits 360×640 and tables have mobile card layouts for key lists
     (tickets, bookings, invoices).
2. **Static client build for the app**
   - Capacitor needs static files. Add a client-only build target (SPA mode) that outputs
     `dist/` with `index.html`; all authenticated routes are already `ssr: false`.
   - Server functions (`/gds` search) must call the hosted backend by absolute URL from inside
     the app. Set an `API_BASE_URL` for the mobile build, or move Amadeus search to a Supabase
     Edge Function so the app calls Supabase only.
3. **Add Capacitor**
   ```bash
   bun add @capacitor/core @capacitor/app @capacitor/preferences
   bun add -d @capacitor/cli
   npx cap init "Travello Manager" com.travello.manager --web-dir=dist
   npx cap add android
   ```
4. **Auth on device**
   - Store the Supabase session with `@capacitor/preferences` (or secure storage) instead of
     `localStorage`, by passing a custom `auth.storage` to `createClient`.
   - Google sign-in: use deep links (`com.travello.manager://auth-callback`) with Supabase
     OAuth, because the Lovable OAuth broker is web-only. Register the redirect URL in Supabase.
5. **Native features**
   - Push: `@capacitor/push-notifications` + FCM; store device tokens in a `device_tokens`
     table (per user, per org); send from a Supabase Edge Function on events such as visa
     deadline, hold expiry, payment received.
   - Camera: `@capacitor/camera` for passport and visa document photos, uploaded to a private
     Supabase Storage bucket per org.
   - Share / open PDF: `@capacitor/share`, `@capacitor/filesystem` for invoices.
6. **Release**
   - Android Studio → signed AAB → Play Console internal testing → closed testing → production.
   - Play requirements: privacy policy URL, data safety form (account data, financial data),
     target API level per current Play policy, app signing by Google Play.
   - Automate builds with GitHub Actions (or Codemagic / Ionic Appflow).

## 8.4 If you later choose Expo

- Create a monorepo (`apps/web`, `apps/mobile`, `packages/core`). Move types
  (`src/integrations/supabase/types.ts`), status/permission maps and query functions from
  `src/lib` into `packages/core` so both apps share them.
- Use `@supabase/supabase-js` with `AsyncStorage`/SecureStore for sessions.
- Navigation with Expo Router; lists with FlashList; forms with React Hook Form + Zod (same
  schemas as web).
- EAS Build and EAS Submit for Play Store and App Store.
