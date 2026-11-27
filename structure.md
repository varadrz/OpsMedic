# 🏗️ OpsMedic — System Architecture & Data Design (`structure.md`)

This document defines the technical architecture, data models, API schema, database schema, and operational lifecycle of OpsMedic.

---

## 1. High-Level System Architecture

OpsMedic is partitioned into three coordinated tiers:

```
┌─────────────────────────────────────────────────────────────┐
│                       Client Tier                           │
│   Next.js 14 Dashboard (React 18 / Tailwind / Lucide)      │
│   - Manual Log Inspector                                   │
│   - GitHub Workflow Run Picker                             │
│   - Real-time Analytics & Remediation Card                 │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTPS / JSON REST
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      Application Tier                       │
│   FastAPI Python 3.10+ (Uvicorn Async Worker)               │
│                                                             │
│   ┌────────────────────────┐    ┌──────────────────────┐    │
│   │ Tier 1: Local ML Engine│    │ Tier 2: Gemini Agent │    │
│   │ - Regex Feature Extract│───▶│ - Zero-shot Reasoner │    │
│   │ - TF-IDF Vectorizer    │    │ - JSON Fix Generator │    │
│   │ - Random Forest (<30ms)│    │ - Prompt Guardrails  │    │
│   └────────────────────────┘    └──────────────────────┘    │
│               │                            │                │
│               └──────────────┬─────────────┘                │
│                              │                              │
│                 ┌────────────▼───────────┐                  │
│                 │ Remediation Controller │                  │
│                 │ - Git Patch Engine     │                  │
│                 │ - PyGithub PR Dispatch │                  │
│                 └────────────────────────┘                  │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      Persistence Tier                       │
│   - SQLite (`opsmedic.db`) for Local Persistent Audit Logs  │
│   - Model Weights (`model.joblib`, `vectorizer.joblib`)     │
│   - Optional Cloud DB: Neon / Supabase (PostgreSQL)         │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Database Schema (SQLAlchemy Models)

### `AnalysisHistory` Table
Stores every analyzed failure run for auditing, historical metrics, and user review:

```sql
CREATE TABLE analysis_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id VARCHAR(64) INDEXED,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    prediction VARCHAR(50) NOT NULL,          -- e.g., 'DEPENDENCY_ERROR', 'TIMEOUT'
    confidence FLOAT NOT NULL,                -- e.g., 0.94
    log_snippet TEXT NOT NULL,                -- Sanitized 20-50 line excerpt
    features_json TEXT NOT NULL,              -- JSON string of extracted boolean/numeric signals
    top_keywords_json TEXT NOT NULL,          -- JSON list of top TF-IDF words
    
    -- Hybrid AI Extensions:
    root_cause TEXT,                          -- Gemini synthesized plain-English root cause
    suggested_fix TEXT,                       -- Gemini fix description
    terminal_command TEXT,                    -- Exact shell command to resolve
    remediation_status VARCHAR(30) DEFAULT 'PENDING', -- 'PENDING', 'PATCH_GENERATED', 'PR_OPENED'
    github_pr_url VARCHAR(255)                -- URL of opened GitHub Pull Request
);
```

### `TrainingData` Table
Stores validated log samples used to re-train the local Random Forest model:

```sql
CREATE TABLE training_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,                    -- Raw or sanitized log text
    label VARCHAR(50) NOT NULL,               -- Ground-truth failure label
    source VARCHAR(30) DEFAULT 'MANUAL',      -- 'BASELINE', 'GITHUB', 'USER_FEEDBACK'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 3. Core API Endpoints

### 1. `POST /predict`
Analyzes a log string and returns instant classification + Gemini diagnosis.

* **Request Payload:**
```json
{
  "content": "npm ERR! code ERESOLVE\nnpm ERR! ERESOLVE unable to resolve dependency tree\nnpm ERR! Could not resolve dependency: peer react@\"^17.0.0\" from some-library@1.2.0",
  "session_id": "sess_98234ab1",
  "enable_ai_diagnosis": true
}
```

* **Response (HTTP 200 OK):**
```json
{
  "prediction": "DEPENDENCY_ERROR",
  "confidence": 0.96,
  "top_keywords": ["dependency", "resolve", "peer", "eresolve", "npm"],
  "features": {
    "has_stack_trace": false,
    "is_timeout": false,
    "is_dependency_error": true,
    "is_assertion_failure": false,
    "exit_code": "1"
  },
  "diagnosis": {
    "root_cause": "Conflicting peer dependency between React 18 and a legacy package requiring React 17.",
    "suggested_fix": "Install using legacy peer dependency resolution flag or upgrade the downstream library.",
    "terminal_command": "npm install --legacy-peer-deps",
    "can_auto_remediate": true
  }
}
```

---

### 2. `POST /remediate`
Creates an automated GitHub Pull Request or generates a unified `.patch` file.

* **Request Payload:**
```json
{
  "repo_name": "username/repo-name",
  "github_token": "ghp_xxxxxxxxxxxxxxxxxxxx",
  "prediction": "DEPENDENCY_ERROR",
  "terminal_command": "npm install --legacy-peer-deps",
  "run_id": "12894732"
}
```

* **Response (HTTP 200 OK):**
```json
{
  "status": "SUCCESS",
  "pr_url": "https://github.com/username/repo-name/pull/42",
  "branch_name": "opsmedic/remediation-run-12894732",
  "patch_summary": "Updated package.json and workflow npm install flags."
}
```

---

### 3. `POST /train`
Retrains the underlying Random Forest model with newly submitted logs.

* **Response (HTTP 200 OK):**
```json
{
  "status": "SUCCESS",
  "samples_trained": 68,
  "accuracy": 0.956,
  "classes": ["TIMEOUT", "DEPENDENCY_ERROR", "ASSERTION_FAILURE", "BUILD_SYNTAX_ERROR", "INFRASTRUCTURE_OOM"],
  "timestamp": "2026-11-27T13:25:00Z"
}
```

---

### 4. `GET /history`
Returns paginated audit records for the frontend dashboard table.

* **Query Parameters:** `limit=50&offset=0&session_id=optional`

---

## 4. Failure Classification Taxonomy

OpsMedic maps complex errors to 5 standardized industry classes:

| Class Code | Typical Log Indicators | Remediation Action |
| :--- | :--- | :--- |
| `TIMEOUT` | `exceeded maximum timeout`, `operation timed out`, `job cancelled` | Bump runner timeout or split test suite |
| `DEPENDENCY_ERROR` | `package not found`, `404 Not Found`, `ERESOLVE`, `pip install failed` | Auto-pin dependency or add `--legacy-peer-deps` |
| `ASSERTION_FAILURE`| `AssertionError`, `Expected 200 received 500`, `FAIL [test_auth]` | Generate test diagnostic and point to regression commit |
| `BUILD_SYNTAX_ERROR`| `TypeScript error TS2304`, `SyntaxError`, `Cannot find module` | Fix import path or compiler config |
| `INFRASTRUCTURE_OOM`| `exit code 137`, `OOMKilled`, `JavaScript heap out of memory` | Increase Node memory: `--max-old-space-size=4096` |
