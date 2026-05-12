# University Platform MCP Server

MCP server for the Multi-Stakeholder Academic Intelligence Platform. Use it with **Claude Desktop** so Claude can call backend tools (placements, research, analytics) from your desktop.

## Setup

1. Copy `.env.example` to `.env` and set:
   - `BACKEND_URL` – your backend base URL (e.g. `http://localhost:5000`)
   - `MCP_API_KEY` – must match `MCP_API_KEY` in `backend/.env`
2. In `backend/.env` also set `MCP_SERVICE_USER_ID` to a placement_officer or admin user’s MongoDB ObjectId.
3. Install and run:
   ```bash
   npm install
   npm start
   ```
   The server runs on stdio (no port). Use it by adding it to Claude Desktop’s config; see **docs/CLAUDE_DESKTOP_MCP.md** in the project root.

## Tools

Exposes a subset of backend MCP tools (e.g. `get_placement_opportunities`, `send_selection_emails_to_company`, `get_students_with_multiple_offers`, `search_research_papers`, etc.). Full list and config details: **docs/CLAUDE_DESKTOP_MCP.md**.
