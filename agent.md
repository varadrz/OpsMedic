# 🤖 OpsMedic — Multi-Agent Architecture (`agent.md`)

This document defines the specialized agentic roles within the OpsMedic ecosystem, their responsibilities, operational boundaries, inputs, and outputs.

```
       [Raw CI/CD Logs / GitHub Webhook]
                       │
                       ▼
       ┌───────────────────────────────┐
       │     1. Log Parser Agent       │
       │    (Noise Stripper/Slicer)    │
       └───────────────┬───────────────┘
                       │ Sanitized Context & Features
                       ▼
       ┌───────────────────────────────┐
       │     2. Classifier Agent       │
       │   (Random Forest Inference)   │
       └───────────────┬───────────────┘
                       │ Class: 'Dependency', Confidence: 0.94
                       ▼
       ┌───────────────────────────────┐
       │   3. Gemini Diagnostic Agent  │
       │    (Root Cause & Reasoning)   │
       └───────────────┬───────────────┘
                       │ Concise Explanation & Fix Command
                       ▼
       ┌───────────────────────────────┐
       │ 4. Remediation & Patch Agent  │
       │  (Self-Healing PR Generator)  │
       └───────────────┬───────────────┘
                       │
       ┌───────────────┴───────────────┐
       ▼                               ▼
[Interactive UI Dashboard]   [GitHub Bot PR Comment]
```

---

## Agent Specification Table

| Agent | Technology | Responsibility | Execution Time | Cost |
| :--- | :--- | :--- | :--- | :--- |
| **1. Log Parser Agent** | Python / Regex / AST | Strips timestamps, ANSI color codes, and isolates the critical error window (last 200 lines around error signals). | < 10 ms | $0.00 |
| **2. Classifier Agent** | `scikit-learn` / `joblib` | Extracts TF-IDF vectors and tabular features (`has_stack_trace`, `is_timeout`, `exit_code`). Assigns failure taxonomy. | < 25 ms | $0.00 |
| **3. Gemini Diagnostic Agent** | Google Gemini 1.5/2.0 Flash | Takes the sanitized error window + predicted label. Synthesizes a 2-sentence developer explanation and bash remediation command. | ~800 ms | $0.00 (Free Tier) |
| **4. Remediation & Patch Agent** | `PyGithub` / Git AST | Generates a unified diff patch (`.patch` file) or triggers GitHub API to branch, commit fix, and open a Pull Request. | ~1200 ms | $0.00 |
| **5. SRE Metrics & Feedback Agent** | SQLAlchemy / SQLite | Records MTTR statistics, classification accuracy metrics, and flags low-confidence predictions to the retraining buffer. | < 5 ms | $0.00 |

---

## Detailed Agent Profiles

### 1. Log Parser Agent (`agents/parser.py`)
* **Role:** Pre-processor and context reducer.
* **Input:** Raw stdout/stderr string from CI/CD runners (up to 50,000 lines).
* **Processing Logic:**
  * Strips ANSI escape sequences (e.g. `\x1b[31m`).
  * Scans backwards from the bottom of the log to detect error anchors (`FATAL:`, `Error:`, `Exception in thread`, `exit code 137`, `FAIL:`).
  * Truncates log to an optimized **window of 50 lines before and 20 lines after** the failure trigger.
* **Output:**
  * Clean, compact failure snippet (< 2 KB).
  * Tabular heuristic flags (`has_stack_trace`, `is_timeout`, `exit_code`, `is_dependency_error`).

---

### 2. Classifier Agent (`backend/engine.py`)
* **Role:** High-speed deterministic classifier.
* **Input:** Feature dictionary + TF-IDF matrix from the sanitized log snippet.
* **Processing Logic:**
  * Runs pre-trained Random Forest Classifier ensemble.
  * Calculates class probabilities across 5 core failure classes:
    * `TIMEOUT` (Job exceeded time limit, hang, deadlocks)
    * `DEPENDENCY_ERROR` (Missing package, npm 404, pip wheel compilation)
    * `ASSERTION_FAILURE` (Unit test failed, regression, assertion error)
    * `BUILD_SYNTAX_ERROR` (TypeScript/Linting error, compile issue)
    * `INFRASTRUCTURE_OOM` (Out of memory, Docker container killed, code 137)
* **Output:**
  * `prediction`: String category
  * `confidence`: Float between `0.0` and `1.0`
  * `top_keywords`: Top 5 predictive TF-IDF tokens

---

### 3. Gemini Diagnostic Agent (`backend/ai_engine.py`)
* **Role:** Contextual reasoner and plain-language explainer.
* **Model:** `gemini-1.5-flash` or `gemini-2.0-flash` (via official `google-genai` SDK).
* **Prompt Contract:**
  * Strict JSON response format with schema:
    ```json
    {
      "root_cause": "The build failed because package 'bcrypt' could not compile due to missing gcc build tools.",
      "suggested_fix": "Add 'build-essential' or python headers to the workflow runner environment.",
      "terminal_command": "sudo apt-get install -y build-essential python3-dev",
      "can_auto_remediate": true
    }
    ```
* **Guardrails:** Max tokens capped at 300 to maintain blazing-fast responses and zero latency lag.

---

### 4. Remediation & Patch Agent (`backend/remediation.py`)
* **Role:** Autonomous Git repair engineer.
* **Input:** Failure category, affected file path, suggested fix payload.
* **Capabilities:**
  * **Package Resolution:** If `package.json` or `requirements.txt` is missing a dependency, appends the version-pinned package.
  * **Workflow Tuning:** If timeout occurred, bumps `.github/workflows/*.yml` timeout threshold.
  * **Git Operations:** Uses `PyGithub` to:
    1. Create a branch: `opsmedic/fix-build-<run_id>`
    2. Commit the patch with message: `fix(ci): automated remediation by OpsMedic`
    3. Open a Pull Request referencing the failed run.

---

### 5. SRE Metrics & Feedback Agent (`backend/telemetry.py`)
* **Role:** Observability monitor and model trainer.
* **Telemetry Tracked:**
  * Total analysis count.
  * Average confidence score distribution.
  * Most frequent failure causes (e.g. 42% Dependency, 28% Timeout).
  * Retraining Queue: When a human corrects a prediction via the UI, this agent stages the log into `seed_data.py` and triggers re-training.
