# BriefReady

**Deterministic Client Scope Audit, Multilingual Voice Intake, Scope-Creep Detection & Commercial Export Workspace for Independent Freelancers**

Built by **Team Sensors** for **Round 3 — Final Submission**.

* **Live Application:** <https://briefready-team-sensors.netlify.app/>
* **Source Repository:** `BriefReady--team-sensors`
* **Runtime Architecture:** 100% Client-Side Static SPA (Zero Backend Database Required)

## 1. Overview

Independent freelancers routinely lose margin and project clarity because client briefs arrive as fragmented WhatsApp chats, voice notes, and mixed-language messages (English, Hindi/Hinglish, and Bengali) containing hidden scope changes and unstated assumptions.

**BriefReady** turns raw, unstructured client messages into a quote-verified **Statement of Work (SOW)**, dynamic **Cost Estimate**, chronological **Scope-Creep Diff Log**, commercial **Invoice PDF**, and shareable **Client Sign-Off Link**—running completely in the browser with deterministic quote-grounding guardrails that prevent hallucinated scope.

## 2. Complete List of Features Built

BriefReady organizes the end-to-end freelancer intake-to-sign-off workflow into three core workspace views (**Brief Review**, **Cost Estimate**, and **Work Calendar**) plus a stateless public client approval route:

1. **Deterministic Quote-Grounded Scope Audit:** Extracts and classifies parameters across six core dimensions—*Deliverables*, *Page / Screen Count*, *Timeline / Deadline*, *Budget*, *Maintenance / Support*, and *Tech / Functional Requirements*—into **Confirmed**, **Unclear**, or **Missing**, anchored strictly to verbatim client quotes.
2. **Typo-Tolerant Multilingual Parsing (English, Hindi/Hinglish & Bengali):** Handles Indian freelancer shorthand (`15k`, `15,000 rupees`), mixed-language timelines (`kal tak`, `Dec 18 tak chahiye`, `3 months maintenance`), and minor spelling variants without requiring translation before audit.
3. **Multilingual Voice Input & Audio Note Transcription:** Supports live in-browser microphone recording (**Record Voice**) and direct audio uploads (**Upload Audio** for `.mp3`, `.wav`, `.m4a`, `.ogg`, `.webm`) piped directly into the quote-grounded scope parser.
4. **7-Day Urgent Deadline Alert Banner:** Computes days remaining from the request date to the extracted deadline and displays a high-contrast crimson alert banner (`URGENT: DUE IN X DAYS`) above the Scope-Creep Diff Log and scope cards whenever a deadline falls within 7 days.
5. **Interactive Clarification Checklist (Inline Edit & Single-Item Copy):** Auto-generates targeted clarification questions for every missing or unclear requirement with per-question **Edit** (`Enter` to save, `Esc` to cancel), single-question **Copy**, bulk copy, and automatic sync into exported SOW PDFs.
6. **Multi-Message Thread Stitching & Scope-Creep Diff Log:** Preserves the initial client brief as the immutable *Original Request* while letting freelancers append sequential follow-up messages or voice notes (*Client Follow-Up #1, #2...*). Computes baseline-to-latest deltas and flags `+ SCOPE CREEP`, `! TIMELINE SHIFT`, and `! BUDGET / MARGIN ALERT` with verbatim follow-up quotes.
7. **Automatic Package Tier Selection & Budget-Fit Cost Estimator:** Automatically selects **Standard**, **Medium**, or **Premium** based on detected technical requirements (design, backend, domain/hosting), syncs page counts and maintenance months, supports manual **Packages** and **Hourly** modes, and calculates percentage **Discounts** to match a client's stated budget.
8. **One-Click SOW PDF & Commercial Invoice PDF Export:** Generates formatted A4 Statement of Work (`<Project>_SOW.pdf`) and Commercial Invoice (`<Project>_Invoice.pdf`) documents client-side via `jsPDF`, including quote proofs, out-of-scope exclusions, itemized deliverables, maintenance breakdowns, percentage discount math, and payment terms.
9. **Studio & Rate Card Settings (`localStorage` Persistence):** Stores Studio/Freelancer Name, Contact Email, WhatsApp Phone Number, UPI/Bank Payment Details, Currency (`₹` or `$`), default per-page rate, and monthly maintenance rate locally, auto-populating Cost Estimates, SOWs, and Invoices.
10. **Stateless Shareable Client Approval Link & Multi-Channel Receipts (`#review=...`):** Encodes the audited scope, quote proofs, deadline, and final quote into a URL hash (`#review=...`) using `window.location.origin`. When a client clicks **Approve Scope & Quote**, the view locks with a timestamped Approval Reference ID and provides one-click receipt delivery via **WhatsApp** (`wa.me`), **Gmail**, **Default Mail App** (`mailto:`), or **Copy Approval Receipt**.
11. **Interactive Work Calendar:** Pins confirmed project deadlines and milestones directly from Brief Review into a clean schedule view.

## 3. Round 3 Improvements Delivered (Post-Round 2)

All three improvements committed at Round 2 were delivered in full alongside reliability and UX refinements:

### Committed Round 3 Improvements

* **1. One-Click SOW PDF & Commercial Invoice PDF Export:** Full client-side `jsPDF` generation for both Statement of Work (`Export SOW PDF`) and Commercial Invoice (`Download Invoice PDF`).
* **2. Multilingual Voice Input & Audio Note Upload:** Live microphone capture and `.mp3`/`.wav`/`.m4a`/`.ogg`/`.webm` file transcription integrated into both the initial brief input and follow-up thread composer.
* **3. Multi-Message Thread Stitching & Scope-Creep Diff Log:** Chronological thread stitching (*Original Request* vs. *Client Follow-Up #1, #2...*) with an automated diff log highlighting scope additions, timeline shifts, and frozen-budget margin alerts.

### Additional Round 3 Refinements

* 7-day urgent deadline alert banner positioned above scope cards and the diff log.
* Per-question inline edit and single-item copy buttons synced with SOW PDF exports.
* Persistent Studio & Rate Card Settings (`localStorage`).
* Stateless `#review=...` Client Approval Link with WhatsApp, Gmail, Mail, and Copy Receipt actions.
* Fuzzy typo-tolerant matching and automatic package tier selection (`Standard` / `Medium` / `Premium`).

## 4. Technical Architecture & Implementation

* **Frontend Stack:** React 18, TypeScript, Vite, Tailwind CSS
* **PDF Generation:** `jsPDF` (client-side programmatic A4 layout engine)
* **Speech-to-Text Pipeline:** Browser `MediaRecorder` API + Groq `whisper-large-v3` with automatic fallback to native Web Speech API (`SpeechRecognition`)
* **State & Persistence:** React state reducers + browser `localStorage` for Studio Settings + URL-safe Base64/UTF-8 hash encoding (`#review=...`) for zero-backend client approval links
* **Hosting & CI/CD:** GitHub continuous deployment to Netlify

## 5. Local Setup & Installation (Clone-Ready)

Follow these steps to clone and run **BriefReady** locally in under 2 minutes:

### Prerequisites

* **Node.js** `v18+` (or `v20+` recommended)
* **npm** `v9+`

### 1. Clone the Repository

```bash
git clone https://github.com/<your-github-username>/BriefReady--team-sensors.git
cd BriefReady--team-sensors
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables (Optional)

Create a `.env` file in the project root if you want to enable cloud Whisper voice transcription and LLM-assisted extraction (the app also works offline via deterministic rule-based extraction and browser `SpeechRecognition` fallback):

```env
VITE_GROQ_API_KEY=your_groq_api_key_here
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the local URL printed in your terminal (typically `http://localhost:5173` or `http://localhost:3000`).

### 5. Create a Production Build

```bash
npm run build
npm run preview
```

## 6. Testing & Reliability Summary

BriefReady was verified across desktop and mobile viewports against:

* **Empty & Gibberish Inputs:** Blank submissions and random symbols/emojis display clean validation guidance without crashes or hallucinated scope items.
* **Multilingual & Typo-Heavy Threads:** Mixed English/Hinglish briefs with follow-up scope additions accurately trigger the 7-day urgency banner, Scope-Creep Diff Log, automatic package tier selection, and percentage budget discounts.
* **Voice & Offline Fallback:** Live recording, audio uploads, and offline/no-key mode execute cleanly without hanging loaders.
* **Stateless Client Approval (`#review=...`):** Opening generated review links in unauthenticated Incognito sessions renders the read-only quote and unlocks timestamped approval receipts.
* **Refresh & Rapid Action Resilience:** Mid-session refreshes preserve `localStorage` Studio Settings, and rapid double-clicks do not duplicate thread items.

## 7. Product Roadmap

1. **Phase 1 — Encrypted Cloud Sync & Multi-Client Workspace:** Optional magic-link authentication and encrypted cloud persistence for managing multiple concurrent client threads across devices while preserving offline-first local mode.
2. **Phase 2 — Live Webhook & WhatsApp Business Cloud Notifications:** Serverless webhook callbacks that automatically mark projects as *Approved* in the freelancer dashboard and Work Calendar upon client sign-off.
3. **Phase 3 — Direct WhatsApp `.txt` Chat Export & Regional Language Expansion:** Direct parsing of exported WhatsApp chat transcripts plus Tamil, Telugu, Marathi, and Gujarati voice/text support.
4. **Phase 4 — Embedded UPI QR & GST-Compliant Invoicing:** Dynamic UPI QR codes, Razorpay/Stripe payment links, and automated GST tax line items inside exported Invoice PDFs.

## 8. Team Members & Contributions — Team Sensors (Techno Main Salt Lake)

| Team Member | Role & Key Contributions |
| :--- | :--- |
| **Anish Tiwari** *(Team Leader)* | Product architecture, AI Studio prompt & parser engineering, fuzzy scope-detection & auto-tier selection, Netlify deployment, and Round 3 submission management |
| **Syed Zunaid Ahmed** | GitHub repository structuring, Cost Estimate pricing & dynamic budget-fit engine, `jsPDF` SOW/Invoice document generation, and end-to-end integration testing |
| **Srijan Chakraborty** | Client Message Thread & Scope-Creep Diff Log state logic, Work Calendar & 7-day urgency tracking, and edge-case stress testing |
| **Suchhanda Mazumder** | Warm-cream grid UI/UX refinement, `#review=...` read-only client approval flow, multilingual voice/audio verification, and Final Product PDF documentation |
