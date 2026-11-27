"use client";

import { useState } from "react";

interface PatchInfo {
    patch_diff: string;
    commit_message: string;
    target_file: string;
    command: string;
}

interface DiagnosisInfo {
    root_cause: string;
    suggested_fix: string;
    terminal_command: string;
    can_auto_remediate?: boolean;
    patch_hint?: string;
}

interface RemediationCardProps {
    prediction?: string;
    diagnosis?: DiagnosisInfo | null;
    patch?: PatchInfo | null;
    recordId?: number;
    initialRepoName?: string;
    apiBase: string;
    onPrCreated?: (prUrl: string) => void;
}

export default function RemediationCard({
    prediction,
    diagnosis,
    patch,
    recordId,
    initialRepoName = "",
    apiBase,
    onPrCreated,
}: RemediationCardProps) {
    const [copied, setCopied] = useState(false);
    const [showDiff, setShowDiff] = useState(false);
    const [showPrModal, setShowPrModal] = useState(false);
    const [repoName, setRepoName] = useState(initialRepoName);
    const [githubToken, setGithubToken] = useState("");
    const [prLoading, setPrLoading] = useState(false);
    const [prResult, setPrResult] = useState<{ url?: string; error?: string } | null>(null);

    const commandToRun = diagnosis?.terminal_command || patch?.command || "git status";

    const handleCopy = () => {
        navigator.clipboard.writeText(commandToRun);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
    };

    const handleCreatePr = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!repoName.trim() || !patch) return;
        setPrLoading(true);
        setPrResult(null);

        try {
            const res = await fetch(`${apiBase}/remediate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    repo_name: repoName.trim(),
                    github_token: githubToken.trim(),
                    patch_info: patch,
                    record_id: recordId,
                }),
            });

            const data = await res.json();
            if (res.ok && data.status === "success") {
                setPrResult({ url: data.pr_url });
                if (onPrCreated) onPrCreated(data.pr_url);
            } else {
                setPrResult({ error: data.message || "Failed to create PR" });
            }
        } catch (err) {
            const errMsg = err instanceof Error ? err.message : "Network error";
            setPrResult({ error: errMsg });
        } finally {
            setPrLoading(false);
        }
    };

    return (
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-xl p-5 shadow-lg border border-indigo-900/60 space-y-4 animate-in fade-in transition-all">
            {/* Header Badge */}
            <div className="flex justify-between items-center pb-2 border-b border-indigo-800/40">
                <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                        Autonomous Remediation Agent
                    </span>
                    {prediction && (
                        <span className="text-[10px] bg-indigo-500/30 px-2 py-0.5 rounded text-indigo-200 font-mono">
                            {prediction}
                        </span>
                    )}
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                    Self-Healing Tier
                </span>
            </div>

            {/* Root Cause & Fix Explanation */}
            {diagnosis && (
                <div className="space-y-2 text-xs">
                    <div>
                        <span className="text-indigo-400 font-semibold uppercase tracking-wider text-[10px] block">
                            Identified Root Cause:
                        </span>
                        <p className="text-slate-200 font-medium leading-relaxed mt-0.5">
                            {diagnosis.root_cause}
                        </p>
                    </div>

                    <div>
                        <span className="text-emerald-400 font-semibold uppercase tracking-wider text-[10px] block">
                            Recommended Solution:
                        </span>
                        <p className="text-slate-300 font-medium leading-relaxed mt-0.5">
                            {diagnosis.suggested_fix}
                        </p>
                    </div>
                </div>
            )}

            {/* Quick Terminal Command Box */}
            <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                    <span>EXECUTE IN REPO ROOT:</span>
                    <span>1-Click Patch</span>
                </div>
                <div className="relative flex items-center bg-black/60 rounded-lg p-2.5 border border-indigo-500/30 font-mono text-xs">
                    <span className="text-emerald-400 select-none mr-2">$</span>
                    <code className="text-indigo-200 flex-1 overflow-x-auto whitespace-nowrap text-xs">
                        {commandToRun}
                    </code>
                    <button
                        onClick={handleCopy}
                        className={`ml-3 px-3 py-1 rounded text-[11px] font-bold transition-all ${
                            copied
                                ? "bg-emerald-500 text-slate-900"
                                : "bg-indigo-600 hover:bg-indigo-500 text-white"
                        }`}
                    >
                        {copied ? "Copied!" : "Copy"}
                    </button>
                </div>
            </div>

            {/* Action Bar */}
            <div className="pt-2 flex flex-wrap gap-2 items-center justify-between">
                {patch && (
                    <button
                        onClick={() => setShowDiff(!showDiff)}
                        className="text-xs text-indigo-300 hover:text-white underline underline-offset-4 font-mono transition-colors"
                    >
                        {showDiff ? "Hide Patch Diff ▲" : "View Unified Patch Diff ▼"}
                    </button>
                )}

                <button
                    onClick={() => setShowPrModal(true)}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-md transition-all flex items-center space-x-1.5"
                >
                    <span>🚀</span>
                    <span>Open Remediation PR</span>
                </button>
            </div>

            {/* Collapsible Unified Diff Preview */}
            {showDiff && patch && (
                <div className="mt-3 bg-black/70 rounded-lg p-3 border border-slate-700 font-mono text-[11px] overflow-x-auto max-h-48 text-slate-300">
                    <p className="text-indigo-400 font-semibold mb-1">Target: {patch.target_file}</p>
                    <pre className="text-xs leading-tight whitespace-pre-wrap">{patch.patch_diff}</pre>
                </div>
            )}

            {/* Modal for GitHub PR Dispatch */}
            {showPrModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                    <div className="bg-slate-900 border border-slate-700 text-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                                <span>🛠️</span>
                                <span>Dispatch Self-Healing Pull Request</span>
                            </h3>
                            <button
                                onClick={() => setShowPrModal(false)}
                                className="text-slate-400 hover:text-white text-sm"
                            >
                                ✕
                            </button>
                        </div>

                        <p className="text-xs text-slate-400">
                            OpsMedic will create a branch and open a PR with the automated fix directly on your GitHub repository.
                        </p>

                        <form onSubmit={handleCreatePr} className="space-y-3">
                            <div>
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                                    Target Repository (owner/repo)
                                </label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs text-white outline-none focus:border-indigo-500 font-mono"
                                    placeholder="e.g. facebook/react"
                                    value={repoName}
                                    onChange={(e) => setRepoName(e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                                    GitHub Personal Access Token (repo scope)
                                </label>
                                <input
                                    type="password"
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs text-white outline-none focus:border-indigo-500 font-mono"
                                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                                    value={githubToken}
                                    onChange={(e) => setGithubToken(e.target.value)}
                                    required
                                />
                            </div>

                            {prResult?.url && (
                                <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded text-xs text-emerald-300">
                                    🎉 Pull Request created successfully!{" "}
                                    <a
                                        href={prResult.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="underline font-bold text-white block mt-1"
                                    >
                                        View PR on GitHub →
                                    </a>
                                </div>
                            )}

                            {prResult?.error && (
                                <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded text-xs text-rose-300">
                                    ❌ {prResult.error}
                                </div>
                            )}

                            <div className="flex justify-end space-x-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowPrModal(false)}
                                    className="px-3 py-1.5 rounded text-xs text-slate-400 hover:text-white"
                                >
                                    Close
                                </button>
                                <button
                                    type="submit"
                                    disabled={prLoading || !repoName.trim()}
                                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded shadow transition-all flex items-center space-x-1.5"
                                >
                                    {prLoading ? (
                                        <span>Dispatching PR...</span>
                                    ) : (
                                        <span>Create PR Now</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
