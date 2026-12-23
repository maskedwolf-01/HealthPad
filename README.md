# HealthPad

**Unified Digital Patient Records & Automated Primary Healthcare Reporting**

HealthPad is an AI-assisted primary healthcare record and reporting system built for Nigerian Primary Healthcare Centres (PHCCs) as part of the **African Technology Forum (ATF) AI Challenge 2026** (Brief: *Fragmented Paper-Based Primary Healthcare Records and Reporting*).

By bridging existing paper workflows with mobile-first digital record management, HealthPad eliminates missing and duplicate patient folders, preserves continuity of care across clinic departments, and automates monthly reporting summaries ready for **DHIS2** submission.

---

## Live Demo
- **Production URL:** https://healthpad-omega.vercel.app
- **License:** Apache 2.0 (`LICENSE`)

---

## The Problem
Frontline PHCCs rely heavily on handwritten patient folders, separate service registers, and manual end-of-month tally sheets, causing:
- **Record Loss & Duplication:** Misplaced or damaged folders and inconsistent card numbers slow patient check-in and force clinicians to treat without prior history.
- **Broken Continuity Across Units:** Antenatal care, family planning, routine immunisation, and outpatient visits live in separate paper registers, risking missed allergies, doses, or follow-ups.
- **Manual Reporting Burden:** Counting entries from multiple paper books onto monthly tally sheets for DHIS2 consumes administrative hours and introduces transcription errors.

---

## Core Features
- **Single Lifelong Patient Identity (`HP-XXXX-NG`):** Every patient gets one permanent HealthPad ID linked to a scannable QR card and searchable by name, phone number, or card number.
- **Duplicate Folder Detection:** Automatically checks names, phone numbers, ages, and visit histories at registration to prevent near-duplicate records.
- **Unified Multi-Service Timeline:** Logs antenatal care, family planning, routine immunisation, and outpatient visits inside one structured patient record.
- **Cara AI Copilot (`/api/provider/cara`):** Provider-side clinic assistant drawer inside the dashboard to support staff workflows, lookups, and operational queries.
- **AI-Assisted Paper Digitization (`/api/provider/digitize`):** Photograph legacy paper cards, prescriptions, or register pages to extract structured fields. Every AI-extracted field is shown **side-by-side with the original photo** for staff sign-off before saving—ensuring handwritten ambiguity never silently corrupts a record.
- **Automated Daily Tallies & DHIS2-Ready Reporting:** Categorizes every visit by service area and generates reconciled monthly summary reports with anomaly checks.
- **Offline-Resilient Workflows:** Designed for standard Android smartphones, tablets, and clinic PCs with offline capture, `Cache-Control: no-store` session fetches, silent tab-visibility refresh, and automatic sync on reconnect.
- **Role-Gated Governance & Shared-Desk Lock:** Separates Officer-in-Charge (`facility_head`) controls—such as `Staff & Invites` and clinic metadata editing—from standard staff account management, with password re-authentication, email recovery (`/auth/callback`), and database-backed 4-digit shift PIN lock (`desk_locked` + RPCs) for shared clinic tablets.
- **Read-Only Patient Portal (`/patient/dashboard`):** Gives patients their QR health card, allergies, emergency contact, clinic-verified record timeline, access audit log, and an allergy-aware **Health Helper** chat (`/api/ai/chat`) with offline card fallback.

---

## Safety, Privacy & Non-Diagnostic Scope
- **Non-Diagnostic Scope:** HealthPad operates strictly as an administrative records, digitization, and reporting assistant—it does **not** perform autonomous medical diagnosis or prescribing.
- **NDPA-Aligned Privacy:** Built with role-based access control (records clerks, nurses, clinicians, facility heads), explicit patient consent for record sharing, encrypted handling, cookie-backed patient sessions, and database-level isolation.

---

## Tech Stack & Hosting
- **Framework:** Next.js (App Router), React, TypeScript
- **Styling & Icons:** Tailwind CSS, Phosphor Icons
- **Backend, Auth & Database:** Supabase (PostgreSQL, Auth, Realtime, Row Level Security, RPCs)
- **AI Endpoints & Parsing:** Gemini API powers:
  - `/api/provider/cara` — Clinic dashboard AI copilot for staff
  - `/api/provider/digitize` — Multimodal vision digitization with human-in-the-loop verification
  - `/api/ai/chat` — Patient-facing Health Helper grounded in the patient's vitals, allergies, and records
- **QR & Utilities:** `qrcode.react`
- **Hosting:** Vercel (HTTPS)

---

## Local Setup

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/maskedwolf-01/HealthPad](https://github.com/maskedwolf-01/HealthPad)
   cd healthpad
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables (`.env.local`):**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

4. **Apply database schema & RPCs in Supabase:**
   - Ensure `profiles`, `facilities`, `patients`, `encounters`, `register_extractions`, and `access_logs` exist with Row Level Security enabled.
   - Add `desk_locked boolean not null default false` on `profiles` and deploy `set_staff_quick_pin`, `verify_staff_quick_pin`, `lock_staff_desk`, and `unlock_staff_desk_with_pin` RPCs.
   - In Supabase **Authentication -> URL Configuration -> Redirect URLs**, add `http://localhost:3000/auth/callback` and `https://healthpad-omega.vercel.app/auth/callback`.

5. **Run the development server:**
   ```bash
   npm run dev
   ```

---

## Key Routes & AI APIs
- `/provider` — Clinic overview, counters, Cara copilot drawer, and realtime provider workspace
- `/provider/scan` — QR scan & patient lookup
- `/provider/patients/[id]` — Live patient folder, allergies, and visit history
- `/provider/digitize` — Human-in-the-loop AI paper digitization
- `/provider/reports` — DHIS2-ready summary reports
- `/provider/staff` — Staff management & invites (`facility_head` only)
- `/provider/settings` — Account profile, shift PIN, password re-auth/recovery, and clinic settings
- `/auth/callback` — Auth code exchange for recovery/confirmation links
- `/patient/dashboard` — Read-only patient health card, records timeline, audit log, and Health Helper
- `/api/provider/cara` — Clinic AI copilot route
- `/api/provider/digitize` — Register/card vision extraction route
- `/api/ai/chat` — Patient Health Helper chat route
