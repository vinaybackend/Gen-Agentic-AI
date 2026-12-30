# AI Learning Assistant

This project is named **AI Learning Assistant** (`ai-learning-assistant-frontend`); **Jeery** is the assistant's display name. The React frontend uses shadcn/ui components. With **Live** enabled, chat uses the backend streaming endpoint `POST /api/v1/tutor/ask/stream`; turn it off to use `POST /api/v1/tutor/ask` for a complete response. Study plans and quizzes use their backend generation endpoints. AI prompts and provider credentials remain in the backend.

## Run locally

1. Start the backend on `http://localhost:8080` with its database and AI provider configuration.
2. From this directory, run `npm install` once and then `npm run dev`.
3. Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

Vite proxies `/api` requests to the local backend. For a different backend address, update `server.proxy` in `vite.config.js`.

Conversation messages and titles are saved in this browser's local storage; the saved conversation ID is sent to the backend to resume its chat memory. The current backend has no conversation-list endpoint, so saved conversations are not loaded across browsers. Quiz answers currently receive a practice score in the frontend because the backend does not expose a quiz-evaluation endpoint yet; this is not an authoritative server-side grade.

The UI maps backend and network failures to user-safe messages rather than displaying server response details. Chat requests time out after 90 seconds, and transient chat failures offer a retry action.

Run `npm test` for browser-DOM user-journey tests covering streaming and conversation IDs, local persistence, empty/short/oversized input, study plans, quiz scoring and feedback, interrupted streams, retry behavior, and safe network/backend errors. Those frontend tests use mocked API responses; they do not call a live AI provider.

The shadcn MCP server is configured for VS Code in `.vscode/mcp.json`. Restart VS Code or start the server from its MCP settings to browse and add shadcn registry components. This MCP server is a development tool, not a runtime application service.
