# 🌲 OpsMedic — Repository Tree & File Map (`tree.md`)

This document lays out the full project structure of OpsMedic, including both existing modules and the planned hybrid AI & remediation extensions.

```
OpsMedic/
├── .github/
│   └── workflows/
│       └── opsmedic-check.yml         # CI workflow for linting, testing, and self-analysis
│
├── api/                               # Serverless deployment adapter (Vercel)
│   └── index.py                       # Exposes FastAPI app to serverless handler
│
├── backend/                           # Core FastAPI & Python Intelligence Engine
│   ├── venv/                          # Python virtual environment (ignored in git)
│   ├── __init__.py                    # Python package initializer
│   ├── main.py                        # Primary FastAPI app, routing, CORS & endpoints
│   ├── engine.py                      # Scikit-learn Random Forest model & FeatureExtractor
│   ├── ai_engine.py                   # [NEW] Google Gemini API 2-tier Diagnostic Agent
│   ├── remediation.py                 # [NEW] Automated Git Patch & PR Generator Agent
│   ├── models.py                      # SQLAlchemy ORM models (AnalysisHistory, TrainingData)
│   ├── database.py                    # Database connection pool (SQLite / Postgres)
│   ├── seed_data.py                   # Baseline training dataset for cold starts
│   ├── model.joblib                   # Persisted Random Forest model binary
│   ├── vectorizer.joblib              # Persisted TF-IDF Vectorizer binary
│   ├── opsmedic.db                    # Local SQLite database (persisted history)
│   └── requirements.txt               # Backend dependencies (fastapi, scikit-learn, google-genai, etc.)
│
├── frontend/                          # Next.js 14 Web Application
│   ├── node_modules/                  # Node dependencies
│   ├── public/                        # Static assets (images, icons)
│   ├── src/
│   │   ├── app/                       # Next.js App Router
│   │   │   ├── fonts/                 # Geist font files
│   │   │   ├── favicon.ico            # OpsMedic favicon
│   │   │   ├── globals.css            # Tailwind CSS directives & custom styling
│   │   │   ├── layout.tsx             # Root layout with metadata and providers
│   │   │   └── page.tsx               # Main Dashboard page (Manual & Repo analysis views)
│   │   │
│   │   └── components/                # Modular React Components
│   │       ├── HistoryTable.tsx       # Audit table of past log diagnoses & accuracy
│   │       ├── InfoPages.tsx          # Docs, Security, API spec, and SRE pages
│   │       ├── LogInput.tsx           # Manual raw log textarea with instant diagnosis
│   │       ├── ModelManagement.tsx    # Live retraining trigger, metrics, and dataset status
│   │       ├── PredictionResult.tsx   # Visual breakdown of confidence, features, and Gemini fix
│   │       ├── RepoInput.tsx          # GitHub repo log fetcher via GitHub API
│   │       ├── RemediationCard.tsx    # [NEW] "One-Click Fix PR" and copyable bash patch
│   │       └── Toasts.tsx             # Notification toast alerts
│   │
│   ├── next.config.mjs                # Next.js configuration (basePath: /OpsMedic)
│   ├── package.json                   # Frontend dependencies (React 18, Tailwind, Lucide)
│   ├── postcss.config.mjs             # PostCSS configuration
│   ├── tailwind.config.ts             # Tailwind CSS theme extension
│   └── tsconfig.json                  # TypeScript compiler settings
│
├── .gitignore                         # Git exclusion rules
├── remember.md                        # Master memory, placement pitch, and interview guide
├── agent.md                           # Multi-agent architecture and role contracts
├── tree.md                            # Comprehensive directory tree (this file)
├── structure.md                       # System architecture, schemas, and API contracts
├── flowchart.md                       # Mermaid visual sequence and pipeline diagrams
├── README.md                          # Public GitHub repository overview
└── requirements.txt                   # Root level dependency specification
```

---

## Key File Descriptions

| File | Purpose |
| :--- | :--- |
| `backend/engine.py` | Runs Tier 1 classification: regex extraction, TF-IDF vectorization, and Random Forest prediction. |
| `backend/ai_engine.py` | Runs Tier 2 diagnostics: calls Gemini 1.5/2.0 Flash to synthesize structured root-cause solutions from filtered logs. |
| `backend/remediation.py` | Uses `PyGithub` to generate automated Git branch commits and opens remediation pull requests. |
| `backend/models.py` | Defines `AnalysisHistory` (logs, confidence, predictions, solutions) and `ModelMetric` tables. |
| `frontend/src/components/PredictionResult.tsx` | Renders the confidence bar, top predictive keywords, feature pills, and the Gemini explanation box. |
| `frontend/src/components/RemediationCard.tsx` | Gives developers an interactive "Copy Fix Command" or "Create Remediation PR" button. |
| `frontend/next.config.mjs` | Configures static export and `/OpsMedic` path for deployment flexibility. |
