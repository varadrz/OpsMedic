"use client";

import RemediationCard from "./RemediationCard";

interface DiagnosisInfo {
    root_cause: string;
    suggested_fix: string;
    terminal_command: string;
    can_auto_remediate?: boolean;
    patch_hint?: string;
}

interface PatchInfo {
    patch_diff: string;
    commit_message: string;
    target_file: string;
    command: string;
}

interface PredictionResultProps {
    prediction: string;
    confidence: number;
    topKeywords: string[];
    features: Record<string, boolean | string | number>;
    isSafe?: boolean;
    diagnosis?: DiagnosisInfo | null;
    patch?: PatchInfo | null;
    recordId?: number;
    repoName?: string;
    apiBase?: string;
}

export default function PredictionResult({
    prediction,
    confidence,
    topKeywords,
    features,
    isSafe,
    diagnosis,
    patch,
    recordId,
    repoName,
    apiBase = "http://localhost:8000",
}: PredictionResultProps) {
    const confidencePercent = Math.round(confidence * 100);

    const getCategoryDetails = (cat: string) => {
        const c = cat.toLowerCase();
        if (c.includes("safe") || c.includes("healthy")) {
            return {
                title: "All Checks Nominal",
                icon: "🛡️",
                border: "border-emerald-300",
                bg: "bg-emerald-50 text-emerald-800",
                desc: "No critical build regressions or runtime failures detected."
            };
        }
        if (c.includes("dependency")) {
            return {
                title: "Dependency Resolution Failure",
                icon: "📦",
                border: "border-amber-300",
                bg: "bg-amber-50 text-amber-900",
                desc: "Package registry mismatch, lockfile drift, or incompatible peer dependencies."
            };
        }
        if (c.includes("timeout")) {
            return {
                title: "Runner Execution Timeout",
                icon: "⏱️",
                border: "border-rose-300",
                bg: "bg-rose-50 text-rose-900",
                desc: "CI worker thread exceeded maximum wall-clock timeout allocation."
            };
        }
        if (c.includes("assertion")) {
            return {
                title: "Test Assertion Failure",
                icon: "💥",
                border: "border-purple-300",
                bg: "bg-purple-50 text-purple-900",
                desc: "One or more automated verification unit/integration tests failed."
            };
        }
        if (c.includes("oom") || c.includes("137")) {
            return {
                title: "Out Of Memory (Exit 137)",
                icon: "⚡",
                border: "border-cyan-300",
                bg: "bg-cyan-50 text-cyan-900",
                desc: "Operating system kernel killed container due to memory threshold breach."
            };
        }
        return {
            title: cat,
            icon: "🔨",
            border: "border-indigo-300",
            bg: "bg-indigo-50 text-indigo-900",
            desc: "Compilation, syntax, or environment initialization failure."
        };
    };

    const catDetails = getCategoryDetails(prediction);

    return (
        <div className="space-y-5 animate-in fade-in transition-all duration-500">
            {/* Visual Classification Banner */}
            <div className={`p-4 rounded-xl border ${catDetails.border} ${catDetails.bg} flex items-start justify-between shadow-xs`}>
                <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                        <span className="text-xl">{catDetails.icon}</span>
                        <h3 className="text-sm font-black tracking-tight">{catDetails.title}</h3>
                    </div>
                    <p className="text-xs opacity-90 leading-relaxed font-medium">
                        {catDetails.desc}
                    </p>
                </div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/80 shadow-xs">
                    {confidencePercent}% CONF
                </span>
            </div>

            {/* Visual Confidence Gauge */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                        Model Confidence Meter
                    </span>
                    <span className="font-black text-indigo-600 text-sm">
                        {isSafe ? 100 : confidencePercent}%
                    </span>
                </div>
                
                {/* Visual Progress Bar */}
                <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden p-0.5">
                    <div
                        className={`h-full rounded-full transition-all duration-1000 ${
                            isSafe
                                ? "bg-emerald-500"
                                : confidencePercent > 80
                                ? "bg-gradient-to-r from-indigo-500 to-indigo-600"
                                : "bg-gradient-to-r from-amber-500 to-amber-600"
                        }`}
                        style={{ width: `${isSafe ? 100 : confidencePercent}%` }}
                    />
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                    <span>0% (Random Guess)</span>
                    <span>Threshold: 60%</span>
                    <span>100% (High Certainty)</span>
                </div>
            </div>

            {/* Stable vs Failed View */}
            {isSafe ? (
                <div className="flex flex-col items-center justify-center p-8 bg-emerald-50 rounded-xl border border-emerald-100 text-center space-y-2">
                    <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm border border-emerald-200">
                        <span className="text-xl text-emerald-600 font-bold">✓</span>
                    </div>
                    <h3 className="text-sm font-bold text-emerald-900">All Pipeline Checks Nominal</h3>
                    <p className="text-emerald-700 font-medium text-xs max-w-sm">
                        No recurring failure patterns, compilation crashes, or timeouts detected in this run.
                    </p>
                </div>
            ) : (
                <>
                    {/* Autonomous Remediation Card */}
                    <RemediationCard
                        prediction={prediction}
                        diagnosis={diagnosis}
                        patch={patch}
                        recordId={recordId}
                        initialRepoName={repoName}
                        apiBase={apiBase}
                    />

                    {/* Pattern Markers */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                            <span className="w-1.5 h-3 bg-indigo-600 rounded-sm inline-block" />
                            <span>TF-IDF Pattern Signatures</span>
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                            {topKeywords.map((kw, idx) => (
                                <span
                                    key={idx}
                                    className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-md border border-indigo-100"
                                >
                                    #{kw}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Feature Vector Grid */}
                    <div className="space-y-2 pt-2">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                            <span className="w-1.5 h-3 bg-slate-400 rounded-sm inline-block" />
                            <span>Extracted Heuristic Signals</span>
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                            {Object.entries(features).map(([key, value]) => (
                                <div
                                    key={key}
                                    className={`p-2.5 rounded-lg border transition-all ${
                                        value
                                            ? "bg-slate-50 border-slate-200 shadow-xs"
                                            : "bg-white border-slate-100"
                                    }`}
                                >
                                    <p className="text-[10px] font-bold uppercase tracking-tight text-slate-500 mb-0.5">
                                        {key.replace("is_", "").replace("has_", "").replace("_", " ")}
                                    </p>
                                    <p
                                        className={`text-xs font-bold ${
                                            value ? "text-indigo-600" : "text-slate-300"
                                        }`}
                                    >
                                        {typeof value === "boolean" ? (value ? "TRUE" : "FALSE") : value}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
