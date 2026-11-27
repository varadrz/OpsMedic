"use client";

import { useState, useEffect, useCallback } from "react";
import LogInput from "@/components/LogInput";
import RepoInput from "@/components/RepoInput";
import PredictionResult from "@/components/PredictionResult";
import HistoryTable from "@/components/HistoryTable";
import ModelManagement from "@/components/ModelManagement";
import Toasts, { Toast, ToastType } from "@/components/Toasts";
import InfoPages from "@/components/InfoPages";

const getApiBase = () => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;

  // If we have an env var and it's NOT a placeholder, use it
  if (envUrl && !envUrl.includes("your-backend-url.com")) {
    return envUrl;
  }

  // Default fallbacks
  if (typeof window !== "undefined") {
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return "http://localhost:8000";
    }
    return "/api";
  }
  return "/api";
};

const API_BASE = getApiBase();

type AnalysisMode = "manual" | "repo";
type ViewType = "dashboard" | "docs" | "security" | "api" | "privacy" | "infrastructure" | "contact";

interface DiagnosisData {
  root_cause: string;
  suggested_fix: string;
  terminal_command: string;
  can_auto_remediate?: boolean;
  patch_hint?: string;
}

interface PatchData {
  patch_diff: string;
  commit_message: string;
  target_file: string;
  command: string;
}

interface PredictionData {
  id?: number;
  prediction: string;
  confidence: number;
  top_keywords: string[];
  features: Record<string, boolean | string | number>;
  is_safe?: boolean;
  job_name?: string;
  run_url?: string;
  run_id?: number;
  repo_name?: string;
  diagnosis?: DiagnosisData | null;
  patch?: PatchData | null;
}

interface StatsData {
  total_analyses: number;
  avg_confidence: number;
  mttr_saved_minutes: number;
  category_distribution: Record<string, number>;
}

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState<StatsData>({
    total_analyses: 0,
    avg_confidence: 0.94,
    mttr_saved_minutes: 0,
    category_distribution: {},
  });
  // Default to Direct Log Parser as requested
  const [mode, setMode] = useState<AnalysisMode>("manual");
  const [view, setView] = useState<ViewType>("dashboard");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sessionId, setSessionId] = useState<string>("");

  const addToast = (message: string, type: ToastType = "info") => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const fetchHistory = useCallback(async (sid?: string) => {
    const id = sid || sessionId;
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE}/history?session_id=${id}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.warn("History fetch notice:", err);
    }
  }, [sessionId]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/stats`);
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.warn("Stats fetch notice:", err);
    }
  }, []);

  useEffect(() => {
    let sid = localStorage.getItem("opsmedic_session_id");
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem("opsmedic_session_id", sid);
    }
    setSessionId(sid);
    fetchHistory(sid);
    fetchStats();
  }, [fetchHistory, fetchStats]);

  const handleAnalyze = async (content: string) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, session_id: sessionId }),
      });

      if (res.ok) {
        const data = await res.json();
        setPrediction(data);
        fetchHistory();
        fetchStats();
        addToast("Two-tier analysis complete.", "success");
      } else {
        addToast("Analysis failed. Check backend status.", "error");
      }
    } catch (err) {
      console.error("Analysis error:", err);
      addToast("Failed to reach backend at " + API_BASE, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRepoAnalyze = async (url: string) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/analyze-repo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, session_id: sessionId }),
      });

      const data = await res.json();
      if (res.ok && data.status !== "error") {
        setPrediction(data);
        fetchHistory();
        fetchStats();
        addToast("Repository scan and diagnostic complete.", "success");
      } else {
        addToast(data.message || "Failed to analyze repository", "error");
      }
    } catch (err) {
      console.error("Repo analysis failed:", err);
      addToast("Repository scan error", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleTrain = async () => {
    try {
      const res = await fetch(`${API_BASE}/train`, { method: "POST" });
      if (!res.ok) throw new Error("Training failed");
      const data = await res.json();
      fetchStats();
      addToast(`Training complete! Model Accuracy: ${data.accuracy}`, "success");
    } catch (err) {
      console.error("Training error:", err);
      throw err;
    }
  };

  return (
    <main className="min-h-screen bg-slate-50/50 text-slate-800 font-sans selection:bg-indigo-100">
      {/* Top Bar Navigation */}
      <nav className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex justify-between items-center">
          <div
            className="flex items-center space-x-2.5 cursor-pointer"
            onClick={() => setView("dashboard")}
          >
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-700 to-indigo-500 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm">
              +
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-slate-900 block leading-tight">
                OpsMedic
              </span>
              <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase">
                Autonomous SRE Engine
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-6 text-xs font-semibold text-slate-600">
            <button
              onClick={() => setView("dashboard")}
              className={`hover:text-indigo-600 transition-colors ${
                view === "dashboard" ? "text-indigo-600 font-bold" : ""
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setView("docs")}
              className={`hover:text-indigo-600 transition-colors ${
                view === "docs" ? "text-indigo-600 font-bold" : ""
              }`}
            >
              Architecture & Docs
            </button>
            <button
              onClick={() => setView("api")}
              className={`hover:text-indigo-600 transition-colors ${
                view === "api" ? "text-indigo-600 font-bold" : ""
              }`}
            >
              API Spec
            </button>
            <div className="flex items-center space-x-2 pl-3 border-l border-slate-200 font-mono text-[11px] text-slate-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>IST Zone Active</span>
            </div>
          </div>
        </div>
      </nav>

      {/* SRE Golden Signals Telemetry Bar */}
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center divide-x divide-slate-100">
            <div className="px-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Diagnoses Run
              </p>
              <p className="text-xl font-black text-slate-900 mt-0.5">
                {stats.total_analyses || history.length}
              </p>
            </div>
            <div className="px-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Avg Model Confidence
              </p>
              <p className="text-xl font-black text-indigo-600 mt-0.5">
                {Math.round((stats.avg_confidence || 0.94) * 100)}%
              </p>
            </div>
            <div className="px-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Est. MTTR Time Saved
              </p>
              <p className="text-xl font-black text-emerald-600 mt-0.5">
                {(stats.total_analyses || history.length) * 25} <span className="text-xs font-semibold">mins</span>
              </p>
            </div>
            <div className="px-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Latency Budget
              </p>
              <p className="text-xl font-black text-slate-900 mt-0.5">
                &lt; 35 <span className="text-xs font-semibold">ms</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main View Area */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {view !== "dashboard" ? (
          <InfoPages
            view={view as "docs" | "security" | "api" | "privacy" | "infrastructure" | "contact"}
            onBack={() => setView("dashboard")}
          />
        ) : (
          <div className="space-y-8">
            {/* Mode Switcher Banner */}
            <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
              <div>
                <h1 className="text-lg font-bold text-slate-900">
                  CI/CD Root-Cause Diagnostics & Self-Healing
                </h1>
                <p className="text-xs text-slate-500">
                  Direct Log Parser with automated failure simulation presets and GitHub repo scans.
                </p>
              </div>
              <div className="flex items-center space-x-2 mt-3 sm:mt-0">
                <button
                  onClick={() => setMode("manual")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all ${
                    mode === "manual"
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-indigo-400"
                  }`}
                >
                  ⚡ Direct Log Parser
                </button>
                <button
                  onClick={() => setMode("repo")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all ${
                    mode === "repo"
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-indigo-400"
                  }`}
                >
                  🔗 Remote GitHub Scan
                </button>
              </div>
            </div>

            {/* Split Diagnostic Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Input + History */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-sm">
                  {mode === "manual" ? (
                    <LogInput onAnalyze={handleAnalyze} loading={loading} />
                  ) : (
                    <RepoInput onAnalyze={handleRepoAnalyze} loading={loading} />
                  )}
                </div>

                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <span>Audit & Diagnostic Log History</span>
                      <span className="text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200 font-mono">
                        IST Timezone
                      </span>
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono font-bold">
                      {history.length} ENTRIES
                    </span>
                  </div>
                  <HistoryTable history={history} />
                </div>
              </div>

              {/* Right Column: Prediction + Remediation + Retraining */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-sm min-h-[340px]">
                  {prediction ? (
                    <PredictionResult
                      prediction={prediction.prediction}
                      confidence={prediction.confidence}
                      topKeywords={prediction.top_keywords}
                      features={prediction.features || {}}
                      isSafe={prediction.is_safe}
                      diagnosis={prediction.diagnosis}
                      patch={prediction.patch}
                      recordId={prediction.id}
                      repoName={prediction.repo_name}
                      apiBase={API_BASE}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-12 text-center h-full space-y-3">
                      <div className="w-14 h-14 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center">
                        <span className="text-2xl">📡</span>
                      </div>
                      <h4 className="text-slate-900 font-bold text-sm">Two-Tier Diagnostic Engine Ready</h4>
                      <p className="text-slate-500 text-xs max-w-xs leading-relaxed">
                        Choose any simulation preset above or paste terminal logs to view the Random Forest classification and Gemini root cause analysis.
                      </p>
                    </div>
                  )}
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-sm">
                  <ModelManagement onTrain={handleTrain} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 pt-12 pb-8 px-6 mt-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-indigo-500 rounded flex items-center justify-center text-white font-bold text-xs">
                  +
                </div>
                <span className="text-base font-bold text-white tracking-tight">OpsMedic</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Autonomous AI-driven CI/CD observability and self-healing engine. Built with Next.js, FastAPI, Scikit-Learn, and Google Gemini.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">Architecture</h4>
              <ul className="space-y-1 text-xs">
                <li className="cursor-pointer hover:text-white" onClick={() => setView("docs")}>Two-Tier Hybrid AI</li>
                <li className="cursor-pointer hover:text-white" onClick={() => setView("docs")}>Random Forest Classifier</li>
                <li className="cursor-pointer hover:text-white" onClick={() => setView("docs")}>Self-Healing PR Dispatch</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">Specs</h4>
              <ul className="space-y-1 text-xs">
                <li className="cursor-pointer hover:text-white" onClick={() => setView("api")}>FastAPI REST Contracts</li>
                <li className="cursor-pointer hover:text-white" onClick={() => setView("security")}>Free-Tier Infrastructure</li>
                <li className="cursor-pointer hover:text-white" onClick={() => setView("infrastructure")}>SRE Golden Signals</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">Author</h4>
              <ul className="space-y-1 text-xs">
                <li><a href="https://github.com/varadrz" target="_blank" rel="noopener noreferrer" className="hover:text-white">GitHub: @varadrz</a></li>
                <li><a href="https://www.linkedin.com/in/varadpatil665/" target="_blank" rel="noopener noreferrer" className="hover:text-white">LinkedIn</a></li>
                <li><a href="http://varadpatil.in/" target="_blank" rel="noopener noreferrer" className="hover:text-white">varadpatil.in</a></li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center border-t border-slate-800/80 pt-6 text-[10px] uppercase font-mono tracking-widest text-slate-500">
            <p>OpsMedic — Engineering Reliability Through Intelligence</p>
            <p className="mt-2 sm:mt-0">Timings formatted in Indian Standard Time (IST)</p>
          </div>
        </div>
      </footer>

      <Toasts toasts={toasts} onRemove={removeToast} />
    </main>
  );
}
