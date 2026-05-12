# Claude Desktop + University Platform MCP Server

This project includes a **standalone MCP server** that exposes your backend placement/research/admin tools to **Claude Desktop**. When you use Claude on your desktop, Claude can call tools like “send selection emails to Google” or “get students with multiple offers” and the MCP server forwards those calls to your backend.

---

## 1. How It Works

```
Claude Desktop  →  University MCP Server (stdio)  →  Your Backend (HTTP + X-MCP-API-Key)
```

- **Claude Desktop**: You talk to Claude; Claude decides which tool to call.
- **MCP server** (`mcp-server/`): Runs as a local process, speaks MCP over stdio with Claude, and sends `POST /api/mcp/<tool>` requests to your backend with header `X-MCP-API-Key`.
- **Backend**: Accepts either JWT (in-app chat) or `X-MCP-API-Key` (from MCP server). For MCP, it uses the user identified by `MCP_SERVICE_USER_ID` (e.g. a placement officer or admin).

---

## 2. One-Time Setup

### 2.1 Backend

In `backend/.env` add (and keep these secret):

```env
MCP_API_KEY=your_secure_random_key_here
MCP_SERVICE_USER_ID=<MongoDB ObjectId of a placement_officer or admin user>
```

- `MCP_SERVICE_USER_ID`: Get the `_id` of a user who should “run” MCP tools (e.g. from MongoDB or your Users admin page). That user’s permissions apply to all Claude Desktop tool calls.

### 2.2 MCP Server

In `mcp-server/`:

1. Copy env example and set the same key and backend URL:
   ```bash
   cd mcp-server
   cp .env.example .env
   ```
2. Edit `mcp-server/.env`:
   ```env
   BACKEND_URL=http://localhost:5000
   MCP_API_KEY=your_secure_random_key_here
   ```
3. Install and run once to confirm it starts (it will wait on stdio; that’s normal):
   ```bash
   npm install
   npm start
   ```
   You should see on stderr: `University Platform MCP Server running on stdio`. Stop with Ctrl+C.

### 2.3 Claude Desktop Config

Tell Claude Desktop to run your MCP server.

- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

Create or edit the file so it contains (use the **absolute** path to your project’s `mcp-server` and `node`):

**Windows (PowerShell):**
```json
{
  "mcpServers": {
    "university-platform": {
      "command": "node",
      "args": ["E:/university/mcp-server/index.js"]
    }
  }
}
```

**macOS / Linux:**
```json
{
  "mcpServers": {
    "university-platform": {
      "command": "node",
      "args": ["/absolute/path/to/university/mcp-server/index.js"]
    }
  }
}
```

- Use forward slashes or escaped backslashes in the path.
- Restart **Claude Desktop fully** (quit the app, then open again) so it loads the new config.

---

## 3. Tools Exposed to Claude Desktop

The MCP server exposes a subset of backend MCP tools, including:

| Tool | Description |
|------|-------------|
| `get_student_profile` | Get student profile (optional studentId). |
| `get_placement_opportunities` | List placements with optional filters. |
| `track_application_status` | Track application status for a student. |
| `placement_success_probability` | Get placement success score for a student. |
| `search_research_papers` | Search research papers (query, yearRange, citationsMin). |
| `track_grant_opportunities` | Track grant opportunities. |
| `send_selection_emails_to_company` | Send selection/offer emails to students selected for a company (e.g. companyName: "Google"). |
| `get_students_with_multiple_offers` | List students with multiple accepted offers. |
| `bulk_update_application_status` | Bulk update application statuses. |
| `generate_offer_letter` | Generate offer letter for an application. |
| `generate_attendance_sheet` | Generate attendance sheet for a placement. |
| `track_placement_pipeline` | Track placement pipeline with filters. |
| `filter_eligible_students` | Filter students by company eligibility criteria. |
| `send_company_follow_ups` | Send follow-up to company. |
| `get_institutional_analytics` | Get institutional analytics. |
| `resource_allocation_optimization` | Resource allocation optimization. |

In Claude Desktop you can say things like:

- “Send selection emails to students selected in Google.”
- “Who are the students with multiple offers?”
- “What’s the placement success probability for student ID xyz?”

Claude will call the right tool with the right parameters.

---

## 4. In-App vs Claude Desktop

| Flow | Who calls | Auth |
|------|-----------|------|
| **In-app AI Chat** (portal) | Frontend → Backend `/api/chat/action` | User’s JWT. Backend uses Claude/Groq and calls `/api/mcp/*` internally with that JWT. |
| **Claude Desktop** | Claude Desktop → MCP server (stdio) → Backend `/api/mcp/*` | `X-MCP-API-Key` + `MCP_SERVICE_USER_ID`. |

Both flows hit the same backend MCP endpoints; only the authentication method differs.

---

## 5. Troubleshooting

- **MCP server not showing in Claude**: Check `claude_desktop_config.json` syntax and that the path to `index.js` is absolute. Fully quit and restart Claude Desktop.
- **Tool calls fail (401/403)**: Ensure `MCP_API_KEY` matches in backend and mcp-server `.env`, and `MCP_SERVICE_USER_ID` is a valid, active placement_officer or admin user.
- **Backend not reachable**: Ensure backend is running and `BACKEND_URL` in mcp-server points to it (e.g. `http://localhost:5000`). If Claude Desktop runs on another machine, use that machine’s URL and ensure the backend is reachable (e.g. tunnel or deployed URL).

---

## 6. Other MCP Servers (Optional)

You can add **other** MCP servers (e.g. Firecrawl, Google, Academia) in the same `claude_desktop_config.json` under `mcpServers`. See `docs/MCP_SERVERS_FOR_PROJECT.md` for suggestions relevant to this platform.
