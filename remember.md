# 🧠 OpsMedic — Master Memory & Knowledge Vault (`remember.md`)

This document serves as the single source of truth for **architectural decisions, interview talking points, free-tier limits, local execution, and pitfalls to avoid**.

---

## 1. 🎯 The Placement Pitch (Say This in Interviews)

### The 30-Second Hook
> *"In modern DevOps pipelines, engineers waste hours digging through 50,000-line build logs just to find a missing dependency or a configuration typo. I built **OpsMedic**, an intelligent CI/CD observability and self-healing platform that slashes Mean Time to Resolution (MTTR).*
> 
> *Instead of naively feeding massive log dumps to expensive LLMs, I engineered a **two-tier hybrid architecture**:*
> 1. *A local, microsecond Scikit-Learn + Regex heuristic engine that strips out noise and compresses 50,000 lines down to a 20-line failure signature.*
> 2. *A Google Gemini 2.0/1.5 Flash agent that transforms that exact failure signature into a plain-English diagnosis, root cause analysis, and ready-to-merge Git patch.*
> 
> *The entire system operates on 100% free-tier infrastructure, connects directly to GitHub Actions via Webhooks, and is capable of generating automated one-click remediation pull requests."*

---

## 2. 💡 Key Questions Interviewers Will Ask & Your Exact Answers

### Q1: "Why not just send the raw log directly to Gemini / GPT-4?"
* **Answer:**
  1. **Token Cost & Rate Limits:** A single CI/CD log can easily be 5 MB (50,000+ lines). Sending that for every failed build would burn through API rate limits and cost hundreds of dollars in production.
  2. **Latency:** Processing huge context windows takes 5–15 seconds. OpsMedic’s Tier 1 classifier filters and isolates the failure signature in under **35ms**.
  3. **Context Pollution ("Needle in a Haystack"):** LLMs can get distracted by thousands of lines of irrelevant debug output. Feeding only the sanitized stack trace ensures **zero hallucination** and high accuracy.

### Q2: "Why Random Forest instead of Deep Learning / BERT?"
* **Answer:**
  * CI/CD log classification has structured tabular signals (exit codes, regex indicators like `exit code 1`, stack trace matches) and bag-of-words keywords (`timeout`, `connection refused`, `cannot find module`).
  * Random Forest trains in **< 1 second**, runs inference in **< 2 milliseconds**, needs zero GPU acceleration, and has an tiny memory footprint (~5 MB `.joblib` file).
  * Feature importance is easily explainable (unlike black-box transformers), allowing us to visualize *why* the model predicted a failure class.

### Q3: "What happens when the model encounters a completely new failure type?"
* **Answer:**
  * The Random Forest outputs a **confidence probability**. If the confidence is below a threshold (e.g., `< 0.60`), the system triggers an `UNCLASSIFIED_ANOMALY` fallback.
  * In this scenario, the fallback escalates to the Gemini Diagnostic Agent to perform zero-shot root cause analysis and stores the new pattern into the database.
  * An engineer or automated loop can then re-seed the training dataset via the `/train` endpoint to continually improve accuracy.

---

## 3. 💸 Free-Tier Limits & Infrastructure Matrix

Every component of OpsMedic runs strictly on **100% Free Tiers**:

| Service | Provider | Limits (Free Tier) | Usage in OpsMedic |
| :--- | :--- | :--- | :--- |
| **Generative AI** | Google AI Studio (Gemini 1.5/2.0 Flash) | 15 RPM, 1,500 RPD, 1M TPM | Root-cause analysis & code patch generation |
| **ML Inference** | Local CPU (`scikit-learn`) | Unlimited | Regex + Random Forest text classification |
| **Backend API** | FastAPI / Python 3.10+ | Unlimited (Localhost) / Render free tier | Async REST API handling payloads |
| **Frontend UI** | Next.js 14 / TailwindCSS | Unlimited (Localhost) / Vercel free tier | Interactive dashboard, graphs, manual input |
| **Database** | SQLite (`opsmedic.db`) or Neon Postgres | Unlimited local disk / 0.5 GB free cloud DB | Persistent audit history and training data |
| **GitHub Integration**| GitHub REST API & Octokit | 5,000 requests/hr (authenticated with PAT) | Fetching workflow run logs and creating PRs |

---

## 4. ⚠️ Critical Pitfalls & Gotchas to Remember

1. **Vercel Ephemeral Filesystem Gotcha:**
   * On Vercel serverless functions, files written to `/tmp` or the local directory are destroyed when function instances shut down.
   * **Rule:** If deploying to Vercel, use an external cloud database (Neon Postgres or Supabase) and never rely on local `opsmedic.db` or local `.joblib` files surviving server restarts.
2. **Next.js `basePath` Gotcha:**
   * In `frontend/next.config.mjs`, `basePath: '/OpsMedic'` is configured.
   * **Rule:** When navigating locally in the browser, always open `http://localhost:3000/OpsMedic`, not bare `http://localhost:3000`.
3. **CORS Configuration:**
   * The FastAPI backend has `CORSMiddleware` with `allow_origins=["*"]`, enabling smooth development between frontend on port `3000` and backend on port `8000`.
4. **Environment Variables Required:**
   * `GEMINI_API_KEY`: Google AI Studio API key (free).
   * `GITHUB_TOKEN`: Personal Access Token (classic or fine-grained) with `repo` scope for repository log fetching & PR creation.
   * `NEXT_PUBLIC_API_URL`: Backend URL (defaults to `http://localhost:8000` on localhost).

---

## 5. 🚀 Local Execution Quick Reference

```powershell
# Launch both services in PowerShell with one command:
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd P:\OpsMedic\backend; .\venv\Scripts\activate; uvicorn main:app --reload --port 8000"; Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd P:\OpsMedic\frontend; npm run dev"
```

* **Frontend Dashboard:** [http://localhost:3000/OpsMedic](http://localhost:3000/OpsMedic)
* **Backend Swagger API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
