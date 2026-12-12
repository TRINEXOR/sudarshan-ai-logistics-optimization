"""
PLOS PDF Report Generation Service — ReportLab
Generates: Daily Operations Report, Fleet Health Report, Analytics Report
"""

import os
import io
from datetime import datetime
from typing import List, Dict, Any, Optional


def _get_colors():
    try:
        from reportlab.lib import colors
        from reportlab.lib.colors import HexColor
        return {
            'bg':      HexColor('#0a0e1a'),
            'card':    HexColor('#111827'),
            'accent':  HexColor('#3b82f6'),
            'accent3': HexColor('#8b5cf6'),
            'green':   HexColor('#10b981'),
            'amber':   HexColor('#f59e0b'),
            'red':     HexColor('#ef4444'),
            'text':    HexColor('#e2e8f0'),
            'text2':   HexColor('#94a3b8'),
            'white':   colors.white,
            'black':   colors.black,
        }
    except ImportError:
        return {}


def generate_operations_report(
    report_date: Optional[datetime] = None,
    total_deliveries: int = 12847,
    on_time_rate: float = 94.2,
    avg_delivery_hours: float = 26.4,
    total_fuel_liters: float = 89240,
    cost_savings_usd: float = 84200,
    fuel_savings_liters: float = 12840,
    delay_reduction_pct: float = 31.0,
    fleet_health_avg: float = 94.2,
    active_alerts: int = 3,
    top_routes: Optional[List[Dict[str, Any]]] = None,
) -> bytes:
    """
    Generate a PDF operations report. Returns bytes (PDF content).
    Falls back to a minimal PDF if ReportLab is not installed.
    """
    report_date = report_date or datetime.now()
    top_routes = top_routes or [
        {'route': 'NYC → LA',          'deliveries': 1241, 'on_time': 96.2, 'fuel': 410},
        {'route': 'Chicago → Dallas',  'deliveries': 892,  'on_time': 88.4, 'fuel': 285},
        {'route': 'Miami → Boston',    'deliveries': 654,  'on_time': 94.1, 'fuel': 320},
        {'route': 'Seattle → Phoenix', 'deliveries': 421,  'on_time': 81.3, 'fuel': 390},
    ]

    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import mm, cm
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        )
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib import colors
        from reportlab.lib.colors import HexColor
        from reportlab.graphics.shapes import Drawing, Rect, String
        from reportlab.graphics import renderPDF

        C = _get_colors()
        buf = io.BytesIO()
        doc = SimpleDocTemplate(
            buf, pagesize=A4,
            leftMargin=20*mm, rightMargin=20*mm,
            topMargin=20*mm, bottomMargin=20*mm,
        )

        styles = getSampleStyleSheet()
        style_h1 = ParagraphStyle('H1', parent=styles['Normal'],
            fontSize=22, fontName='Helvetica-Bold', textColor=C['accent'], spaceAfter=4)
        style_h2 = ParagraphStyle('H2', parent=styles['Normal'],
            fontSize=14, fontName='Helvetica-Bold', textColor=C['text'], spaceAfter=6, spaceBefore=14)
        style_body = ParagraphStyle('Body', parent=styles['Normal'],
            fontSize=10, textColor=C['text2'], spaceAfter=4)
        style_small = ParagraphStyle('Small', parent=styles['Normal'],
            fontSize=8, textColor=C['text2'])

        story = []

        # Header
        story.append(Paragraph("🌐 PLOS", style_h1))
        story.append(Paragraph("Predictive Logistics Operations Optimization System", style_body))
        story.append(Paragraph(f"Daily Operations Report — {report_date.strftime('%B %d, %Y')}", style_body))
        story.append(HRFlowable(width="100%", thickness=1, color=C['accent'], spaceAfter=14))

        # KPI Table
        story.append(Paragraph("Key Performance Indicators", style_h2))
        kpi_data = [
            ['Metric', 'Value', 'Status'],
            ['Total Deliveries',     f"{total_deliveries:,}",         '✅ On Track'],
            ['On-Time Rate',         f"{on_time_rate:.1f}%",          '✅ Above Target'],
            ['Avg Delivery Time',    f"{avg_delivery_hours:.1f} hours",'📊 Normal'],
            ['Fleet Health Score',   f"{fleet_health_avg:.1f}%",      '✅ Healthy'],
            ['Active AI Alerts',     str(active_alerts),              '⚠ Monitor' if active_alerts > 2 else '✅ Low'],
            ['Fuel Savings',         f"{fuel_savings_liters:,.0f} L", '✅ Optimised'],
            ['Cost Savings (MTD)',   f"${cost_savings_usd:,.0f}",     '✅ On Budget'],
            ['Delay Reduction',      f"{delay_reduction_pct:.1f}%",   '✅ Improving'],
        ]
        kpi_table = Table(kpi_data, colWidths=[70*mm, 50*mm, 50*mm])
        kpi_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), C['accent']),
            ('TEXTCOLOR',  (0,0), (-1,0), C['white']),
            ('FONTNAME',   (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE',   (0,0), (-1,0), 10),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [HexColor('#111827'), HexColor('#0f1525')]),
            ('TEXTCOLOR',  (0,1), (-1,-1), C['text2']),
            ('FONTSIZE',   (0,1), (-1,-1), 9),
            ('GRID',       (0,0), (-1,-1), 0.5, HexColor('#1e2d4a')),
            ('ROWPADDING', (0,0), (-1,-1), 6),
            ('VALIGN',     (0,0), (-1,-1), 'MIDDLE'),
        ]))
        story.append(kpi_table)
        story.append(Spacer(1, 14))

        # Top Routes
        story.append(Paragraph("Top Route Performance", style_h2))
        route_data = [['Route', 'Deliveries', 'On-Time %', 'Avg Fuel (L)']]
        for r in top_routes:
            route_data.append([r['route'], str(r['deliveries']), f"{r['on_time']:.1f}%", f"{r['fuel']}"])
        route_table = Table(route_data, colWidths=[70*mm, 35*mm, 35*mm, 35*mm])
        route_table.setStyle(TableStyle([
            ('BACKGROUND',     (0,0), (-1,0), C['accent3']),
            ('TEXTCOLOR',      (0,0), (-1,0), C['white']),
            ('FONTNAME',       (0,0), (-1,0), 'Helvetica-Bold'),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [HexColor('#111827'), HexColor('#0f1525')]),
            ('TEXTCOLOR',      (0,1), (-1,-1), C['text2']),
            ('FONTSIZE',       (0,0), (-1,-1), 9),
            ('GRID',           (0,0), (-1,-1), 0.5, HexColor('#1e2d4a')),
            ('ROWPADDING',     (0,0), (-1,-1), 6),
        ]))
        story.append(route_table)
        story.append(Spacer(1, 20))

        # Footer
        story.append(HRFlowable(width="100%", thickness=0.5, color=C['text2']))
        story.append(Spacer(1, 6))
        story.append(Paragraph(
            f"Generated by PLOS v3.2.1 — AI-Powered Logistics Intelligence • {report_date.strftime('%Y-%m-%d %H:%M:%S UTC')}",
            style_small
        ))

        doc.build(story)
        return buf.getvalue()

    except ImportError:
        # Minimal fallback: plain-text PDF-like bytes
        content = f"""PLOS Operations Report
Date: {report_date.strftime('%Y-%m-%d')}
Total Deliveries: {total_deliveries}
On-Time Rate: {on_time_rate}%
Cost Savings: ${cost_savings_usd:,.0f}
Fleet Health: {fleet_health_avg}%

Install reportlab for full PDF: pip install reportlab
"""
        return content.encode('utf-8')


def generate_fleet_report(vehicles: List[Dict[str, Any]]) -> bytes:
    """Generate a fleet health PDF report."""
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import mm
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, HRFlowable
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.colors import HexColor

        C = _get_colors()
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=20*mm, rightMargin=20*mm,
                                topMargin=20*mm, bottomMargin=20*mm)
        styles = getSampleStyleSheet()
        story = []

        story.append(Paragraph("🚛 Fleet Health Report", ParagraphStyle(
            'H1', parent=styles['Normal'], fontSize=20, fontName='Helvetica-Bold',
            textColor=C['accent'], spaceAfter=4)))
        story.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}", ParagraphStyle(
            'Sub', parent=styles['Normal'], fontSize=10, textColor=C['text2'], spaceAfter=12)))
        story.append(HRFlowable(width="100%", thickness=1, color=C['accent']))
        story.append(Spacer(1, 12))

        data = [['Vehicle ID', 'Type', 'Health %', 'Engine Temp', 'Tire PSI', 'Status']]
        for v in vehicles:
            health = v.get('health_score', 0)
            status = 'Critical' if health < 70 else 'Warning' if health < 85 else 'Good'
            data.append([
                v.get('vehicle_id', '-'),
                v.get('type', '-'),
                f"{health:.1f}%",
                f"{v.get('engine_temp_celsius', '-')}°C",
                f"{v.get('tire_pressure_psi', '-')} PSI",
                status,
            ])

        table = Table(data, colWidths=[30*mm, 35*mm, 25*mm, 30*mm, 25*mm, 25*mm])
        table.setStyle(TableStyle([
            ('BACKGROUND',     (0,0), (-1,0), C['accent']),
            ('TEXTCOLOR',      (0,0), (-1,0), C.get('white')),
            ('FONTNAME',       (0,0), (-1,0), 'Helvetica-Bold'),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [HexColor('#111827'), HexColor('#0f1525')]),
            ('TEXTCOLOR',      (0,1), (-1,-1), C['text2']),
            ('FONTSIZE',       (0,0), (-1,-1), 9),
            ('GRID',           (0,0), (-1,-1), 0.5, HexColor('#1e2d4a')),
            ('ROWPADDING',     (0,0), (-1,-1), 6),
        ]))
        story.append(table)
        doc.build(story)
        return buf.getvalue()

    except ImportError:
        return b"Fleet report: install reportlab"
