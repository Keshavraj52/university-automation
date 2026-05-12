# MCP Servers Recommended for This Project

Based on [Awesome MCP Servers](https://mcpservers.org), these are the MCP servers most relevant to the **Multi-Stakeholder Academic Intelligence Platform** (placements, research, grants, documents, communications).

---

## 1. Research & Academic Papers

| MCP Server | Link | Why |
|------------|------|-----|
| **Academia MCP** | [mcpservers.org/servers/IlyaGusev/academia_mcp](https://mcpservers.org/servers/IlyaGusev/academia_mcp) | Search scientific publications across **ArXiv, ACL Anthology, HuggingFace Datasets, Semantic Scholar**. Complements your existing `search_research_papers` / scholarService. |
| **Academic Paper Search** | [mcpservers.org/servers/afrise/academic-search-mcp-server](https://mcpservers.org/servers/afrise/academic-search-mcp-server) | Search and retrieve academic paper info from **Semantic Scholar** and **CrossRef**. Good for faculty research and literature review. |
| **arXiv MCP Server / arXiv Research Assistant** | [e.g. mcpservers.org/servers/daheepk/arxiv-paper-mcp](https://mcpservers.org/servers/daheepk/arxiv-paper-mcp) | Keyword search, paper lookups, author searches, trend analysis on **arXiv**. Fits Research Papers and grant-related literature. |

---

## 2. Jobs & Placements

| MCP Server | Link | Why |
|------------|------|-----|
| **Career Site Jobs** | [mcpservers.org/servers/fantastic-jobs/career-site-job-listing-api](https://mcpservers.org/servers/fantastic-jobs/career-site-job-listing-api) | Retrieve **up-to-date jobs from company career sites**. Useful for placement officers to pull live openings (Google, Microsoft, etc.) into the portal. |
| **Adzuna Job Search MCP** | [mcpservers.org/servers/folathecoder/adzuna-job-search-mcp](https://mcpservers.org/servers/folathecoder/adzuna-job-search-mcp) | **Search jobs, analyze salaries, research employers** across 12 countries. Helps placement analytics and salary/role trends. |

---

## 3. Web Scraping & Search (Grants, Docs, RAG)

| MCP Server | Link | Why |
|------------|------|-----|
| **Firecrawl MCP** (official) | [mcpservers.org/servers/github-com-firecrawl-firecrawl-mcp-server](https://mcpservers.org/servers/github-com-firecrawl-firecrawl-mcp-server) | **Web scraping and search** for LLM clients. Can scrape grant pages (SERB, DST, etc.), syllabus sources, or job boards to feed RAG / Grant Tracker. |
| **Exa** (official) | [mcpservers.org/servers/exa-labs/exa-mcp-server](https://mcpservers.org/servers/exa-labs/exa-mcp-server) | **Search engine made for AIs**. Good for “find latest grant deadlines” or “find research in X area” from natural language. |
| **Bright Data** (sponsor) | [github.com/brightdata/brightdata-mcp](https://github.com/brightdata/brightdata-mcp) | Discover, extract, and interact with the web at scale. Option for structured data from many career/grant sites. |

---

## 4. Communication (Email / Calendar)

| MCP Server | Link | Why |
|------------|------|-----|
| **Google MCP Servers** (official) | [mcpservers.org/servers/google/mcp](https://mcpservers.org/servers/google/mcp) | **Gmail + Calendar**. Send selection emails via Gmail, sync interview schedules to Google Calendar. Fits “send selection emails” and “schedule interview rounds”. |
| **AgentMail** | [mcpservers.org/servers/agentmail-to/agentmail-mcp](https://mcpservers.org/servers/agentmail-to/agentmail-mcp) | Email via API. Alternative if you want AI to trigger emails through a dedicated email API instead of your backend only. |

---

## 5. Productivity & Learning (Students / Interview Prep)

| MCP Server | Link | Why |
|------------|------|-----|
| **Anki MCP** (official) | [mcpservers.org/servers/anki-mcp/anki-mcp-desktop](https://mcpservers.org/servers/anki-mcp/anki-mcp-desktop) | **Spaced repetition flashcards**. Students can build and review DSA/aptitude decks for placement prep; AI can suggest cards from syllabus or company topics. |

---

## 6. Development & Testing (Optional)

| MCP Server | Link | Why |
|------------|------|-----|
| **Browserbase** (official) | [mcpservers.org/servers/browserbase/mcp-server-browserbase](https://mcpservers.org/servers/browserbase/mcp-server-browserbase) | **Browser automation in the cloud**. Test portal flows (login, apply, AI Chat) or scrape external sites. |
| **Playwright** (official) | [mcpservers.org/servers/microsoft/playwright-mcp](https://mcpservers.org/servers/microsoft/playwright-mcp) | Playwright MCP server for UI automation and testing. |
| **E2B** (official) | [mcpservers.org/servers/e2b-dev/mcp-server](https://mcpservers.org/servers/e2b-dev/mcp-server) | **Run code in secure sandboxes**. Could run student code for coding assessments or auto-grading. |

---

## Summary: “Required” vs “Nice to Have”

- **Most directly useful for this project:**
  1. **Academia MCP** or **Academic Paper Search** – research papers and literature.
  2. **Career Site Jobs** or **Adzuna Job Search** – placement/job data.
  3. **Firecrawl MCP** or **Exa** – grants, web content, RAG.
  4. **Google MCP Servers** – Gmail/Calendar for emails and interview scheduling.

- **Nice to have:** Anki MCP (student prep), Browserbase/Playwright (testing), E2B (code sandbox for assessments).

Your app already exposes **MCP-style tools as REST** (`/api/mcp/...`). To use the servers above with **Claude or Cursor**, add them in the client’s MCP config (e.g. Claude Desktop or Cursor MCP settings) so the AI can call both your backend and these external MCPs in one workflow.
