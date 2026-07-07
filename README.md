# BigQuery Release Notes Viewer

A sleek, dark-mode web app built with **Python Flask** that fetches the latest [Google Cloud BigQuery release notes](https://cloud.google.com/bigquery/docs/release-notes) from the official Atom feed and presents them in a beautiful, searchable interface — with one-click sharing to X (Twitter).

---

## ✨ Features

- 📡 **Live Feed** — Fetches release notes directly from Google Cloud's Atom XML feed
- 🔄 **Refresh Button** — Animated spinner to reload the latest entries on demand
- 🔍 **Search** — Real-time full-text search across titles and summaries
- 🏷️ **Filter by Category** — Filter by Feature, Fix, Announcement, Changed, or Deprecated
- 🐦 **Share on X (Twitter)** — Pre-filled tweet with title, summary, link, and hashtags; editable with a live 280-character counter
- 🌙 **Premium Dark UI** — Glassmorphism header, animated gradient orbs, smooth card hover effects

---

## 🗂️ Project Structure

```
bq-release-notes/
├── app.py                  # Flask backend — proxies & parses the XML feed
├── requirements.txt        # Python dependencies
├── .gitignore
├── templates/
│   └── index.html          # Single-page UI
└── static/
    ├── style.css           # Dark-mode design system
    └── app.js              # Fetch, filter, search & tweet logic
```

---

## 🚀 Getting Started

### Prerequisites

- Python 3.9+
- pip

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/akurathinagasrimanasa-ux/Manasa-Akurathi-event-talks-app.git
   cd Manasa-Akurathi-event-talks-app
   ```

2. **Create and activate a virtual environment** *(recommended)*

   ```bash
   python -m venv .venv
   # Windows
   .venv\Scripts\activate
   # macOS / Linux
   source .venv/bin/activate
   ```

3. **Install dependencies**

   ```bash
   pip install -r requirements.txt
   ```

4. **Run the app**

   ```bash
   python app.py
   ```

5. **Open your browser** and go to [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## 🔌 API Endpoint

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Serves the main UI |
| `GET` | `/api/release-notes` | Returns parsed release notes as JSON |

### Sample response

```json
{
  "status": "ok",
  "entries": [
    {
      "title": "BigQuery Omni now supports...",
      "summary": "<p>You can now...</p>",
      "published": "July 01, 2026",
      "link": "https://cloud.google.com/bigquery/docs/release-notes#july_01_2026",
      "categories": ["FEATURE"]
    }
  ]
}
```

---

## 🐦 Twitter / X Sharing

Click the **Share** button on any release note card to open a pre-filled tweet modal. The tweet is automatically composed with:

- 📢 The release note title
- A short summary snippet
- A link to the full docs entry
- Hashtags: `#BigQuery #GoogleCloud #GCP`

You can edit the text before posting, with a live character counter enforcing the 280-character limit.

---

## 🛠️ Built With

- [Flask](https://flask.palletsprojects.com/) — Python web framework
- [Requests](https://requests.readthedocs.io/) — HTTP library for fetching the feed
- Vanilla HTML, CSS & JavaScript — no frontend framework required
- [Google Fonts — Inter](https://fonts.google.com/specimen/Inter) — Typography
- [Twitter Web Intent API](https://developer.twitter.com/en/docs/twitter-for-websites/tweet-button/guides/web-intent) — Tweet sharing

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
