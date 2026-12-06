# LinguaFlow Pro

**A voice-first language learning and translation workspace powered by Google Gemini.**

Translate a sentence, explore how it is phrased, or switch to live speech tools for a more natural conversation. LinguaFlow Pro brings translation, pronunciation help, phrase practice, and saved history into one interface.

<p align="center">
  <img src="assets/Screenshot%202026-12-06%20153806.png" alt="LinguaFlow Pro translating hello from English to Spanish" width="900" />
</p>

<p align="center"><em>Example of the translation workspace: English input and a Spanish result.</em></p>

## See how it works

<p align="center">
  <img src="assets/translation-flow.svg" alt="Animated diagram showing text or speech flowing through Gemini to translation, pronunciation, and conversation tools" width="900" />
</p>

```mermaid
flowchart LR
    A[Text or speech] --> B{Choose a mode}
    B --> C[Translate text]
    B --> D[Live speech translation]
    B --> E[Voice chat]
    C --> F[Gemini]
    D --> F
    E --> F
    F --> G[Translation and language help]
    G --> H[Pronunciation · alternatives · notes]
    G --> I[History and saved phrases]
```

## What you can do

| Area | What it does |
| --- | --- |
| **Translate Studio** | Translate text with automatic source-language detection, target-language selection, and tone guidance. |
| **Language details** | View pronunciation, a word breakdown, alternative phrasings, and grammar feedback when returned by Gemini. |
| **Live Translation** | Speak into your microphone and receive translated speech with live transcript text. |
| **Voice Chat** | Practice through a real-time spoken conversation with Gemini. |
| **Phrasebook** | Browse common expressions grouped by language and topic. |
| **History and Saved** | Revisit recent translations and bookmark useful results. Entries are stored in this browser. |
| **Security panel** | View the app's request checks, rate limit, and security status. This is an application-level demo, not a substitute for a production security review. |

## Run it locally

### Requirements

- Node.js and npm
- A Google Gemini API key with access to the models configured by this project

### Setup

```bash
git clone https://github.com/abhinav2404-hub/Codealpha_tasks1-Language-translation-Tool.git
cd Codealpha_tasks1-Language-translation-Tool
npm install
```

Create a `.env` file in the project root and add your key:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Start the development server:

```bash
npm run dev
```

Open the local URL printed in the terminal. Keep the API key private and do not commit `.env`.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the app and server for local development. |
| `npm run build` | Create the production frontend build. |
| `npm run preview` | Preview the built frontend with Vite. |
| `npm run lint` | Run TypeScript checks. |

## How the app is put together

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide icons, and Motion.
- **Server:** Express serves the app and exposes the text translation endpoint.
- **AI:** The Google GenAI SDK powers structured text translations and Gemini Live audio sessions.
- **Realtime audio:** WebSocket routes connect the browser to live conversation and live translation sessions.
- **Browser storage:** Translation history, favorites, and theme preferences use `localStorage`.

## Project layout

```text
├── assets/               # README screenshots and diagrams
├── src/
│   ├── App.tsx           # Main interface and client-side features
│   ├── index.css         # Global styles
│   └── main.tsx          # React entry point
├── server.ts             # Express API and Gemini Live WebSockets
├── .env.example          # Environment variable template
└── package.json          # Scripts and dependencies
```

## Notes

- AI responses depend on Gemini availability, model access, and your API key configuration.
- Microphone features require browser microphone permission and a secure context (HTTPS or localhost).
- History and saved items are kept in the current browser's local storage; they are not synced between devices.
- The security panel demonstrates basic request filtering and rate limiting. Review and harden the server before exposing it to public traffic.

## License

No license file is currently included. Contact the repository owner before redistributing this project.

