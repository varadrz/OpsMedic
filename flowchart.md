# 📊 OpsMedic — System Flowcharts & Sequence Workflows (`flowchart.md`)

This document visualizes the complete execution pipelines of OpsMedic using Mermaid diagrams.

---

## 1. End-to-End Hybrid 2-Tier Diagnostic Pipeline

This flowchart illustrates how a massive 50,000-line log is compressed in Tier 1 before invoking the Tier 2 Gemini reasoner.

```mermaid
flowchart TD
    A["Raw CI/CD Log (Up to 50,000 Lines / 5 MB)"] --> B["Log Parser Agent"]
    
    subgraph S1["Tier 1: Ultra-Fast Deterministic Layer (<35ms, $0.00)"]
        B --> C["Strip ANSI & Timestamps"]
        C --> D["Backward Scan for Error Anchors ('FAIL', 'exit code', 'Error')"]
        D --> E["Extract 50-Line Error Window"]
        E --> F["Regex Feature Extraction ('has_stack_trace', 'is_timeout')"]
        E --> G["TF-IDF Vectorization"]
        F & G --> H["Random Forest Classifier"]
        H --> I{"Confidence >= 0.60?"}
    end

    subgraph S2["Tier 2: Generative Reasoning Layer (~800ms, Free Tier)"]
        I -- "Yes (High Confidence)" --> J["Pass Sanitized Snippet + Class to Gemini API"]
        I -- "No (Anomaly / Zero-Day Error)" --> K["Escalate Raw Failure Window to Gemini Zero-Shot"]
        J & K --> L["Gemini 1.5/2.0 Flash Synthesis"]
        L --> M["Structured JSON Output: Root Cause + Fix Command"]
    end

    subgraph S3["Tier 3: Autonomous Remediation & Persistence"]
        M --> N["Save Audit Record to SQLite ('opsmedic.db')"]
        M --> O["Render Interactive Remediation Card in Dashboard"]
        O --> P{"User clicks 'Create Fix PR'?"}
        P -- "Yes" --> Q["Remediation Agent: Open Git Branch & Create Pull Request"]
        P -- "No" --> R["Developer copies bash fix command directly"]
    end
```

---

## 2. GitHub Webhook / Bot Execution Lifecycle

This sequence diagram depicts what happens when a developer pushes code and a GitHub Action fails.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant GH as GitHub Actions Runner
    participant OM as OpsMedic Webhook / API
    participant ML as Tier 1: Random Forest
    participant AI as Tier 2: Gemini 1.5 Flash
    participant DB as SQLite / Postgres

    Dev->>GH: git push origin feature/auth
    GH->>GH: Run build & test workflows (Failure!)
    GH->>OM: Webhook Event: workflow_run.completed (conclusion = failure)
    
    OM->>GH: Fetch raw runner job logs via Octokit
    OM->>ML: Pass raw log to Log Parser & FeatureExtractor
    ML-->>OM: Return Failure Class: 'DEPENDENCY_ERROR' (96% confidence)
    
    OM->>AI: Send 25-line error snippet + class label
    AI-->>OM: Return JSON: {root_cause, suggested_fix, terminal_command}
    
    OM->>DB: Insert record into analysis_history table
    OM->>GH: Post automated comment on failed PR with fix recommendation
    
    opt Developer auto-merges
        OM->>GH: Open remediation branch 'opsmedic/fix-build' with patch
        Dev->>GH: Review & Merge OpsMedic PR
    end
```

---

## 3. Feedback Loop & Model Retraining Flow

How user corrections improve the underlying ML model over time without breaking production:

```mermaid
flowchart LR
    A["User Reviews Log Diagnosis"] --> B{"Prediction Accurate?"}
    B -- "Yes" --> C["Store with status: VERIFIED"]
    B -- "No" --> D["User selects correct label in UI"]
    D --> E["Append to TrainingData buffer"]
    E --> F["Trigger POST /train endpoint"]
    F --> G["Merge seed_data + user feedback"]
    G --> H["Train Test Split & Cross-Validation"]
    H --> I["Evaluate Accuracy Score"]
    I --> J["Save new 'model.joblib' & 'vectorizer.joblib'"]
    J --> K["Live Model Reload (Zero Downtime)"]
```
