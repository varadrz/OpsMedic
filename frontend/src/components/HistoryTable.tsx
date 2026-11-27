"use client";

interface HistoryItem {
    id: number;
    prediction: string;
    confidence: number;
    timestamp: string;
    root_cause?: string;
    suggested_fix?: string;
    terminal_command?: string;
    remediation_status?: string;
    github_pr_url?: string;
}

interface HistoryTableProps {
    history: HistoryItem[];
}

export default function HistoryTable({ history }: HistoryTableProps) {
    const formatDateIST = (ts: string) => {
        try {
            const d = new Date(ts);
            return d.toLocaleDateString("en-IN", {
                timeZone: "Asia/Kolkata",
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
        } catch {
            return ts;
        }
    };

    const formatTimeIST = (ts: string) => {
        try {
            const d = new Date(ts);
            return d.toLocaleTimeString("en-IN", {
                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true
            }) + " IST";
        } catch {
            return ts;
        }
    };

    const getCategoryBadge = (prediction: string) => {
        const p = prediction.toLowerCase();
        if (p.includes("safe") || p.includes("healthy")) {
            return {
                label: "🛡️ Healthy",
                style: "bg-emerald-50 text-emerald-700 border-emerald-200"
            };
        }
        if (p.includes("dependency")) {
            return {
                label: "📦 Dependency",
                style: "bg-amber-50 text-amber-700 border-amber-200"
            };
        }
        if (p.includes("timeout")) {
            return {
                label: "⏱️ Timeout",
                style: "bg-rose-50 text-rose-700 border-rose-200"
            };
        }
        if (p.includes("assertion")) {
            return {
                label: "💥 Assertion",
                style: "bg-purple-50 text-purple-700 border-purple-200"
            };
        }
        if (p.includes("oom") || p.includes("137")) {
            return {
                label: "⚡ OOM Killed",
                style: "bg-cyan-50 text-cyan-700 border-cyan-200"
            };
        }
        return {
            label: `⚠️ ${prediction}`,
            style: "bg-indigo-50 text-indigo-700 border-indigo-200"
        };
    };

    return (
        <div className="w-full">
            <div className="max-h-[520px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50/90 border-b border-slate-200 sticky top-0 backdrop-blur-sm z-10">
                        <tr>
                            <th className="px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                Timestamp (IST)
                            </th>
                            <th className="px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                Classification
                            </th>
                            <th className="px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                Root Cause & Suggested Solution
                            </th>
                            <th className="px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right">
                                Confidence
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {history.map((item: HistoryItem) => {
                            const isSafe =
                                item.prediction.toLowerCase().includes("safe") ||
                                item.prediction.toLowerCase().includes("healthy");
                            const badge = getCategoryBadge(item.prediction);

                            return (
                                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="px-5 py-3.5 whitespace-nowrap">
                                        <p className="text-xs font-semibold text-slate-900">
                                            {formatDateIST(item.timestamp)}
                                        </p>
                                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                                            {formatTimeIST(item.timestamp)}
                                        </p>
                                    </td>
                                    <td className="px-5 py-3.5 whitespace-nowrap">
                                        <div className="flex flex-col space-y-1 items-start">
                                            <span
                                                className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${badge.style}`}
                                            >
                                                {badge.label}
                                            </span>
                                            {item.github_pr_url && (
                                                <a
                                                    href={item.github_pr_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-[10px] text-emerald-600 font-bold hover:underline"
                                                >
                                                    View PR ↗
                                                </a>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5 max-w-xs">
                                        {item.root_cause ? (
                                            <div className="space-y-1">
                                                <p className="text-xs font-medium text-slate-700 line-clamp-1">
                                                    {item.root_cause}
                                                </p>
                                                {item.terminal_command && (
                                                    <code className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 inline-block truncate max-w-full">
                                                        $ {item.terminal_command}
                                                    </code>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-slate-400 italic">
                                                {isSafe ? "Nominal pipeline run" : "Historical record"}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                        <div className="inline-flex items-center space-x-1.5">
                                            <span className="text-xs font-bold text-slate-800">
                                                {Math.round(item.confidence * 100)}%
                                            </span>
                                            <span
                                                className={`w-2 h-2 rounded-full ${
                                                    isSafe ? "bg-emerald-500" : "bg-indigo-500"
                                                }`}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {history.length === 0 && (
                    <div className="p-16 text-center text-slate-400 font-medium text-xs bg-white">
                        No audit records found yet. Run an analysis above to start tracking.
                    </div>
                )}
            </div>
        </div>
    );
}
