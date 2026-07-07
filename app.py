from flask import Flask, render_template, jsonify
import requests
import xml.etree.ElementTree as ET
from datetime import datetime
import html

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

NAMESPACES = {
    'atom': 'http://www.w3.org/2005/Atom',
    'dc': 'http://purl.org/dc/elements/1.1/',
}


def parse_feed(xml_text: str) -> list[dict]:
    root = ET.fromstring(xml_text)
    entries = []

    for entry in root.findall('atom:entry', NAMESPACES):
        title_el = entry.find('atom:title', NAMESPACES)
        summary_el = entry.find('atom:summary', NAMESPACES)
        published_el = entry.find('atom:published', NAMESPACES)
        updated_el = entry.find('atom:updated', NAMESPACES)
        link_el = entry.find('atom:link', NAMESPACES)
        id_el = entry.find('atom:id', NAMESPACES)

        title = title_el.text if title_el is not None else "No Title"
        raw_summary = summary_el.text if summary_el is not None else ""
        summary = html.unescape(raw_summary) if raw_summary else ""

        published_raw = published_el.text if published_el is not None else ""
        updated_raw = updated_el.text if updated_el is not None else ""

        def fmt_date(dt_str):
            if not dt_str:
                return ""
            try:
                dt = datetime.fromisoformat(dt_str.replace("Z", "+00:00"))
                return dt.strftime("%B %d, %Y")
            except Exception:
                return dt_str

        link = ""
        if link_el is not None:
            link = link_el.get('href', '')

        entry_id = id_el.text if id_el is not None else ""

        # Detect category tags in the title
        categories = []
        for cat_tag in ['FEATURE', 'FIX', 'ANNOUNCEMENT', 'CHANGED', 'DEPRECATED', 'ISSUE', 'SECURITY']:
            if cat_tag.lower() in title.lower() or cat_tag.lower() in summary.lower():
                categories.append(cat_tag)

        entries.append({
            'id': entry_id,
            'title': title,
            'summary': summary,
            'published': fmt_date(published_raw),
            'published_raw': published_raw,
            'updated': fmt_date(updated_raw),
            'link': link,
            'categories': categories,
        })

    return entries


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/release-notes')
def release_notes():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        entries = parse_feed(response.text)
        return jsonify({'status': 'ok', 'entries': entries})
    except requests.exceptions.RequestException as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500
    except ET.ParseError as e:
        return jsonify({'status': 'error', 'message': f'XML parse error: {e}'}), 500


if __name__ == '__main__':
    import os
    os.environ.setdefault('FLASK_SKIP_DOTENV', '1')
    app.run(debug=True, port=5000, use_reloader=False)
