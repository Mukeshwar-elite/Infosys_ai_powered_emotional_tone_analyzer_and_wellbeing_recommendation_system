# MoodMentor — React + FastAPI + DistilBERT

A local academic prototype with account-based workspaces, text/TXT/CSV emotion analysis, an eight-label multi-label DistilBERT model, personal charts, history export, PDF reports, model evaluation and preprocessing views. The sign-in screen explains the application, its workflow, features and responsible-use boundaries.

## Important model details

- Base model: `distilbert-base-uncased` (pretrained), fine-tuned locally on GoEmotions.
- Dataset: `SetFit/go_emotions` from Hugging Face. It exposes the GoEmotions labels as binary columns. The script selects joy, sadness, anger, fear, surprise, love, neutral and disgust.
- The source dataset already provides train, validation and test splits (approximately 80/10/10). The script preserves those independent splits; it does not randomly mix them.
- The task is multi-label. A text may receive more than one emotion. Training uses the model's multi-label loss and sigmoid scores.
- The model receives the original text for contextual tokenization. The separate preprocessing screen shows cleaning, tokenization, stop-word removal and lemmatization for demonstration; it does not feed the aggressively cleaned version to DistilBERT.
- Evaluation numbers are written only after running the test set. No scores are hard-coded.

## 1. Backend setup (Windows PowerShell)

Open a terminal in `MoodMentor_React_DistilBERT`:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If PowerShell blocks activation, run this once in the same terminal:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

## 2. Download data and fine-tune DistilBERT

No manual dataset download or copy/paste is required. With internet access, Hugging Face downloads and caches the dataset automatically the first time:

```powershell
python train.py --quick
```

`--quick` uses up to 5,000 train, 1,000 validation and 1,000 test examples for a faster local proof-of-work run. It is suitable for checking the end-to-end pipeline, not for claiming the mentor's target metrics. For a fuller experiment, run:

```powershell
python train.py
```

Full fine-tuning can take a long time on CPU. A CUDA-capable NVIDIA GPU is strongly recommended. The model is saved to `backend/artifacts/distilbert-emotions/`; test metrics and confusion matrices are saved to `backend/artifacts/evaluation.json`.

If `SetFit/go_emotions` is unavailable in your environment, try the dataset mirror `priyaganesh2050/go-emotions-simplified`; that mirror uses a `labels` list rather than one-hot columns, so the training script would need a small loader adjustment. Prefer the configured `SetFit/go_emotions` dataset first.

## 3. Start FastAPI

Keep the backend virtual environment active:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API docs: http://127.0.0.1:8000/docs

## 4. Start React frontend

Open a second VS Code terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## 5. SQLite database

The database is created automatically at `backend/moodmentor.db`. To view registered accounts and analysis history, open this file using DB Browser for SQLite and select **Browse Data**. Passwords are stored as salted PBKDF2 hashes, not plain text. Each API history query is filtered by the authenticated user ID.

## 6. CSV format

Upload a CSV with a column named `text`, for example:

```csv
text
"I enjoyed collaborating with my team today."
"I feel overwhelmed by the workload."
```

For a quick demo, CSV upload processes at most 100 non-empty rows per file.

## 7. Demo flow

1. Register a new employee account.
2. Open Emotion Analyzer and submit a text sample.
3. Try a `.txt` file and a CSV with a `text` column.
4. Download an individual PDF report.
5. Open My History and export the user's history as CSV.
6. Open Model Evaluation to see the measured held-out test metrics, per-emotion precision/recall/F1 and binary confusion matrices. Values are read from `backend/artifacts/evaluation.json`; they are not fixed in the React UI.
7. Open Preprocessing to show each text-processing stage.

## Responsible use

MoodMentor infers language patterns from written text. It cannot know an employee's actual internal emotional state, diagnose a condition, or reliably assess job performance. Use only with informed consent, do not use the outputs for hiring, discipline, ranking or surveillance, and do not upload confidential company or personal information. The app is a local academic prototype, not a production security-reviewed system.

## Existing project ZIP

The previous ZIP was inspected. It contains a Streamlit `app.py`, `nlp_pipeline.py`, `database.py`, sample data and an SQLite database. This project is a separate React/FastAPI build as requested; the previous project is not overwritten.


## Landing page and evaluation transparency

The sign-in screen introduces the eight supported emotion categories, reflection suggestions, private history, trend charts, CSV/PDF exports, preprocessing and model-evaluation views. It also explains that predictions are estimates, not diagnoses or objective facts about a person's internal state. The evaluation page explains precision, recall, F1 and exact-match accuracy, and displays the backend-generated report and confusion matrices. The training script, model configuration, preprocessing, API routes and evaluation calculations are retained; the frontend does not substitute manually entered metric values.
