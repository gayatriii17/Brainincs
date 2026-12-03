# Brainincs 2.0 — Pixel Space Academy

An AI-powered learning game for the **Everyday Productivity & Developer Tools / Study Aids** hackathon track.

## What changed
- Replaced the OpenAI backend with real Gemini API calls (`gemini-2.5-flash`).
- Gemini generates topic-specific multiple-choice questions with hints, explanations and skill tags.
- A second Gemini call acts as a study coach and creates a personalised next-step report from the learner's score and weak skills.
- New responsive pixel-space arcade UI inspired by the supplied Quiz Pixel Spaceship reference.
- API key stays on the server; it is never sent to the browser.
- Includes a Dockerfile for Cloud Run.

## Important security action
The ZIP you originally uploaded contained a live-looking OpenAI API key in `backend/.env`. Treat it as compromised: revoke/rotate it immediately in the OpenAI dashboard. Do not upload `.env` files or API keys to GitHub. This upgraded project does not use that key.

## Run locally
Requires Node.js 20+.

1. Extract this folder.
2. Open a terminal in the project folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create `.env` from `.env.example` and add your Gemini API key:
   ```env
   GEMINI_API_KEY=your_key_here
   PORT=8080
   ```
5. Start:
   ```bash
   npm start
   ```
6. Open http://localhost:8080

Get a key from Google AI Studio: https://aistudio.google.com/app/apikey

## Free-tier note
Google offers a no-cost Gemini API tier for eligible models/projects, with rate limits and model availability that can change. Check the current pricing and limits before the event: https://ai.google.dev/gemini-api/docs/pricing
This app currently calls `gemini-2.5-flash`. If that model is not available to your API key/region, change the model string in `server.js` to a currently free-tier model shown in AI Studio. Do not assume Cloud Run itself is free in every usage pattern; check Google Cloud pricing and billing settings.

## Deploy to Cloud Run
1. Create/select a Google Cloud project and enable billing and the Cloud Run API.
2. From this folder, build and deploy:
   ```bash
   gcloud run deploy brainincs \
     --source . \
     --region asia-south1 \
     --allow-unauthenticated \
     --set-env-vars GEMINI_API_KEY=YOUR_KEY
   ```
   Better for production: store the key in Secret Manager and attach it to the Cloud Run service rather than placing it directly in a command.
3. Open the service URL and test generating a quiz and the AI coach.
4. Keep the service public and running during judging.

## Demo flow
1. Start mission.
2. Enter pilot name, choose a subject or type any topic.
3. Pick Rookie / Explorer / Galactic difficulty and generate.
4. Use a hint, answer questions, and read the explanations.
5. Show the personalised Gemini study coach report.

## Technical notes
- `/api/health` reports whether a Gemini key is configured.
- `/api/generate-quiz` performs a real Gemini generation call and validates the JSON before returning it.
- `/api/coach` performs a second real Gemini call for personalised learning guidance.
- The project is a hackathon prototype. Results are not persisted between sessions; add a database and rate limiting before production use.
