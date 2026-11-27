# 🏥 OpsMedic
### Autonomous CI/CD Failure Analysis, Generative Reasoning & Self-Healing Engine

[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.3+-F7931E?style=flat-square&logo=scikit-learn&logoColor=white)](https://scikit-learn.org)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Flash%20AI-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Timezone](https://img.shields.io/badge/Timezone-IST%20(Asia%2FKolkata)-blue?style=flat-square)](https://time.is/IST)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

OpsMedic is a production-grade DevOps observability and self-healing engine designed to slash **Mean Time to Resolution (MTTR)** in continuous integration pipelines. By coupling a deterministic **microsecond Machine Learning classifier (Random Forest)** with a **generative reasoning layer (Google Gemini Flash)**, OpsMedic compresses 50,000-line build logs into precise root causes and generates ready-to-merge Git patches in seconds.

---

## 📸 Architecture & Visual Preview

### 1. Two-Tier Hybrid Architecture
![OpsMedic Architecture](docs/images/architecture-diagram.svg)

### 2. Interactive SRE Dashboard & Direct Log Parser
<img width="940" height="540" alt="svgviewer-png-output" src="https://github.com/user-attachments/assets/f3e48215-8585-4989-9394-3d0815dab58e" />


---

## 💡 The Core Innovation: Two-Tier Hybrid AI

Traditional LLM wrappers suffer from three fatal flaws when handling CI/CD logs:
1. **High Token Costs:** Raw build logs often exceed 50,000 lines (5+ MB). Ingesting them into LLMs costs dollars per build.
2. **Context Pollution:** Raw logs are 99% noise (debug logs, downloading progress bars), causing hallucinations in generative models.
3. **High Latency:** Calling an LLM on huge context takes 10–20 seconds.

### The OpsMedic Solution:
```
[Raw CI/CD Logs (Up to 50k Lines)]
               │
               ▼
┌────────────────────────────────────────┐
│ TIER 1: Ultra-Fast Heuristic Engine    │
│ • Strips ANSI codes & timestamps       │
│ • Detects error anchors ('FAIL', 137)  │
│ • TF-IDF Vectorizer + Random Forest    │
│ • Latency: < 35ms | Cost: $0.00        │
└──────────────────┬─────────────────────┘
                   │ Compact 20-Line Failure Context + Class
                   ▼
┌────────────────────────────────────────┐
│ TIER 2: Gemini Flash Reasoner          │
│ • Zero-shot root cause analysis        │
│ • Synthesizes terminal shell command   │
│ • Latency: ~800ms | Free Tier          │
└──────────────────┬─────────────────────┘
                   │
                   ▼
┌────────────────────────────────────────┐
│ TIER 3: Autonomous Remediation Agent   │
│ • Generates unified Git diff (.patch)  │
│ • Dispatches 1-Click Pull Request      │
└────────────────────────────────────────┘
```

---

## 🚀 Key Features

* **⚡ Direct Log Parser (Default View):**
  * **5 Simulation Presets:** Test instant classification for **Dependency Conflicts**, **Runner Timeouts**, **Test Assertion Failures**, **Container OOM (Code 137)**, and **TypeScript/Build Errors**.
  * **📁 File Upload Support:** Drag & drop raw `.log`, `.txt`, or `.json` files directly into the parser.
  * **Live Stream HUD:** Real-time line counting, character metrics, and exit-code detection.
* **🤖 Autonomous Remediation:**
  * Synthesizes single-command terminal fixes with a **1-click Copy** button.
  * Preview unified `.patch` diffs directly in the UI.
  * **Open Remediation PR:** Automated branch creation, commit, and Pull Request dispatch via the GitHub API.
* **🕒 Indian Standard Time (IST) Audit Trail:**
  * All historical runs recorded with formatted IST timestamps (`Asia/Kolkata`, 12-hour AM/PM clock).
  * Direct links to view opened GitHub remediation PRs.
* **📊 SRE Golden Signals Telemetry:**
  * Tracks total diagnoses run, average model confidence, latency budgets (<35ms), and estimated engineering MTTR minutes saved.
* **🔄 Zero-Downtime Model Retraining:**
  * Train and refine the local Random Forest model directly from the UI to continuously adapt to custom enterprise log patterns.

---

## 🛠️ Technology Stack

| Tier | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | Next.js 14 (App Router), React 18, TailwindCSS | Responsive dashboard, SRE metrics HUD, remediation cards |
| **Backend** | FastAPI, Python 3.10+, Uvicorn | Async high-performance REST API with comprehensive CORS |
| **Tier 1 ML** | Scikit-Learn, Pandas, Joblib | Random Forest ensemble classifier & TF-IDF vectorizer |
| **Tier 2 AI** | Google Gemini 1.5/2.0 Flash (via HTTPX) | Zero-shot generative root-cause analysis & fix synthesizer |
| **Tier 3 Git** | PyGithub, Unified Diff Engine | Automated branch creation, patch commits, and PR dispatch |
| **Database** | SQLite (`opsmedic.db`) / SQLAlchemy | Persistent audit trail and training data store |

---

## ⚙️ Quick Start

### Prerequisites
* **Python 3.9+**
* **Node.js 18+**

### 1. One-Liner Startup (PowerShell)
From the repository root:
```powershell
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd P:\OpsMedic\backend; .\venv\Scripts\activate; uvicorn main:app --reload --port 8000"; Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd P:\OpsMedic\frontend; npm run dev"
```

---

### 2. Manual Step-by-Step

#### Backend Setup
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
* API runs at: [http://localhost:8000](http://localhost:8000)
* Swagger Interactive Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

#### Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
* Dashboard runs at: [http://localhost:3000/OpsMedic](http://localhost:3000/OpsMedic)

---

## 🔐 Environment Variables (`.env`)

OpsMedic works **100% out of the box** in offline heuristic mode even without an API key. To activate Google Gemini Flash reasoning:

Create `backend/.env` (already added to `.gitignore` to prevent leaks):
```env
# Google AI Studio API Key (Free Tier: 15 RPM / 1,500 RPD)
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: GitHub Personal Access Token for remote private repo scans and PR dispatch
GITHUB_TOKEN=ghp_your_github_token_here
```

---

## 📡 REST API Reference

### 1. `POST /predict`
Analyzes raw log output and returns Tier 1 classification + Tier 2 Gemini root-cause diagnosis.
```json
// Request
{
  "content": "npm ERR! code ERESOLVE\nnpm ERR! ERESOLVE unable to resolve dependency tree",
  "session_id": "session_123"
}

// Response
{
  "id": 1,
  "prediction": "DEPENDENCY_ERROR",
  "confidence": 0.96,
  "diagnosis": {
    "root_cause": "Conflicting peer dependency versions detected in node_modules.",
    "suggested_fix": "Bypass strict peer dependency resolution with --legacy-peer-deps.",
    "terminal_command": "npm install --legacy-peer-deps",
    "can_auto_remediate": true
  },
  "patch": {
    "patch_diff": "--- a/.github/workflows/ci.yml\n+++ b/.github/workflows/ci.yml\n@@ -18,3 +18,3 @@\n-      run: npm install\n+      run: npm install --legacy-peer-deps\n",
    "target_file": ".github/workflows/ci.yml"
  }
}
```

### 2. `POST /remediate`
Dispatches an automated remediation Pull Request to the specified GitHub repository.
```json
{
  "repo_name": "owner/repo",
  "github_token": "ghp_xxxxxxxxxxxxxxxxxxxx",
  "patch_info": { ... },
  "record_id": 1
}
```

### 3. `GET /stats`
Returns aggregate SRE Golden Signals (Total analyses, average confidence, MTTR saved minutes, category counts).

### 4. `GET /history`
Returns historical audit records formatted with IST timestamps.

---

## 📚 Project Architecture Documentation

For in-depth architectural specifications and placement interview preparation:
* **[remember.md](file:///p:/OpsMedic/remember.md):** 30-Second placement pitch, interview Q&A, and free-tier limits.
* **[agent.md](file:///p:/OpsMedic/agent.md):** Multi-agent architecture (Parser, Classifier, Gemini Reasoner, Remediation Agent).
* **[structure.md](file:///p:/OpsMedic/structure.md):** Database schemas, API contracts, and failure taxonomy.
* **[flowchart.md](file:///p:/OpsMedic/flowchart.md):** Mermaid diagrams of the two-tier pipeline and self-healing lifecycle.
* **[tree.md](file:///p:/OpsMedic/tree.md):** Complete annotated repository file directory.

---

## 👨‍💻 Author

**Varad Patil**
* **GitHub:** [@varadrz](https://github.com/varadrz)
* **LinkedIn:** [Varad Patil](https://www.linkedin.com/in/varadpatil665/)
* **Portfolio:** [varadpatil.in](http://varadpatil.in/)

---

*OpsMedic — Engineering Reliability through Intelligence.*
