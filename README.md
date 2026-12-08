# EventFlow — Multi-Tenant Event Management & Registration Platform

**EventFlow** is a production-quality, multi-tenant MERN SaaS platform where organizations can register, manage isolated event workspaces, design no-code public landing pages, configure dynamic registration forms, manage free ticket capacities with atomic seat locking, publish public event URLs, collect participant registrations with QR passes, analyze trends, and export participant data to CSV. It also includes a separate **Platform Admin Panel** for governance and moderation.

---

## Project Overview

Organizations use EventFlow to run free events end-to-end without writing code:
1. Register & authenticate into an isolated organization workspace.
2. Create events via a step-by-step wizard (metadata, timings, online/offline venue, capacity, banner/logo).
3. Customize public event landing pages with templates, reorderable sections, colors, fonts, and live desktop/mobile preview.
4. Design dynamic participant registration forms (10 field types including file uploads and range/length rules).
5. Create free ticket categories with capacities and registration date windows + event-level capacity caps.
6. Publish events at unique readable URLs (`/event/:slug`).
7. Accept participant registrations without login, sending confirmation emails and generating downloadable **QR ticket passes**.
8. Monitor event analytics (including registrations-over-time charts), filter/search participants, and export CSVs.
9. Moderate organizations and events from a dedicated Platform Admin Console (`/admin/login`).

---

## Technology Stack & Rationale

### Backend (`backend/`)
- **Node.js + Express.js (ES Modules)**: Clean, modular REST API adhering to `Routes -> Middleware -> Validators -> Controllers -> Services -> Repositories -> Models -> MongoDB`.
- **MongoDB + Mongoose**: Natural fit for dynamic registration form schemas and variable landing page sections, backed by compound tenant indexes and atomic `$expr` capacity updates.
- **JWT + bcryptjs**: Stateless authentication with separate `organization` and `admin` token roles; pure-JS `bcryptjs` ensures cross-platform reliability across Windows and Linux without native build toolchain dependencies.
- **Zod**: Strict server-side request validation and structured field-level error reporting.
- **Multer + Cloudinary**: Memory-buffered upload validation (`<= 5MB`), storing assets on Cloudinary when configured (with automatic local `/uploads` disk fallback during `development`/`test`).
- **Nodemailer**: Confirmation email dispatch when SMTP credentials are configured (gracefully logged and skipped in local dev when SMTP env vars are omitted so registrations never fail).
- **Helmet, CORS, Express Rate Limit**: Security headers, origin whitelisting, and request throttling.

### Frontend (`frontend/`)
- **React 18 + Vite (JavaScript ES6+)**: Fast HMR and optimized production builds.
- **Tailwind CSS v4**: Clean light-mode SaaS design system with consistent spacing, borders, and responsive mobile/tablet/desktop layouts.
- **React Router DOM**: Client-side routing separating public event routes, protected organization workspace routes, and isolated admin routes.
- **Axios + TanStack React Query**: Centralized API client with JWT Bearer interceptor, automatic cache invalidation, and clean loading/error states.
- **React Hook Form + Zod**: Declarative form validation synchronized with backend rules.
- **Recharts, Lucide React, React Hot Toast, QRCode**: Registrations-over-time area chart, consistent icons, toast notifications, and client-side QR ticket pass generation/download.

---

## Architecture & Directory Structure

```
├── backend/
│   ├── src/
│   │   ├── config/          # Env validation, DB connection, Cloudinary & Nodemailer setup
│   │   ├── middleware/      # Org auth, validation, rate limits, Multer uploads, error handler
│   │   ├── modules/
│   │   │   ├── admin/           # PlatformAdmin auth, overview, org status, event takedown
│   │   │   ├── dashboard/       # Org dashboard overview stats & recent registrations
│   │   │   ├── event/           # Event CRUD, publishing, slug generation, registration toggles
│   │   │   ├── landingPage/     # Templates, sections, themes & defaults
│   │   │   ├── organization/    # Org signup, login, logout, profile management
│   │   │   ├── registration/    # Public bundle, atomic registration, analytics, CSV export
│   │   │   ├── registrationForm/# Dynamic form builder + strict dynamic validator
│   │   │   ├── ticketCategory/  # Ticket categories, capacity & date window management
│   │   │   └── upload/          # Authenticated image upload endpoint
│   │   ├── routes/          # /api/v1 router
│   │   ├── scripts/         # Database seed script (seed.js)
│   │   └── utils/           # ApiError, ApiResponse, asyncHandler, jwt
│   ├── tests/               # Node test runner + Supertest integration test suites
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI primitives (ui/) & route guards (common/)
│   │   ├── constants/       # Routes & app constants
│   │   ├── features/        # Feature-scoped APIs, schemas, contexts & builders
│   │   ├── layouts/         # AuthLayout & DashboardLayout
│   │   ├── pages/           # Auth, Dashboard, Events, Public Event, Confirmation & Admin pages
│   │   ├── services/        # Axios instance
│   │   └── utils/           # Storage, error extraction, media URL resolution
│   ├── vercel.json          # SPA rewrite rules for Vercel deployment
│   └── .env.example
└── docs/
    └── DATABASE_DESIGN.md   # Complete MongoDB schema & index documentation
```

---

## Local Installation & Running

### Prerequisites
- Node.js v20+ (verified on v24.19.0)
- MongoDB (local MongoDB Community Server or MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit backend/.env with your MONGODB_URI and JWT_SECRET
npm install
npm run seed   # Optional: creates demo org, demo admin, and published TechFest 2027 event
npm run dev
```
Backend runs at `http://localhost:5000`.

Run the automated backend integration tests:
```bash
cd backend
npm test
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

Build frontend for production:
```bash
cd frontend
npm run build
```

---

## Test & Demo Credentials (Created by `npm run seed`)

### Organization Account
- **Login URL**: `http://localhost:5173/login`
- **Email**: `demo@acme-events.org`
- **Password**: `DemoOrg@123`
- **Sample Public Event**: `http://localhost:5173/event/techfest-2027`

### Platform Admin Account
- **Login URL**: `http://localhost:5173/admin/login`
- **Email**: `admin@eventflow.io`
- **Password**: `Admin@12345`

---

## Environment Variables

See [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example). Never commit actual `.env` files.

---

## Deployment Guide

### MongoDB Atlas
1. Create a free M0 cluster on MongoDB Atlas and whitelist your backend host IPs (or `0.0.0.0/0` for Render/Railway).
2. Copy the connection string into `MONGODB_URI`.

### Backend (Render or Railway)
1. Deploy the `backend/` root directory with:
   - Build Command: `npm install`
   - Start Command: `npm start`
2. Set all environment variables from `backend/.env.example`, setting `NODE_ENV=production`, `CLIENT_URL=https://your-vercel-app.vercel.app`, and real `CLOUDINARY_*` + `SMTP_*` values.

### Frontend (Vercel)
1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Set `VITE_API_BASE_URL=https://your-backend-url.onrender.com/api/v1`.
3. `frontend/vercel.json` is preconfigured for SPA routing (`/event/:slug`, `/dashboard/*`, `/admin/*`).

---

## Completed Features Checklist
- **Module 1**: Organization registration, login, logout, bcryptjs password hashing, JWT auth, profile update, tenant isolation, active-status enforcement.
- **Module 2**: Organization dashboard with real DB counts (total events, active published events, total registrations, upcoming/past events, recent registrations, quick create action).
- **Module 3**: Step-by-step Event Creation Wizard, event edit, cancel, delete, banner & logo uploads, date/time validation.
- **Module 4**: No-code Landing Page Builder with 3 templates, hero/headings/descriptions, highlights, all 7 section types (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), add/remove/reorder up-down, custom colors/fonts/layout/hero styles, live desktop/mobile preview, and reusable section components.
- **Module 5**: Dynamic Registration Form Builder supporting Short text, Long text, Email, Phone, Number, Dropdown, Radio, Checkbox, Date, and File upload (bonus), plus min/max length & number range validation, reorder/edit/delete, client+server validation, and strict rejection of unexpected field keys.
- **Module 6**: Ticket categories with capacity, start/end dates, active toggle, event-level max limit, remaining seat display, and atomic overbooking prevention.
- **Module 7**: Unique readable slugs with duplicate handling, publish/unpublish, close/reopen registrations, public URL sharing.
- **Module 8**: Unauthenticated public event page, ticket selection, dynamic form submission, duplicate email & submissionKey protection, unique Registration ID, Nodemailer confirmation email, and **bonus downloadable PNG Ticket Pass with QR code**.
- **Module 9**: Per-event management dashboard with total registrations, per-ticket breakdown, remaining seats, **bonus Recharts registrations-over-time chart**, participant detail modal, search (name/email/phone/ID), ticket & date filters, pagination, and CSV export (with formula-injection escaping).
- **Module 10 (Bonus)**: Separate Platform Admin login & dashboard to view all organizations & events, view platform-wide registrations, activate/deactivate organizations, and take down/restore events.

## Known Issues & Assumptions
- **Cloudinary & SMTP in local dev**: When `CLOUDINARY_*` env vars are empty in `development`, uploaded images/files are saved locally under `backend/uploads/` and served at `/uploads/...`. In `production`, Cloudinary credentials are required (`503` if unconfigured). When `SMTP_*` env vars are empty, confirmation emails are skipped with a console log instead of failing participant registration.
- **Windows folder `&` character**: Because this workspace folder name includes `&`, `backend/package.json` uses pure-JS `bcryptjs` and `frontend/package.json` invokes `node ./node_modules/vite/bin/vite.js` directly to avoid `cmd.exe` `.cmd` shim parsing errors.
- **All registrations are free**: Per specification, no payment gateway is included.
