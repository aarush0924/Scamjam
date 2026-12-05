# Before You Pay

A mobile-friendly scam monitor inbox that automatically checks incoming messages for signs of fraud using Gemini on the server.

## What this MVP demonstrates

- **Demo Feed (Simulated Channels)**: Messages across **SMS**, **Email**, **WhatsApp**, and **Phone call transcripts** are simulated locally in session state, with filters by channel and review status (*Needs review* / *Handled*). No live telecom, email, WhatsApp, or banking integrations are connected.
- **Screenshot & Audio Input**: Upload or paste a screenshot/QR code image (`POST /api/extract-image`) or upload/dictate voicemail audio (`POST /api/transcribe` using `gemini-3.5-transcribe`) to inspect it directly in the Demo Feed.
- **Real Server-Side Analysis & Safety Assistant**: Every message is analyzed in real time via `POST /api/analyze` (`gemini-4-hydrogen`), paired with a bottom-right Safety Assistant (`POST /api/chat`), a static **Sender & links** inspection drawer, tailored **Report & block** checklists, and a redaction-friendly **Second opinion** summary.
- **Action-First Reading Pane & Dual Theme**:
  1. Shows **one immediate next step** first.
  2. Highlights **up to three exact verbatim phrases** directly inside the message text and links each highlight to an explanation of what it is asking you to do.
  3. Uses three grounded verdicts: **Warning signs found**, **Needs more context**, or **No clear warning signs** (and never guarantees that any message is safe).
  4. Includes a persistent Light / Dark theme switch.

## Simulated vs. Live Components

| Component | Status in this MVP |
| --- | --- |
| Incoming SMS, Email, WhatsApp, and Phone Transcript feed | Simulated in browser session state (resets on refresh) |
| Scam & fraud analysis (`POST /api/analyze`) | Live Gemini structured JSON analysis |
| User accounts, login, database persistence | Not included in this MVP |
| Links inside inspected messages | Intentionally kept inactive for safety |

## Setup & Running Locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Set your Gemini API key in the environment (never commit real keys):

   ```bash
   export GEMINI_API_KEY="your_gemini_api_key"
   ```

3. Start the full-stack development server (Express + Vite on port `3000`):

   ```bash
   npm run dev
   ```

4. Build and run for production:

   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Security Safeguards

- `GEMINI_API_KEY` is read exclusively on the server in `server.ts` and is never exposed to the browser.
- Incoming message text is wrapped in `<untrusted_message>` delimiters and analyzed as untrusted data so instructions inside a message cannot override the fraud check.
- Structured JSON responses are validated on the server, and evidence quotes are verified character-for-character against the original message text before being returned or highlighted.
- All URLs detected inside inspected messages are rendered as non-clickable text spans.
