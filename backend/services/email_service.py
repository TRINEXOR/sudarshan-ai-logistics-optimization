"""
PLOS Email Notification Service
Provider: SendGrid
"""

import os
import logging
from typing import List, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

SENDGRID_API_KEY = os.getenv("SENDGRID_API_KEY", "")
FROM_EMAIL       = os.getenv("FROM_EMAIL", "noreply@plos-logistics.com")
FROM_NAME        = os.getenv("FROM_NAME",  "PLOS Logistics Intelligence")


def _get_client():
    """Lazy-load SendGrid client."""
    try:
        from sendgrid import SendGridAPIClient
        return SendGridAPIClient(SENDGRID_API_KEY)
    except ImportError:
        logger.warning("sendgrid not installed. pip install sendgrid")
        return None


def send_email(
    to_email: str,
    subject: str,
    html_content: str,
    to_name: Optional[str] = None,
    cc: Optional[List[str]] = None,
) -> bool:
    """Send an HTML email via SendGrid."""
    if not SENDGRID_API_KEY:
        logger.warning("SENDGRID_API_KEY not set — email not sent")
        return False

    try:
        from sendgrid.helpers.mail import Mail, Email, To, Content

        client = _get_client()
        if not client:
            return False

        message = Mail(
            from_email=Email(FROM_EMAIL, FROM_NAME),
            to_emails=To(to_email, to_name or to_email),
            subject=subject,
            html_content=Content("text/html", html_content),
        )

        response = client.send(message)
        success = 200 <= response.status_code < 300
        if success:
            logger.info(f"Email sent to {to_email}: {subject}")
        else:
            logger.error(f"Email failed ({response.status_code}): {to_email}")
        return success

    except Exception as e:
        logger.error(f"Email error: {e}")
        return False


# ── Email Templates ───────────────────────────────────────────

def _base_template(title: str, body: str, cta_url: str = "#", cta_text: str = "View Dashboard") -> str:
    return f"""
<!DOCTYPE html><html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>
  body {{ margin:0; background:#0a0e1a; font-family: 'Segoe UI', sans-serif; color:#e2e8f0; }}
  .container {{ max-width:600px; margin:0 auto; padding:20px; }}
  .header {{ background:linear-gradient(135deg,#3b82f6,#8b5cf6); border-radius:12px 12px 0 0; padding:30px; text-align:center; }}
  .logo {{ font-size:32px; margin-bottom:10px; }}
  .title {{ font-size:22px; font-weight:800; color:#fff; margin:0; }}
  .subtitle {{ font-size:12px; color:rgba(255,255,255,0.7); margin-top:6px; letter-spacing:1px; }}
  .body {{ background:#111827; border:1px solid #1e2d4a; border-top:0; padding:30px; border-radius:0 0 12px 12px; }}
  .section-title {{ font-size:16px; font-weight:700; margin-bottom:12px; }}
  .cta {{ display:inline-block; background:linear-gradient(135deg,#3b82f6,#8b5cf6); color:#fff;
          padding:12px 28px; border-radius:8px; text-decoration:none; font-weight:700; margin:20px 0; }}
  .footer {{ text-align:center; font-size:11px; color:#64748b; margin-top:20px; }}
  .badge-red    {{ background:rgba(239,68,68,0.2); color:#ef4444; padding:3px 10px; border-radius:12px; font-size:11px; font-weight:700; }}
  .badge-amber  {{ background:rgba(245,158,11,0.2); color:#f59e0b; padding:3px 10px; border-radius:12px; font-size:11px; font-weight:700; }}
  .badge-green  {{ background:rgba(16,185,129,0.2); color:#10b981; padding:3px 10px; border-radius:12px; font-size:11px; font-weight:700; }}
  .metric {{ background:#0f1525; border:1px solid #1e2d4a; border-radius:8px; padding:14px; margin:8px 0; }}
  .metric-value {{ font-size:24px; font-weight:800; color:#3b82f6; }}
  .metric-label {{ font-size:11px; color:#94a3b8; margin-top:2px; }}
  hr {{ border:none; border-top:1px solid #1e2d4a; margin:20px 0; }}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <div class="logo">🌐</div>
    <h1 class="title">{title}</h1>
    <div class="subtitle">PLOS — AI-Powered Logistics Intelligence</div>
  </div>
  <div class="body">
    {body}
    <hr>
    <div style="text-align:center">
      <a href="{cta_url}" class="cta">{cta_text}</a>
    </div>
  </div>
  <div class="footer">
    © {datetime.now().year} PLOS Logistics Platform • <a href="#" style="color:#3b82f6">Unsubscribe</a>
  </div>
</div>
</body></html>
"""


def send_fleet_alert(
    to_email: str,
    vehicle_id: str,
    risk_level: str,
    issue: str,
    urgency: str,
    estimated_cost: float,
) -> bool:
    badge = "badge-red" if risk_level == "Critical" else "badge-amber"
    body = f"""
    <div class="section-title">⚠ Fleet Maintenance Alert</div>
    <div class="metric">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="metric-value">{vehicle_id}</div>
          <div class="metric-label">Vehicle ID</div>
        </div>
        <span class="{badge}">{risk_level}</span>
      </div>
    </div>
    <div style="background:#0f1525;border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:14px;margin:12px 0">
      <strong style="color:#ef4444">Issue Detected:</strong><br>
      <span style="font-size:13px;color:#e2e8f0">{issue}</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="metric"><div class="metric-value" style="font-size:16px">{urgency}</div><div class="metric-label">Action Required</div></div>
      <div class="metric"><div class="metric-value" style="font-size:16px;color:#f59e0b">${estimated_cost:,.0f}</div><div class="metric-label">Est. Repair Cost</div></div>
    </div>
    <p style="color:#94a3b8;font-size:13px;margin-top:12px">
      Immediate action is recommended to prevent vehicle breakdown and ensure driver safety.
    </p>
    """
    return send_email(
        to_email, f"🔴 PLOS Alert: {vehicle_id} — {risk_level} Maintenance Required",
        _base_template(f"Fleet Alert — {vehicle_id}", body, cta_text="View Fleet Dashboard"),
    )


def send_delay_alert(
    to_email: str,
    shipment_id: str,
    route: str,
    delay_minutes: int,
    reason: str,
) -> bool:
    body = f"""
    <div class="section-title">📦 Shipment Delay Alert</div>
    <div class="metric">
      <div class="metric-value">{shipment_id}</div>
      <div class="metric-label">Shipment ID • Route: {route}</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="metric">
        <div class="metric-value" style="color:#f59e0b">{delay_minutes} min</div>
        <div class="metric-label">Estimated Delay</div>
      </div>
      <div class="metric">
        <span class="badge-amber">At Risk</span>
      </div>
    </div>
    <div style="background:#0f1525;border:1px solid rgba(245,158,11,0.3);border-radius:8px;padding:14px;margin:12px 0">
      <strong style="color:#f59e0b">Delay Reason:</strong><br>
      <span style="font-size:13px">{reason}</span>
    </div>
    <p style="color:#94a3b8;font-size:13px">
      Our AI has already analysed alternative routes. Click below to view optimised options.
    </p>
    """
    return send_email(
        to_email, f"⚠ Shipment {shipment_id} Delayed — {delay_minutes} minutes",
        _base_template(f"Shipment Delay — {route}", body, cta_text="View Route Options"),
    )


def send_daily_report(
    to_email: str,
    total_deliveries: int,
    on_time_rate: float,
    fuel_saved: float,
    cost_saved: float,
    alerts: int,
) -> bool:
    body = f"""
    <div class="section-title">📊 Daily Operations Report — {datetime.now().strftime('%B %d, %Y')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
      <div class="metric"><div class="metric-value">{total_deliveries:,}</div><div class="metric-label">Total Deliveries</div></div>
      <div class="metric"><div class="metric-value" style="color:#10b981">{on_time_rate:.1f}%</div><div class="metric-label">On-Time Rate</div></div>
      <div class="metric"><div class="metric-value" style="color:#f59e0b">{fuel_saved:,.0f}L</div><div class="metric-label">Fuel Saved</div></div>
      <div class="metric"><div class="metric-value" style="color:#10b981">${cost_saved:,.0f}</div><div class="metric-label">Cost Saved</div></div>
    </div>
    <div class="metric" style="border-color:{'rgba(239,68,68,0.3)' if alerts > 2 else 'rgba(16,185,129,0.3)'}">
      <div style="display:flex;justify-content:space-between">
        <div><div class="metric-value" style="font-size:18px;color:{'#ef4444' if alerts > 2 else '#10b981'}">{alerts}</div><div class="metric-label">Active Alerts</div></div>
        <span class="{'badge-red' if alerts > 2 else 'badge-green'}">{'Action Needed' if alerts > 2 else 'Normal'}</span>
      </div>
    </div>
    <p style="color:#94a3b8;font-size:13px;margin-top:12px">
      Your AI-powered PLOS platform optimised {total_deliveries:,} deliveries today, saving your operation ${cost_saved:,.0f} in operational costs.
    </p>
    """
    return send_email(
        to_email, f"📊 PLOS Daily Report — {datetime.now().strftime('%b %d, %Y')}",
        _base_template("Daily Operations Report", body, cta_text="Open Full Dashboard"),
    )
