/**
 * University Platform MCP Server
 * Exposes backend MCP tools to Claude Desktop. Uses stdio transport.
 * Set BACKEND_URL and MCP_API_KEY in .env or environment.
 * Do NOT use console.log (stdout) - use console.error for logging.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const MCP_API_KEY = process.env.MCP_API_KEY || '';

function callBackend(toolName, body = {}) {
  const url = `${BACKEND_URL.replace(/\/$/, '')}/api/mcp/${toolName}`;
  const headers = {
    'Content-Type': 'application/json',
    'X-MCP-API-Key': MCP_API_KEY,
  };
  return axios.post(url, body, { headers, timeout: 60000 })
    .then(res => ({ ok: true, data: res.data }))
    .catch(err => ({
      ok: false,
      error: err.response?.data?.message || err.message || 'Request failed',
      status: err.response?.status,
    }));
}

function textContent(text) {
  return { type: 'text', text: typeof text === 'string' ? text : JSON.stringify(text, null, 2) };
}

const server = new McpServer({
  name: 'university-platform',
  version: '1.0.0',
});

// Tool registration: (name, inputSchema as object of zod schemas, handler)
// ---- Student ----
server.tool('get_student_profile', {
  studentId: z.string().optional().describe('MongoDB student user ID; omit for current user'),
}, async ({ studentId }) => {
  const result = await callBackend('get_student_profile', { studentId });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('get_placement_opportunities', {
  filters: z.record(z.unknown()).optional().describe('Filter by branch, cgpa, location'),
}, async ({ filters }) => {
  const result = await callBackend('get_placement_opportunities', { filters });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('track_application_status', {
  studentId: z.string().optional(),
}, async ({ studentId }) => {
  const result = await callBackend('track_application_status', { studentId });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('placement_success_probability', {
  studentId: z.string().optional(),
}, async ({ studentId }) => {
  const result = await callBackend('placement_success_probability', { studentId });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

// ---- Research / Faculty ----
server.tool('search_research_papers', {
  query: z.string().describe('Search query for papers'),
  yearRange: z.array(z.number()).length(2).optional().describe('e.g. [2019, 2024]'),
  citationsMin: z.number().optional(),
}, async ({ query, yearRange, citationsMin }) => {
  const result = await callBackend('search_research_papers', { query, yearRange, citationsMin });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('track_grant_opportunities', {
  filters: z.record(z.unknown()).optional(),
}, async ({ filters }) => {
  const result = await callBackend('track_grant_opportunities', { filters });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

// ---- Placement officer ----
server.tool('send_selection_emails_to_company', {
  companyName: z.string().optional().describe('e.g. Google'),
  companyId: z.string().optional().describe('MongoDB company ID'),
  channel: z.enum(['email', 'whatsapp', 'all']).optional().default('email'),
  eventType: z.string().optional().default('selection'),
  customMessage: z.string().optional().describe('Use {{name}} for student name'),
}, async (args) => {
  const result = await callBackend('send_selection_emails_to_company', args);
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('get_students_with_multiple_offers', {}, async () => {
  const result = await callBackend('get_students_with_multiple_offers', {});
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('bulk_update_application_status', {
  updates: z.array(z.object({
    applicationId: z.string(),
    status: z.enum(['applied', 'shortlisted', 'aptitude_test', 'technical_round', 'hr_round', 'offer_extended', 'accepted', 'rejected', 'withdrawn']),
  })).describe('Array of { applicationId, status }'),
}, async ({ updates }) => {
  const result = await callBackend('bulk_update_application_status', { updates });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('generate_offer_letter', {
  applicationId: z.string().describe('MongoDB application ID'),
}, async ({ applicationId }) => {
  const result = await callBackend('generate_offer_letter', { applicationId });
  return { content: [textContent(result.ok ? (result.data?.html ? 'Offer letter HTML generated.' : result.data) : result.error)] };
});

server.tool('generate_attendance_sheet', {
  placementId: z.string(),
  date: z.string().optional().describe('ISO date for the sheet'),
}, async (args) => {
  const result = await callBackend('generate_attendance_sheet', args);
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('track_placement_pipeline', {
  filters: z.record(z.unknown()).optional(),
}, async ({ filters }) => {
  const result = await callBackend('track_placement_pipeline', { filters });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('filter_eligible_students', {
  companyCriteria: z.object({
    branches: z.array(z.string()).optional(),
    cgpaMin: z.number().optional(),
    maxBacklogs: z.number().optional(),
  }).describe('Eligibility criteria'),
}, async ({ companyCriteria }) => {
  const result = await callBackend('filter_eligible_students', { companyCriteria });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('send_company_follow_ups', {
  companyId: z.string().optional(),
  companyName: z.string().optional(),
  message: z.string().optional(),
}, async (args) => {
  const result = await callBackend('send_company_follow_ups', args);
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

// ---- Admin / Analytics ----
server.tool('get_institutional_analytics', {
  filters: z.record(z.unknown()).optional(),
}, async ({ filters }) => {
  const result = await callBackend('get_institutional_analytics', { filters });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

server.tool('resource_allocation_optimization', {
  constraints: z.record(z.unknown()).optional(),
}, async ({ constraints }) => {
  const result = await callBackend('resource_allocation_optimization', { constraints });
  return { content: [textContent(result.ok ? result.data : result.error)] };
});

async function main() {
  if (!MCP_API_KEY) {
    console.error('MCP_API_KEY is not set. Set it in .env or environment. Backend will reject MCP requests.');
  }
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('University Platform MCP Server running on stdio');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
