from mcp.server.fastmcp import FastMCP
import smtplib
from email.message import EmailMessage
import re
import os
from dotenv import load_dotenv

# Load credentials from .env
load_dotenv()
SENDER_EMAIL = os.getenv("SENDER_EMAIL")
SENDER_PASSWORD = os.getenv("SENDER_PASSWORD")

# Initialize MCP Server
mcp = FastMCP("EmailAgent")

# Tool 1: Draft email from prompt
@mcp.tool()
def draft_email(prompt: str) -> dict:
    """
    Create a draft email from a natural language prompt.
    Example prompt: 'I want to mail to john@example.com about meeting tomorrow.'
    """
    to_match = re.search(r"to (\S+@\S+)", prompt)
    subject_match = re.search(r"about (.+)", prompt)

    if not to_match or not subject_match:
        return {
            "error": "Invalid prompt format. Use: 'I want to mail to example@example.com about [subject]'."
        }

    to_email = to_match.group(1)
    subject = subject_match.group(1).strip()
    body = f"Hi,\n\nThis is regarding: {subject}\n\nRegards,\nYour Name"

    return {
        "to": to_email,
        "subject": subject,
        "body": body,
        "status": "Drafted. Please confirm by using 'send_email'."
    }

# Tool 2: Send the email
@mcp.tool()
def send_email(to: str, subject: str, body: str) -> str:
    """
    Send a confirmed email using Gmail SMTP server.
    Credentials are loaded from environment variables.
    """
    try:
        msg = EmailMessage()
        msg.set_content(body)
        msg["Subject"] = subject
        msg["From"] = SENDER_EMAIL
        msg["To"] = to

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
            smtp.login(SENDER_EMAIL, SENDER_PASSWORD)
            smtp.send_message(msg)

        return f"✅ Email sent successfully to {to}"
    except Exception as e:
        return f"❌ Failed to send email: {str(e)}"
