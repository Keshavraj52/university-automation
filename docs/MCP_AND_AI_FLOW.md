# How to Make the MCP Server Work with Natural Language (AI)

This doc explains what’s in place and what you need so a **teacher/placement officer can say in the AI**: *“Send selection emails to the students selected in Google”* and have the system do it automatically.

---

## 1. What You Have Today

### Backend: MCP as REST API

- All “MCP” capabilities are **REST endpoints** under `POST /api/mcp/...`.
- They are **not** a separate MCP server process; they’re part of your Express app.
- The frontend (or any client) can call these endpoints with the right JSON body and JWT.

### New Endpoint for “Send selection emails by company”

- **Endpoint:** `POST /api/mcp/send_selection_emails_to_company`
- **Body (JSON):**
  - `companyName` (string) – e.g. `"Google"` – **or** `companyId` (Mongo ID)
  - `channel` (optional) – `"email"` | `"whatsapp"` | `"all"` (default: `"email"`)
  - `eventType` (optional) – e.g. `"selection"` (default: `"selection"`)
  - `customMessage` (optional) – override default message; use `{{name}}` for student name
- **What it does:**
  1. Finds the company by name (or ID).
  2. Finds placement(s) for that company.
  3. Finds all **accepted** applications for those placements.
  4. Gets the list of students (recipients).
  5. Sends email (and/or WhatsApp if channel is `whatsapp` or `all`) to each student with a selection/offer message.

So the **backend already supports** “send selection emails to students selected in [Company]” as a single API call. The missing piece is **who** calls it and **how** (direct UI vs natural language).

---

## 2. Two Ways to “Make MCP Work” with Natural Language

### Option A: Chat in Your App + Function Calling (Recommended)

**Idea:** User types in your portal chat: *“Send selection emails to students selected in Google.”*  
Your backend:

1. Sends that text to an **LLM** (e.g. Groq) with a **list of tools** (your MCP endpoints).
2. LLM returns **which tool to call** and **parameters** (e.g. `send_selection_emails_to_company`, `companyName: "Google"`, `channel: "email"`).
3. Backend **calls** `POST /api/mcp/send_selection_emails_to_company` with those parameters (using the logged-in user’s JWT).
4. Backend gets the result and sends a short summary back to the chat (e.g. “Sent selection emails to 12 students for Google.”).

**What you need:**

| Component | Status / Action |
|-----------|------------------|
| MCP endpoint | Done – `send_selection_emails_to_company` |
| Chat API that accepts user message | You have `/api/chat` (and possibly RAG). Extend it or add a dedicated “AI actions” route. |
| Tool list for LLM | Define a JSON schema for each action (e.g. name, description, parameters: companyName, channel). |
| LLM with function/tool calling | Use Groq (or same LLM you use for chat) with a “tools” / “function_call” style API. |
| Backend executes the chosen tool | In the same request (or right after), call the corresponding MCP route internally or via HTTP with the user’s token. |

So: **one chat endpoint** that does “understand intent → pick tool → call MCP → return result”.

### Option B: Standalone MCP Server + External AI (e.g. Cursor / Claude)

**Idea:** A separate process runs a **real MCP server** that exposes **tools** (e.g. “send_selection_emails_to_company”). An AI client (Cursor, Claude desktop, your own bot) connects to this MCP server and can **discover and invoke** those tools. When the user says “send selection emails to students selected in Google,” the AI client calls the MCP tool with `companyName: "Google"`.

**What you need:**

| Component | Status / Action |
|-----------|------------------|
| MCP server process | Not present today. You’d build a small server (e.g. Node) that speaks the [MCP protocol](https://modelcontextprotocol.io/) and exposes tools. |
| Tool implementations | Each tool would call your **existing** backend (e.g. `POST /api/mcp/send_selection_emails_to_company`) with auth (API key or token). |
| AI client | Cursor, Claude app, or another client that supports MCP and is configured to use your MCP server. |

So: **MCP server** = thin adapter that exposes your REST MCP endpoints as MCP tools; **auth** and **business logic** stay in your current backend.

---

## 3. Minimal Setup for “Teacher Says It in the AI”

To get **“Send selection emails to the students selected in Google”** working from natural language **inside your app** (Option A), you need:

1. **Backend**
   - Keep using `POST /api/mcp/send_selection_emails_to_company` (already implemented).
   - Add (or extend) a **chat/action endpoint** that:
     - Accepts the user’s message.
     - Calls an LLM with a **tools** payload that includes `send_selection_emails_to_company` (name, description, parameters: companyName, channel, etc.).
     - Parses the LLM’s tool call, calls your MCP endpoint with the parsed parameters (and the current user’s JWT).
     - Returns the API response (or a short summary) back to the frontend.

2. **Frontend**
   - A chat UI where the teacher/placement officer types (e.g. in the existing chat or a dedicated “AI actions” panel).
   - Send the message to the new chat/action endpoint; display the result (e.g. “Sent selection emails to N students for Google.”).

3. **Email/WhatsApp**
   - Backend already uses `communicationService.sendEmail` (and WhatsApp if configured). Ensure `.env` has valid SMTP (or WhatsApp) so emails actually send; otherwise you can still test with mock.

4. **Data**
   - At least one company (e.g. “Google”), placements for that company, and applications with `status: 'accepted'` for those placements. Your seed can create this.

---

## 4. Quick Test Without AI (Direct API)

To verify the flow **without** natural language:

1. Log in as placement officer (or admin) and get the JWT.
2. Call:
   ```http
   POST /api/mcp/send_selection_emails_to_company
   Authorization: Bearer <token>
   Content-Type: application/json

   { "companyName": "Google", "channel": "email" }
   ```
3. Check response: `sent`, `companyName`, `recipientIds`. If email is configured, students get the selection email.

Once this works, you can plug the same call into your chat + LLM function-calling layer so the teacher can say it in the AI.

---

## 5. Summary

| Goal | What’s done | What’s needed |
|------|-------------|----------------|
| “Send selection emails to students selected in [Company]” | Single MCP endpoint that resolves company, gets selected students, sends email/WhatsApp | Nothing more on backend for this exact action. |
| Teacher says it in the AI and it runs | **Done.** `POST /api/chat/action` + AI Chat at `/chat`; say e.g. "Send selection emails to students selected in Google" and the system runs the MCP action. | - |
| Use from Cursor/Claude (external AI) | - | Separate MCP server that exposes your REST MCP endpoints as MCP tools and forwards auth to your backend. |

So: **the MCP “action” for selection emails is implemented.** **Option A is implemented:** placement officers and admins can open **AI Chat** at `/chat`, type e.g. "Send selection emails to students selected in Google", and the backend runs the MCP endpoint. Set `ANTHROPIC_API_KEY` or `GROQ_API_KEY` in backend `.env` (Claude is used if `ANTHROPIC_API_KEY` is set).

---

## 6. Connecting Claude and Your App (simplest ways)

### Simplest: Claude powers the portal's AI Chat

- Set **`ANTHROPIC_API_KEY`** in backend `.env` (get it from [Anthropic Console](https://console.anthropic.com)).
- The backend **prefers Claude** when this key is set: `POST /api/chat/action` uses the Claude Messages API with the same tools (e.g. `send_selection_emails_to_company`), runs the MCP logic, and returns the result.
- No extra process, no MCP server. All tools and MCP behaviour work the same; only the LLM changes from Groq to Claude.
- If `ANTHROPIC_API_KEY` is not set, the app falls back to **`GROQ_API_KEY`** (Groq with tool calling).

Optional: set **`CLAUDE_MODEL`** in `.env` (e.g. `claude-sonnet-4-20250514` or `claude-3-5-sonnet-20241022`) to choose the model.

### Other options (if you want Claude Desktop / external Claude)

| Option | What it is | Effort |
|--------|------------|--------|
| **In-app Claude (above)** | Claude API in your backend; users use **AI Chat** in the portal. | Done – set `ANTHROPIC_API_KEY`. |
| **Standalone MCP server** | Run a small MCP server that exposes your tools and calls your backend REST API. Configure Claude Desktop (or Cursor) to use this MCP server. | Build and run the MCP server; configure the client. |
| **Anthropic MCP connector** | Use Anthropic's MCP connector with a remote MCP server URL. | Your backend would need to speak MCP over HTTP/SSE and be reachable by Anthropic. |

**Recommendation:** use **in-app Claude** (set `ANTHROPIC_API_KEY`) so all tools and MCP behaviour work with no extra setup.
