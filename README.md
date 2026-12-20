# College Notice App

Web-first, role-based notice board for colleges. Built per the uploaded PRD / TRD / App Flow / UI Brief / Backend Schema / Implementation Plan.

**Stack:** React 18 + Vite + TypeScript + Tailwind + shadcn-style UI + Tiptap + TanStack Query + Zustand + React Router + React Hook Form + Zod + Supabase (Auth, Postgres, Storage, Realtime, Edge Functions) + PWA.

## Quick start

```bash
# 1) Install
npm install

# 2) Supabase
#   - Create a project in region ap-south-1 (Mumbai)
#   - Copy URL + anon key
cp .env.example .env
# edit .env with your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# 3) Apply migrations
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push

# 4) Run
npm run dev
```

## Project structure

```
college-notice-app/
├── public/                   PWA manifest, service worker, icons
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── ui/               shadcn-style primitives (button, input, card, ...)
│   │   ├── layout/           StudentLayout, AdminLayout, ProtectedRoute
│   │   ├── notices/          NoticeCard, FilterBar, SearchBar
│   │   ├── admin/            Dashboard widgets
│   │   └── shared/           FileUpload, EmptyState, Badge
│   ├── hooks/                useAuth, useNotices, useRealtime
│   ├── lib/                  supabase, utils, validations
│   ├── pages/
│   │   ├── auth/             Login, ForgotPassword, ResetPassword, ChangePassword
│   │   ├── student/          Feed, NoticeDetail, Bookmarks, Profile
│   │   ├── dept-admin/       DeptDashboard, CreateNotice, NoticeAnalytics
│   │   └── admin/            AdminDashboard, UserManagement, DepartmentManagement, CategoryManagement
│   ├── store/                Zustand stores
│   ├── types/                TypeScript interfaces
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── supabase/
│   ├── migrations/           001..014 — schema, RLS, views/functions, seed
│   └── functions/            send-notice-email, auto-publish-scheduled, send-acknowledgment-reminder
└── ...
```

## Roles

| Role          | Default route       | Capabilities                                                |
|---------------|---------------------|-------------------------------------------------------------|
| super_admin   | `/admin/dashboard`  | Everything: cross-dept notices, user / dept / category mgmt |
| dept_admin    | `/dept/dashboard`   | Manage notices for their own department only                |
| student       | `/feed`             | Read feed, bookmark, acknowledge, manage own preferences    |

## Implementation map

This repo follows the Implementation Plan phase-by-phase. Each phase's files are clearly named:

- **Phase 1 — Auth foundation:** `src/lib/supabase.ts`, `src/store/authStore.ts`, `src/pages/auth/*`, `src/components/layout/ProtectedRoute.tsx`
- **Phase 2 — Student feed:** `src/pages/student/FeedPage.tsx`, `NoticeDetailPage.tsx`, `BookmarksPage.tsx`, `src/components/notices/*`
- **Phase 3 — Notifications:** `src/components/layout/NotificationsPanel.tsx`, `src/pages/student/ProfilePage.tsx`
- **Phase 4 — Dept admin:** `src/pages/dept-admin/*`
- **Phase 5 — Super admin:** `src/pages/admin/*`
- **Phase 6 — Edge functions:** `supabase/functions/*`
- **Phase 7 — PWA / polish:** `vite.config.ts` (vite-plugin-pwa), `public/manifest.json`

## Deploy

- Frontend: Vercel (auto-deploy from `main` branch). Set all `VITE_*` env vars in Vercel.
- Supabase: ap-south-1 (Mumbai). Set `RESEND_API_KEY`, `VAPID_*` as Edge Function secrets.
- Custom domain (e.g. `notices.yourcollege.edu`) → SSL is auto via Vercel.
- Deploy edge functions: `npx supabase functions deploy send-notice-email` (and the other two).
- pg_cron schedules for `auto-publish-scheduled` (every minute) and `send-acknowledgment-reminder` (hourly) are created in migration `015_cron_jobs.sql` once the function URL is known — see comments in that file.

## Security

- RLS enabled on every table — see `012_rls_policies.sql`.
- Storage bucket `notice-attachments` is private; access via short-lived signed URLs.
- No PII in client logs. Deleted users are soft-deleted (`is_active = false`).
