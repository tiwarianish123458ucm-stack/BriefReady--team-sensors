# BriefReady

**Catch missing project details before saying yes.**

BriefReady turns one pasted client message (WhatsApp, Slack, or email) into an editable project brief, a budget-calibrated quote, and a milestone work calendar. Its core rule: **never treat a guess as a fact.** Every confirmed point quotes the client's exact words, vague phrases are flagged as unclear, and missing requirements stay marked *To be confirmed*.

> **Live App:** https://briefready-team-sensors.netlify.app/

**Team Sensors:** Anish Tiwari, Syed Zunaid Ahmed, Srijan Chakraborty, Suchhanda Mazumder

## The problem

Clients describe what they want in plain terms and leave out critical scope details: how many pages, which features matter, who writes the copy, and when it is due. When a freelancer guesses those details to get started, both sides end up with mismatched expectations—leading to unpaid revisions, missed deadlines, and scope disputes. Pasting a vague request into a standard chatbot makes it worse because it invents pages, features, and timelines the client never asked for.

## Who it is for

* **Solo freelancers (web, design, dev)** who quote directly from a chat or email thread

* **Small agencies and studios** where a lead passes client messages to builders

* **Student and hackathon teams** managing fast-turnaround client projects

## Features

### Brief Review

* Paste a client message and inspect the original text beside the structured draft brief, with exact matching quotes highlighted

* Six audited scope areas: core deliverable, deadline, visual direction, page count & features, content & assets, and budget

* Every item is classified as **Confirmed** (exact quote), **Unclear** (vague phrase quoted), or **Missing**

* Every field is inline-editable, and statuses can be toggled manually

* Deliverables checklist and a ranked list of clarification questions to send back to the client

* One-click copy for both the cleaned brief and the client follow-up questions

* Supports English, Hinglish, and Bengali-English client messages

### Urgency & Date Parsing

* Detects urgent wording in English, Hindi/Hinglish, and Bengali (such as `"ASAP"`, `"jaldi"`, `"taratari"`)

* Date-aware rollover parser: handles compact dates (`15thjan`, `3dec`) and flags deadlines within 7 days with a red urgency alert

* Human-in-the-loop **`+ Pin to Calendar`** button sends confirmed deadlines straight to the Work Calendar without silent auto-insertion

### Work Calendar

* Month grid displaying task counts, milestones, client check-ins, and a scheduled timeline

* Pin confirmed deliverables directly from the brief, tick tasks off, or remove completed milestones

* Persisted locally in browser `localStorage` so schedules survive page refreshes with zero login friction

### Cost Estimate

* **Packages mode:** Standard (design only), Medium (design + backend), and Premium (adds domain & maintenance)

  * Prices scale dynamically with the page count extracted from the brief

  * Parses client budget phrases (e.g., `"under 20000"`, `"20k"`, `"1.5 lakh"`, `"$500"`) and marks each tier as under or over budget

  * **Fit to budget** automatically recommends the highest-value tier within budget or suggests concrete scope adjustments

  * Suggested milestone payment split and one-click copyable client quote

* **Hourly mode:** Editable rate cards, hours breakdown, bargain discount slider, and fit-to-budget adjustment

### Interface

Warm-cream editorial theme with a soft square-grid background, clean rounded cards, and an interactive ink-black particle field that responds to cursor movement.

## How the review works

1. The user pastes a client message (or loads one of the built-in sample presets).

2. The app builds a strict system prompt (anchored to today's date for accurate year rollover) and requests structured JSON output. Models are tried in order: **Groq first, then Google Gemini**.

3. **Quote verification:** Every quote under *Confirmed* or *Unclear* is checked against the original pasted message. If an item is not grounded in the client's words, it is downgraded to *Missing*.

4. The rule-based parser extracts deadline dates, triggers urgency banners, and prepares one-click calendar pinning.

5. **Offline fallback:** If API keys are omitted or rate-limited, the app falls back seamlessly to a deterministic rule-based analyzer so the workflow never breaks.

## Tech stack

| Part | Tool | 
| ----- | ----- | 
| Frontend & Build | React, TypeScript, Vite | 
| Styling & Motion | Tailwind CSS, HTML5 Canvas interactive particles | 
| LLM Providers | Groq API (`GROQ_API_KEY`) & Google Gemini (`@google/genai`) | 
| Persistence | Browser `localStorage` (no database, no login wall) | 
| Hosting | Netlify ([briefready-team-sensors.netlify.app](https://briefready-team-sensors.netlify.app/)) | 

## Getting started

**Live Deployment:** Try the hosted application directly at [https://briefready-team-sensors.netlify.app/](https://briefready-team-sensors.netlify.app/).

**Local Requirements:** Node.js 20 or newer, and a free API key from Groq and/or Google AI Studio (optional—works offline via rule-based fallback).

```bash
git clone https://github.com/tiwarianish123458ucm-stack/BriefReady--team-sensors.git
cd BriefReady--team-sensors
npm install
```

Create a file named `.env.local` in the project root:

```env
GROQ_API_KEY=your_groq_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` (or the local Vite port shown in your terminal).

## Environment variables

| Variable | Needed | Meaning | 
| ----- | ----- | ----- | 
| `GROQ_API_KEY` | One of the two keys | Primary API key for Groq (tried first) | 
| `GEMINI_API_KEY` | One of the two keys | Backup API key for Google Gemini | 

*If no API keys are configured, BriefReady automatically runs in rule-based fallback mode.*

## Scripts

| Command | What it does | 
| ----- | ----- | 
| `npm run dev` | Start the local development server | 
| `npm run build` | Create the production build (`dist/`) | 
| `npm run preview` | Preview the production build locally | 

## Project structure

```text
BriefReady--team-sensors/
├── .env.example          # Sample environment variable template
├── index.html            # Entry HTML and font setup
├── package.json          # Dependencies and scripts
├── vite.config.ts        # Vite bundler and environment configuration
├── public/               # Static assets
└── src/                  # React components, AI/fallback parsers, quote estimator, and calendar logic
```
