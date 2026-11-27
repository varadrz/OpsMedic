"use client";

import { useState } from "react";

export default function ArchitectureWidget() {
    const [activeTab, setActiveTab] = useState<"abstract" | "problem" | "solution">("abstract");

    return (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Header Tabs */}
            <div className="bg-slate-50 border-b border-slate-200/80 p-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono px-2">
                    Executive Briefing
                </span>
                <div className="flex space-x-1">
                    <button
                        onClick={() => setActiveTab("abstract")}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all ${
                            activeTab === "abstract"
                                ? "bg-indigo-600 text-white shadow-xs"
                                : "text-slate-600 hover:bg-slate-200/60"
                        }`}
                    >
                        Abstract
                    </button>
                    <button
                        onClick={() => setActiveTab("problem")}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all ${
                            activeTab === "problem"
                                ? "bg-rose-600 text-white shadow-xs"
                                : "text-slate-600 hover:bg-slate-200/60"
                        }`}
                    >
                        Problem
                    </button>
                    <button
                        onClick={() => setActiveTab("solution")}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all ${
                            activeTab === "solution"
                                ? "bg-emerald-600 text-white shadow-xs"
                                : "text-slate-600 hover:bg-slate-200/60"
                        }`}
                    >
                        Solution
                    </button>
                </div>
            </div>

            {/* Content Body */}
            <div className="p-4 text-xs leading-relaxed">
                {activeTab === "abstract" && (
                    <div className="space-y-2 animate-in fade-in duration-300">
                        <div className="flex items-center space-x-1.5 text-indigo-700 font-bold">
                            <span>📄</span>
                            <span>Project Abstract</span>
                        </div>
                        <p className="text-slate-600 text-[11px] leading-relaxed">
                            <strong>OpsMedic</strong> is an autonomous DevOps observability and self-healing platform engineered to bridge the diagnostic gap in CI/CD pipelines. It introduces a <strong>Two-Tier Hybrid Architecture</strong> pairing an ultra-fast deterministic ML classifier (Scikit-Learn Random Forest, &lt;35ms) with a zero-shot generative reasoner (Google Gemini Flash) to transform massive 50,000-line build dumps into instant root causes and automated GitHub Pull Request patches.
                        </p>
                        <div className="pt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
                            <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100">
                                ⚡ &lt;35ms Latency
                            </span>
                            <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-100">
                                💸 100% Free-Tier
                            </span>
                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                                🕒 IST Timezone
                            </span>
                        </div>
                    </div>
                )}

                {activeTab === "problem" && (
                    <div className="space-y-2 animate-in fade-in duration-300">
                        <div className="flex items-center space-x-1.5 text-rose-700 font-bold">
                            <span>❌</span>
                            <span>The CI/CD Observability Problem</span>
                        </div>
                        <ul className="text-slate-600 text-[11px] space-y-1.5 list-disc pl-4">
                            <li>
                                <strong>Log Noise:</strong> Build logs frequently stretch past 50,000 lines (5+ MB), 99% of which are downloading spinners and debug traces.
                            </li>
                            <li>
                                <strong>High MTTR:</strong> Engineers spend 45+ minutes copying stack traces and scouring StackOverflow.
                            </li>
                            <li>
                                <strong>Naive LLM Dumping:</strong> Sending 5 MB logs straight to LLMs burns token budgets, causes cold starts, and triggers hallucinations.
                            </li>
                        </ul>
                    </div>
                )}

                {activeTab === "solution" && (
                    <div className="space-y-2 animate-in fade-in duration-300">
                        <div className="flex items-center space-x-1.5 text-emerald-700 font-bold">
                            <span>✅</span>
                            <span>The OpsMedic Solution</span>
                        </div>
                        <ul className="text-slate-600 text-[11px] space-y-1.5 list-disc pl-4">
                            <li>
                                <strong>Tier 1 AST Filter:</strong> Slices 50k lines down to the exact 20-line failure signature in &lt;10ms.
                            </li>
                            <li>
                                <strong>High-Precision ML:</strong> Categorizes errors across 5 core failure classes in &lt;25ms with Random Forest.
                            </li>
                            <li>
                                <strong>Generative Reasoning:</strong> Passes only sanitized context to Gemini Flash for zero-hallucination terminal fixes.
                            </li>
                            <li>
                                <strong>Self-Healing:</strong> 1-Click dispatch opens automated GitHub PRs with unified <code className="bg-slate-100 px-1 rounded text-emerald-800">.patch</code> diffs.
                            </li>
                        </ul>
                    </div>
                )}
            </div>

            {/* Visual Step-by-Step Flow */}
            <div className="bg-slate-900 text-white p-3 border-t border-slate-800">
                <p className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 mb-2">
                    How To Use (3-Step Execution):
                </p>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                    <div className="bg-slate-800 p-2 rounded border border-slate-700">
                        <span className="block text-indigo-300 font-bold">1. Select Preset</span>
                        <span className="text-[9px] text-slate-400">Click chip or paste log</span>
                    </div>
                    <div className="bg-slate-800 p-2 rounded border border-slate-700">
                        <span className="block text-emerald-300 font-bold">2. Diagnose</span>
                        <span className="text-[9px] text-slate-400">&lt;35ms ML + Gemini</span>
                    </div>
                    <div className="bg-slate-800 p-2 rounded border border-slate-700">
                        <span className="block text-amber-300 font-bold">3. Auto-Heal</span>
                        <span className="text-[9px] text-slate-400">Copy fix or 1-Click PR</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
