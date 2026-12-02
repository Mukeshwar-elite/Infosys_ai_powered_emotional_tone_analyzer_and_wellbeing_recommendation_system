from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

def create_pdf_report(record: dict) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=18*mm, leftMargin=18*mm, topMargin=18*mm, bottomMargin=18*mm)
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="SmallBody", parent=styles["BodyText"], fontSize=9, leading=13))
    story = [Paragraph("MoodMentor — Emotion Analysis Report", styles["Title"]), Spacer(1, 8)]
    story.append(Paragraph(f"<b>Analysis date:</b> {record.get('created_at', '—')}", styles["BodyText"]))
    story.append(Paragraph(f"<b>User:</b> {record.get('username', record.get('name', 'Employee User'))}", styles["BodyText"]))
    sentiment_score = record.get('sentiment_score', 0.0)
    story.append(Paragraph(f"<b>Sentiment:</b> {record.get('sentiment', 'Neutral')} ({sentiment_score:.3f})", styles["BodyText"]))
    story.append(Spacer(1, 10))
    story.append(Paragraph("Original input text", styles["Heading2"]))
    story.append(Paragraph(str(record.get('original_text', '')).replace('&','&amp;').replace('<','&lt;').replace('>','&gt;').replace('\n','<br/>'), styles["SmallBody"]))
    story.append(Spacer(1, 10))
    story.append(Paragraph("Predicted emotions and confidence", styles["Heading2"]))
    rows = [["Emotion", "Confidence"]] + [[e["label"].title(), f"{e['score']*100:.1f}%"] for e in record.get("emotions", [])]
    table = Table(rows, colWidths=[75*mm, 45*mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#EAF0FF")),
        ("TEXTCOLOR", (0,0), (-1,0), colors.HexColor("#243B70")),
        ("GRID", (0,0), (-1,-1), .4, colors.HexColor("#DCE3EF")),
        ("PADDING", (0,0), (-1,-1), 8)
    ]))
    story.extend([table, Spacer(1, 10), Paragraph("Well-being suggestions", styles["Heading2"])])
    recs = record.get("recommendations", [])
    if isinstance(recs, list):
        for suggestion in recs:
            story.append(Paragraph("• " + str(suggestion), styles["BodyText"]))
    else:
        story.append(Paragraph("• " + str(recs), styles["BodyText"]))

    if record.get("feedback"):
        story.append(Spacer(1, 6))
        fb_status = record['feedback'].get('status', 'recorded')
        fb_comment = record['feedback'].get('comment', '')
        story.append(Paragraph(f"<b>User Feedback:</b> {fb_status.capitalize()} {('— ' + fb_comment) if fb_comment else ''}", styles["BodyText"]))

    story.extend([
        Spacer(1, 16),
        Paragraph("This text-based estimate is not a diagnosis or a definitive measure of a person's emotional state. Use it as an optional reflection aid.", styles["Italic"])
    ])
    doc.build(story)
    return buffer.getvalue()


def create_admin_summary_pdf(admin_data: dict) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=18*mm, leftMargin=18*mm, topMargin=18*mm, bottomMargin=18*mm)
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="SmallBody", parent=styles["BodyText"], fontSize=9, leading=13))

    story = [
        Paragraph("MoodMentor — Platform Administration & Analytics Report", styles["Title"]),
        Spacer(1, 8),
        Paragraph(f"<b>Generated At:</b> {admin_data.get('timestamp', '—')} | <b>Admin Account:</b> {admin_data.get('admin_name', 'admin')}", styles["BodyText"]),
        Spacer(1, 12),
        Paragraph("1. System Overview & Key Performance Indicators", styles["Heading2"])
    ]

    stats = admin_data.get("stats", {})
    kpi_rows = [
        ["Metric", "Value"],
        ["Total Registered Users", str(stats.get("total_users", 0))],
        ["Active Accounts", str(stats.get("active_users", 0))],
        ["Inactive Accounts", str(stats.get("inactive_users", 0))],
        ["Total Journals / Analyses", str(stats.get("total_analyses", 0))],
        ["Total Recommendations Generated", str(stats.get("total_recommendations", 0))],
        ["Accepted Recommendations", str(stats.get("accepted_feedback", 0))],
        ["Rejected Recommendations", str(stats.get("rejected_feedback", 0))],
        ["Feedback Acceptance Rate", f"{stats.get('acceptance_rate', 0):.1f}%"],
        ["Monitored API Requests", str(stats.get("total_api_requests", 0))],
        ["API Average Response Time", f"{stats.get('avg_response_time_ms', 0):.1f} ms"],
        ["API Error Rate", f"{stats.get('api_error_rate', 0):.2f}%"]
    ]
    t_kpi = Table(kpi_rows, colWidths=[85*mm, 45*mm])
    t_kpi.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#243B70")),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("GRID", (0,0), (-1,-1), .4, colors.HexColor("#DCE3EF")),
        ("PADDING", (0,0), (-1,-1), 6)
    ]))
    story.extend([t_kpi, Spacer(1, 14), Paragraph("2. Model Evaluation Summary", styles["Heading2"])])

    eval_data = admin_data.get("evaluation", {})
    test_metrics = eval_data.get("test", {})
    model_rows = [
        ["Model Attribute", "Reported Metric"],
        ["Base Architecture", str(eval_data.get("model", "distilbert-base-uncased"))],
        ["Dataset Split", "Held-out Test (GoEmotions 8 Labels)"],
        ["Accuracy (Exact-Match)", f"{test_metrics.get('accuracy', 0)*100:.1f}%"],
        ["Macro Precision", f"{test_metrics.get('precision_macro', 0)*100:.1f}%"],
        ["Macro Recall", f"{test_metrics.get('recall_macro', 0)*100:.1f}%"],
        ["Macro F1-Score", f"{test_metrics.get('f1_macro', 0)*100:.1f}%"]
    ]
    t_model = Table(model_rows, colWidths=[85*mm, 45*mm])
    t_model.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#3F51B5")),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("GRID", (0,0), (-1,-1), .4, colors.HexColor("#DCE3EF")),
        ("PADDING", (0,0), (-1,-1), 6)
    ]))
    story.extend([
        t_model,
        Spacer(1, 16),
        Paragraph("MoodMentor Confidential Admin Summary · Human oversight required for employee wellbeing initiatives.", styles["Italic"])
    ])

    doc.build(story)
    return buffer.getvalue()
