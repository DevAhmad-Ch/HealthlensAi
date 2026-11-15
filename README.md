# HealthLens AI

**General health information, with context—not a diagnosis.**

HealthLens AI is a web prototype for organizing a symptom description and optional images into general AI-generated information, questions to discuss with a clinician, and cautious next steps. It uses a server-side Gemini integration and does not store submissions in an application database.

[![React](https://img.shields.io/badge/React-19-149ECA?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Framer Motion](https://img.shields.io/badge/Animation-Framer_Motion-0055FF?logo=framer&logoColor=white)](https://motion.dev/)
[![Lucide](https://img.shields.io/badge/Icons-Lucide-F56565?logo=lucide&logoColor=white)](https://lucide.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/API-Express-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Google Gemini](https://img.shields.io/badge/AI-Google_Gemini-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Docker](https://img.shields.io/badge/Containers-Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

> **Safety:** This prototype is not a medical device and has not been clinically validated. It cannot diagnose, rule out a condition, or replace a qualified healthcare professional. Do not use it for emergencies or treatment decisions. For a possible medical emergency, contact local emergency services.

## What it does

- Accepts a symptom description and up to three JPEG, PNG, or WebP images.
- Sends requests to an Express API, which validates input, prepares images, calls the configured Gemini model, and validates the response.
- Presents general information, possible explanations, clinician questions, and safety reminders.
- Includes optional browser speech recognition where supported.
- Applies request limits, origin restrictions, security headers, and no-store API responses.
- Keeps the Gemini key on the server and does not persist submitted content in an application database.

The project has no measured accuracy, time-saving, or efficiency claims. Automated tests do not establish clinical safety or model accuracy.

## Run locally

### Requirements

- Node.js 20.19 or later (22 recommended)
- npm 10 or later
- A Google AI project with an enabled Gemini model and API key

### Setup

From the project root:

```powershell
npm ci
Copy-Item .env.example .env
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in the untracked `.env` file, then start the app:

```powershell
npm run dev
```

Open <http://localhost:3000>. The API health check is at <http://localhost:8000/api/health>.

Never put `GEMINI_API_KEY` in frontend code, a `VITE_*` variable, source control, or a public issue. The API requires both server-side Gemini settings to start.

### Validate

```powershell
npm run typecheck
npm test
npm run build
npm audit --audit-level=low
```

Tests use a stub analyzer; they do not call Gemini. To run the local container stack, configure the same server-side settings in `.env`, then run:

```powershell
docker compose up --build
```

The container setup is for local evaluation, not a complete hosted production environment.

## API

| Route | Purpose |
|---|---|
| `GET /api/health` | Process health check |
| `POST /api/analyze` | Validate input and return structured general information |

`POST /api/analyze` accepts JSON with a description, images, or both:

```json
{
  "description": "A short description",
  "images": [
    {
      "mimeType": "image/png",
      "data": "base64-encoded image bytes"
    }
  ]
}
```

Descriptions are limited to 3,000 characters. Up to three images are accepted, each under 5 MB.

## Project structure

```text
backend/       Express API and Gemini integration
frontend/      React application and web server configuration
tests/         API, analyzer, and client-bundle checks
.github/       CI workflow for typecheck, tests, build, and dependency audit
```

The root contains the npm workspaces, lockfile, environment template, Docker configuration, and this README.

## Privacy and release limitations

- The supplied source archive included a Gemini API key. Treat it as exposed and revoke/rotate it before using the app; that key is not included in this project.
- Submissions are sent to the configured server and then to Google Gemini. The browser's speech-recognition provider may also process audio when that optional feature is used. Review applicable provider terms, settings, and retention before use.
- Do not submit names, identifying information, or sensitive health records.
- Image processing resizes and re-encodes files, removing embedded metadata; this does not make the image or its contents anonymous.
- Rate limiting is in-memory and per process. Public deployment needs independently reviewed authentication or abuse controls, TLS, secret management, monitoring, and incident response.
- Clinical safety, privacy/legal compliance, regulatory status, and provider data handling have not been independently reviewed. The project is not represented as HIPAA-compliant or suitable for protected health information.

Do not present this prototype as a production clinical service or use it to make care decisions. A production release requires independent clinical, privacy/legal, security, and operational review.

## License

MIT. See [LICENSE](LICENSE).
