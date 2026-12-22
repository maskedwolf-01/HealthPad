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
- **AI-Assisted Paper Digitization (Human-in-the-Loop):** Photograph legacy paper cards, prescriptions, or register pages to extract structured fields. Every AI-extracted field is shown **side-by-side with the original photo** for staff sign-off before saving—ensuring handwritten ambiguity never silently corrupts a record.
- **Automated Daily Tallies & DHIS2-Ready Reporting:** Categorizes every visit by service area and generates reconciled monthly summary reports with anomaly checks.
- **Offline-Resilient Workflows:** Designed for standard Android smartphones, tablets, and clinic PCs with offline capture and automatic sync when connectivity returns.

---

## Safety, Privacy & Non-Diagnostic Scope
- **Non-Diagnostic Scope:** HealthPad operates strictly as an administrative records, digitization, and reporting assistant—it does **not** perform autonomous medical diagnosis or prescribing.
- **NDPA-Aligned Privacy:** Built with role-based access control (records clerks, nurses, clinicians, facility heads), explicit patient consent for record sharing, encrypted handling, and database-level isolation.

---

## Tech Stack & Hosting
- **Framework:** Next.js (App Router), React, TypeScript
- **Styling & Icons:** Tailwind CSS, Phosphor Icons
- **Backend, Auth & Database:** Supabase (PostgreSQL + Auth + Row Level Security)
- **AI Document Parsing:** Gemini Multimodal Vision (human-in-the-loop verification)
- **Hosting:** Vercel (HTTPS)

---

## Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/maskedwolf-01/HealthPad
   cd healthpad
