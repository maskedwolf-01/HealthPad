# HealthPad

**Unified Digital Patient Records & Automated Primary Healthcare Reporting**

HealthPad is an AI-assisted primary healthcare record and reporting system built for Nigerian Primary Healthcare Centres (PHCCs) as part of the **African Technology Forum (ATF) AI Challenge 2026** (Brief: *Fragmented Paper-Based Primary Healthcare Records and Reporting*).

By bridging existing paper workflows with mobile-first digital record management, HealthPad eliminates missing and duplicate patient folders, preserves continuity of care across clinic departments, and automates monthly **NHMIS** reporting summaries ready for **DHIS2** submission.

---

## Live Demo
- **Production URL:** [https://healthpad-omega.vercel.app](https://healthpad-omega.vercel.app)
- **License:** Apache 2.0 (`LICENSE`)

---

## The Problem
Frontline PHCCs rely heavily on handwritten patient folders, separate service registers, and manual end-of-month tally sheets, causing:
- **Record Loss & Duplication:** Misplaced or damaged folders and inconsistent card numbers slow patient check-in and force clinicians to treat without prior history.
- **Broken Continuity Across Units:** Antenatal care, family planning, routine immunisation, and outpatient visits live in separate paper registers, risking missed allergies, doses, or follow-ups.
- **Manual Reporting Burden:** Counting entries from multiple paper books onto monthly tally sheets for DHIS2 consumes administrative hours and introduces transcription errors.

---

## Core Features
- **Single Lifelong Patient Identity (`HP-XXXXXX-NG`):** Every patient gets one collision-safe 6-digit HealthPad ID linked to a scannable QR card, one-time portal setup code, allergies, and ward/address metadata for outreach tracing.
- **QR Scanning & Phone-Normalized Lookup (`/provider/scan`):** Search by HealthPad ID, name, or Nigerian phone number (`080...` ↔ `+23480...` normalized automatically), with a **Recent Clinic Folders** strip for one-tap tablet access.
- **Duplicate Folder Detection (`/provider/patients/new`):** Scores names, phone numbers, and dates of birth at registration to prevent duplicate folders before issuing a new ID.
- **Records Library & Custom Clinic Folders (`/provider/records`):** Organize saved files across **All Files**, **Patient Folders** (grouped per patient), and **Custom Clinic Folders** (e.g., *2026 LGA Audits*, *Outreach Logs*) across all 15 NHMIS register types (`OPD`, `ANC`, `DEL_PNC`, `IMM`, `IMCI`, `FP`, `MAL`, `HIV_TB`, `NCD`, `STI`, `NTD`, `LAB`, `RX`, `REF`, `MORT`).
- **Cara AI Copilot (`/api/provider/cara`):** Provider-side clinic assistant drawer inside the dashboard to support staff workflows, lookups, and operational queries.
- **AI-Assisted Paper Digitization (`/api/provider/digitize`):** Photograph legacy paper cards, prescriptions, or register pages to extract structured fields. Every AI-extracted field is shown **side-by-side with the original photo** for staff sign-off before saving—ensuring handwritten ambiguity never silently corrupts a record.
- **Automated NHMIS & DHIS2-Ready Reporting (`/provider/reports`):** Reconciles app counts against paper books across core and mapped NHMIS sections, tracks facility-level monthly logs (**Sections 2, 18 & 19**: functional beds, ≥7-day stock-outs, outreach sessions), flags future periods, and exports **DHIS2 Import CSV**, **NHMIS Summary CSV**, and **JSON**.
- **Offline-Resilient Workflows:** Supports `encounters`, `dhis2_tallies`, and `nhmis_facility_monthly_logs` in a local offline queue (`src/lib/offline/queue.ts`) with automatic sync on reconnect and Realtime dashboard refreshes.
- **Role-Gated Governance, Revocation & Shared-Desk Lock:**
  - Officer-in-Charge (`facility_head`) generates expiring one-time join codes (`/api/facility/invites`) and can **Suspend**, **Reinstate**, or **Revoke** staff access (`/api/facility/staff`) without deleting historical encounters or `audit_logs`.
  - Protected by `src/proxy.ts` to block unauthenticated, suspended, revoked, or detached staff from `/provider/*`.
  - Supports password re-authentication, email recovery (`/auth/callback`), and database-backed 4-digit shift PIN lock (`desk_locked` + RPCs) for 24/7 shared clinic tablets.
- **Read-Only Patient Portal (`/patient/dashboard`):** Gives patients their QR health card, allergies, emergency contact, clinic-verified record timeline, access audit log, and an allergy-aware **Health Helper** chat (`/api/ai/chat`) with offline card fallback.

---

## Safety, Privacy & Non-Diagnostic Scope
- **Non-Diagnostic Scope:** HealthPad operates strictly as an administrative records, digitization, and reporting assistant—it does **not** perform autonomous medical diagnosis or prescribing.
- **NDPA-Aligned Privacy:** Built with strict Supabase Row Level Security (`profiles` scoped strictly to own row or same `facility_id` via `current_user_facility_id()`), role-based access control, explicit patient consent, and immutable `audit_logs`.

---

## Tech Stack & Hosting
- **Framework:** Next.js 16 (App Router, Turbopack), React, TypeScript
- **Styling & Icons:** Tailwind CSS, Phosphor Icons
- **Backend, Auth & Database:** Supabase (PostgreSQL, Auth, Realtime, Row Level Security, RPCs)
- **AI Endpoints & Parsing:** Gemini API powers:
  - `/api/provider/cara` — Clinic dashboard AI copilot for staff
  - `/api/provider/digitize` — Multimodal vision digitization with human-in-the-loop verification
  - `/api/ai/chat` — Patient-facing Health Helper grounded in the patient's vitals, allergies, and records
- **QR & Utilities:** `qrcode.react`, `html5-qrcode`
- **Hosting:** Vercel (HTTPS)

---

## Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/maskedwolf-01/HealthPad
   cd HealthPad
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

4. **Apply database schema, RLS & RPCs in Supabase:**
   - Ensure `profiles`, `facilities`, `patients`, `encounters`, `register_extractions`, `clinic_folders`, `dhis2_tallies`, `nhmis_facility_monthly_logs`, `facility_invites`, and `audit_logs` exist with Row Level Security enabled.
   - Add `ward_address` on `patients`; `folder_id` on `register_extractions`; and `ward_name`, `facility_level`, `nhmis_submission_day` on `facilities`.
   - Deploy `current_user_facility_id()`, `set_staff_quick_pin`, `verify_staff_quick_pin`, `lock_staff_desk`, and `unlock_staff_desk_with_pin` RPCs.
   - Scope `profiles` RLS strictly to own row or matching `facility_id` (remove any broad public `SELECT` policies).
   - In Supabase **Authentication -> URL Configuration -> Redirect URLs**, add `http://localhost:3000/auth/callback` and `[https://healthpad-omega.vercel.app/auth/callback](https://healthpad-omega.vercel.app/auth/callback)`.

5. **Run the development server:**
   ```bash
   npm run dev
   ```

---

## Key Routes & APIs
- `/provider` — Clinic overview, counters, Cara copilot drawer, and realtime provider workspace
- `/provider/scan` — QR scan, phone-normalized lookup & recent clinic folders
- `/provider/patients/new` — Duplicate-checked registration, allergies, ward address & one-time portal setup code
- `/provider/patients/[id]` — Live patient folder, allergies, and visit history
- `/provider/records` — All Files, Patient Folders & Custom Clinic Folders archive (15 NHMIS types)
- `/provider/digitize` — Human-in-the-loop AI paper digitization
- `/provider/reports` — Monthly NHMIS reconciliation, facility logs (S2/S18/S19) & DHIS2 exports
- `/provider/staff` — Staff roster, expiring join codes, shift PIN & suspend/reinstate/revoke controls
- `/provider/settings` — Account profile, shift PIN, password re-auth/recovery & NHMIS facility metadata
- `/auth/callback` — Auth code exchange for recovery/confirmation links
- `/patient/dashboard` — Read-only patient health card, records timeline, audit log, and Health Helper
- `/api/facility/invites` — Expiring one-time invite generator with audit logging
- `/api/facility/staff` — Server-enforced suspend/reinstate/revoke endpoint (`facility_head` only)
- `/api/provider/cara` — Clinic AI copilot route
- `/api/provider/digitize` — Register/card vision extraction route
- `/api/ai/chat` — Patient Health Helper chat route
