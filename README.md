# Beacon30 — Offline-First Disaster Response & SOS Platform

**Team:** Zero Hours  
**Members:** Divit G • Tharukesh R • Prabanjan B  

- **Live App (Vercel):** https://beacon30-disaster-response.vercel.app
- **Live API (Render):** https://beacon30-disaster-response.onrender.com
- **Repository:** https://github.com/Divit-0/beacon30-disaster-response

---

## Overview
**Beacon30** is an offline-first Progressive Web App (PWA) and real-time rescue command platform designed for high-stress disaster scenarios. Citizens can dispatch GPS-tagged SOS alerts in **under 5 seconds**—even during complete mobile network blackouts—while rescue teams receive automatically prioritized alerts on a live map.

## Key Features
- **5-Second Panic Mode:** One-tap emergency categories (*Medical, Trapped, Fire, Flood, Supplies*), people count, medical urgency flag, and automatic GPS capture.
- **Offline-First PWA Architecture:** Precaches core app assets with Workbox and queues SOS payloads in **IndexedDB** when offline, auto-syncing the instant connectivity returns.
- **Real-Time Rescue Command:** Live **Socket.IO** feed displaying active SOS pins, a severity-ranked **Triage Queue**, and live shelter occupancy management (5 seeded Saravanampatti shelters).
- **Automated Triage Scoring:** Server-side prioritization weights medical urgency, life-threatening categories, and group size so critical cases surface first.
- **Zero-Tap Trusted Contact Alerts:** Saves up to 2 trusted contacts locally and automatically dispatches emergency alert emails with a clickable **Google Maps GPS link** via the **Brevo HTTPS REST API** (bypassing cloud SMTP port blocks).

## Tech Stack
| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, Vite PWA (Workbox), Leaflet, IndexedDB |
| **Backend** | Node.js, Express, Socket.IO |
| **Database** | MongoDB Atlas |
| **Alerts** | Brevo HTTPS REST API (Email), Twilio REST API (SMS — Future Upgrade) |
| **Hosting** | Vercel (Frontend), Render (Backend) |

## Future Upgrades
- **Carrier SMS Alerts:** Twilio REST API integration is already built and verified in `backend/services/notificationService.js`, ready for production activation upon Indian DLT registration and carrier account upgrade.
- **Mesh / Bluetooth Relay:** Peer-to-peer SOS hopping in prolonged zero-signal zones.

## Local Setup
```bash
# 1. Backend
cd backend
npm install
# Configure MONGO_URI, CLIENT_URL, BREVO_API_KEY, EMAIL_USER in backend/.env
npm start

# 2. Frontend
cd frontend
npm install
# Configure VITE_API_URL in frontend/.env
npm run dev