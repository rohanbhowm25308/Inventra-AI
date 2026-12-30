# Inventra AI
LearnDepth Python internship project. Public Flask/SQLite demonstration application.

## Windows setup
Open the extracted Inventra-AI folder in VS Code terminal:
```
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```
Open http://127.0.0.1:5000. Set GROQ_API_KEY in .env (https://console.groq.com/keys) and restart for AI assistant. Never commit .env. If the default model is unavailable, set GROQ_MODEL to an available chat model in your Groq account.

Import static/sample.csv, add stock via purchase transactions, then record sales. Forecast is a documented moving-average baseline, not a trained ML model. Anomaly detection uses a simple statistical threshold. Reports are CSV. Each browser session has a separate empty temporary SQLite workspace. No old shared inventory is loaded. Refreshing preserves the current workspace while the server is running; a new session or server restart starts empty. Visitors can use the AI assistant if configured. Use only non-sensitive demonstration data. For real business use, add authentication, authorization, abuse protection and durable storage. For production use a WSGI server, e.g. gunicorn app:app on Linux.

V4: CSV imports use 10,000-row batches in a single atomic transaction. Forecast aggregation avoids scanning all movements for each product. Large dashboards still require memory proportional to inventory size.

## Dashboard fix (V5)
The dashboard loads a small summary immediately and retrieves 100 products, forecasts, alerts or transactions per page. Search by code, product name or category; use pagination to browse the complete database. For stock movements, search for and select an active product from the paginated product list. The overview displays exact inventory totals, a preview of the first 50 low-stock products and top 20 sellers. All records in your current workspace remain accessible, and CSV reports stream in batches. To change datasets, select Replace existing product dataset in Import & reports and confirm. The previous products and stock transactions are replaced only if the entire CSV is valid; supplier records remain. To clear all records including suppliers, use Clear workspace. Export any records you want to retain first.

## Deploy to Render
Upload the contents of this directory to GitHub. The old inventory.db is deliberately excluded; the app creates fresh anonymous workspaces automatically. Back up the old SQLite database before removing it from your repository. Create a Python Web Service or use the included render.yaml Blueprint. Build: `pip install -r requirements.txt`. Start: `gunicorn --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 120 app:app`. Set PYTHON_VERSION=3.11.11 and optionally GROQ_API_KEY to your own key. No visitor sign-in or password configuration is required. Existing deployments can delete the old password environment variable. Health endpoint: /health. Workspace files are temporary and disappear on a server restart or redeploy; export reports before then. This is a public demonstration with isolated anonymous browser workspaces, not a production security system. Visitors can use the configured Groq API quota; monitor usage or leave the key unset. Rotate any API key previously included in a ZIP or shared elsewhere.


## Large CSV upload
- Select Import & reports → Import CSV File.
- The default maximum is 512 MiB per CSV, configurable via MAX_CSV_MB (in MiB). Host and storage constraints still apply.
- Files are uploaded in sequential 4 MiB chunks with automatic retry of transient network failures. The server acknowledges byte offsets to avoid double-appending a retried chunk.
- After upload, a bounded background worker validates and imports 10,000 rows per SQLite batch with a single atomic transaction. Failed replacement imports roll back, preserving the current dataset. The browser displays both upload and processing progress.
- Imports belong to the current anonymous workspace. Keep the tab open until completion; a page reload or server restart may interrupt monitoring, and server restarts clear temporary data. Download reports to retain data. The worker queue and temporary disk are finite, so uploads may be rejected while busy.
