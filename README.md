# ManaKlinic — Clinic Phone & Queue Automation Platform

End-to-end multi-hospital automation: Telugu & Hindi AI phone receptionist, WhatsApp shift tokens, zero-PII live queue links, isolated reception/doctor dashboards, private expiring medical reports, and a health-only company control plane.

## Routes
| Route | Who uses it | Access |
|---|---|---|
| `/` | Public visitors & hospital owners | Public (marketing website, scripted Telugu/Hindi call demo, demo request form) |
| `/privacy` | Public | Public plain-language privacy & `108/112` emergency notice |
| `/login` | CEO, hospital admins, receptionists, doctors | Public sign-in & password reset |
| `/company` | ManaKlinic CEO (`super_admin`) | Authenticated, **health-only, zero patient PII**, copyable invite URLs |
| `/h/[slug]/reception` | Hospital reception / admin | Authenticated, **scoped to that hospital's `clinic_id` only** |
| `/h/[slug]/doctor` | Doctor / hospital admin | Authenticated, **scoped to that hospital & doctor** |
| `/t/[code]` | Patients (via WhatsApp link) | Public, **zero other patient PII** |

## Setup From Scratch (Supabase + Vercel)
1. **Run SQL in Supabase SQL Editor (in order):**
   - `database/01_schema.sql`
   - `database/02_rpcs_and_provision.sql`
   - `database/03_shift_caps_and_health.sql`
   - `database/04_demo_requests_and_auth.sql`
2. **Create Private Storage Bucket:** In Supabase Storage, create a bucket named `reports` with **Public = OFF**.
3. **Create Your First CEO Account (`super_admin`):**
   - In Supabase **Authentication → Users**, create your CEO email/password and copy the User UID.
   - Run in SQL Editor:
     ```sql
     INSERT INTO staff_users (clinic_id, role, full_name, email, auth_uid, active)
     VALUES (NULL, 'super_admin', 'CEO', 'YOUR_EMAIL@DOMAIN.COM', 'YOUR_AUTH_UID', TRUE);
     ```
4. **Configure Environment Variables (`web/.env.local` locally and Vercel Project Settings):**
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase Project URL (`https://<ref>.supabase.co`)
   - `SUPABASE_SERVICE_ROLE_KEY` — your Supabase `service_role` / secret key (server-only)
   - *(Optional)* `N8N_REPORT_WEBHOOK_URL` — your n8n `WF-05` webhook URL for PDF delivery
5. **Run Locally:**
   ```bash
   cd web && npm install && npm run typecheck && npm run dev
   ```
6. **External Automation (Owner-Provided Keys):**
   - Self-hosted n8n workflows: `n8n-workflows/WF-00` through `WF-08`
   - Meta WhatsApp Cloud API credentials (each hospital attaches its own card)
   - Retell AI (`voice-agent/retell_agent_config.json`) or Pipecat + Sarvam AI (`voice-agent/agent.py`)
