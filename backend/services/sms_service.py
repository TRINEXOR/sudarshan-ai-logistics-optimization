"""
PLOS SMS Alert Service — Twilio
"""

import os
import logging
from typing import Optional

logger = logging.getLogger(__name__)

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN  = os.getenv("TWILIO_AUTH_TOKEN",  "")
TWILIO_FROM        = os.getenv("TWILIO_FROM_NUMBER",  "+15005550006")


def send_sms(to_number: str, message: str) -> bool:
    """Send SMS via Twilio. Returns True on success."""
    if not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN:
        logger.warning("Twilio credentials not set — SMS not sent")
        return False
    try:
        from twilio.rest import Client
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        msg = client.messages.create(body=message[:1600], from_=TWILIO_FROM, to=to_number)
        logger.info(f"SMS sent to {to_number}: SID={msg.sid}")
        return True
    except ImportError:
        logger.warning("twilio not installed. pip install twilio")
        return False
    except Exception as e:
        logger.error(f"SMS error: {e}")
        return False


def alert_vehicle_critical(to_number: str, vehicle_id: str, issue: str, location: str) -> bool:
    msg = (
        f"🔴 PLOS CRITICAL ALERT\n"
        f"Vehicle: {vehicle_id}\n"
        f"Issue: {issue}\n"
        f"Location: {location}\n"
        f"Action: Immediate maintenance required.\n"
        f"Login: plos.yourdomain.com"
    )
    return send_sms(to_number, msg)


def alert_shipment_delayed(to_number: str, shipment_id: str, delay_mins: int, route: str) -> bool:
    msg = (
        f"⚠ PLOS Delay Alert\n"
        f"Shipment: {shipment_id}\n"
        f"Route: {route}\n"
        f"Delay: ~{delay_mins} minutes\n"
        f"Check PLOS for rerouting options."
    )
    return send_sms(to_number, msg)


def alert_weather_warning(to_number: str, route: str, condition: str, shipments_at_risk: int) -> bool:
    msg = (
        f"🌩 PLOS Weather Warning\n"
        f"Route: {route}\n"
        f"Condition: {condition}\n"
        f"Shipments at risk: {shipments_at_risk}\n"
        f"Review route alternatives in PLOS."
    )
    return send_sms(to_number, msg)
