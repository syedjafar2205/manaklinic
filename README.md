# ManaKlinic Platform — Complete End-to-End Hospital Automation Ecosystem

A single dedicated monorepo for a **1-click multi-tenant hospital automation platform** featuring:
- **Zero-receptionist Telugu/English AI phone agent** (`voice-agent/`)
- **Multi-tenant WhatsApp bot** with Hinglish/Telugu/English NLU (`n8n-workflows/WF-01`)
- **Live Zero-PII Patient Queue Tracking Page** (`web/app/queue/[code]/page.tsx`)
- **Private Signed PDF Report Delivery on WhatsApp** (`WF-05` + `medical_reports` table)
- **Super-Admin 1-Click Hospital Creator & Reception/Doctor Dashboard** (`web/app/page.tsx`)
- **6-Layer Security** (RLS per `clinic_id`, HMAC webhooks, private Docker ports, TLS 1.3, PII-masked alerts, audit logs)

## Quick Start (M1 Air Friendly — No Docker Required!)
```bash
# 1. Start the Web Control Plane, Dashboard & Live Queue Tracker
cd web && npm install && npm run dev
# Visit http://localhost:3000 and http://localhost:3000/queue/AMC-261231-B4C190

# 2. Smoke-test the Telugu/English AI Voice Agent detector
python3 ../voice-agent/agent.py
```

## Production Launch (Oracle Cloud Always Free / Linux VPS)
```bash
cp .env.example .env   # Fill fresh secrets
docker compose up -d
```
Import all 8 JSONs from `n8n-workflows/` in the n8n UI and point `WF-00`–`WF-07` at your Postgres database.
