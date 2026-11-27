"use client";

import { useState, useMemo, useRef } from "react";

interface LogInputProps {
    onAnalyze: (content: string) => void;
    loading: boolean;
}

const PRESET_SCENARIOS = [
    {
        id: "dependency",
        title: "Dependency Conflict",
        icon: "📦",
        tag: "NPM / Pip",
        badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
        log: `npm ERR! code ERESOLVE\nnpm ERR! ERESOLVE unable to resolve dependency tree\nnpm ERR!\nnpm ERR! While resolving: frontend@0.1.0\nnpm ERR! Found: react@18.2.0\nnpm ERR! node_modules/react\nnpm ERR!   peer react@"^18.0.0" from react-dom@18.2.0\nnpm ERR! Could not resolve dependency:\nnpm ERR! peer react@"^17.0.0" from legacy-component@1.0.4\nnpm ERR! Fix the upstream dependency conflict, or retry with --legacy-peer-deps`
    },
    {
        id: "timeout",
        title: "Runner Timeout",
        icon: "⏱️",
        tag: "GitHub Actions",
        badgeColor: "bg-rose-100 text-rose-800 border-rose-200",
        log: `##[error]The job running on runner Hosted Agent has exceeded the maximum execution time of 360 minutes.\n##[error]The operation was canceled.\nError: Task timed out after 300.03 seconds.\nProcess finished with exit code 143 (interrupted by signal 15: SIGTERM)\nKilling active child processes...`
    },
    {
        id: "assertion",
        title: "Test Assertion Failed",
        icon: "💥",
        tag: "Jest / PyTest",
        badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
        log: `FAIL src/auth/jwt.test.ts\n  ● Authentication Service › should verify valid signature\n\n    AssertionError: expected '200 OK' but received '401 Unauthorized'\n      at Object.<anonymous> (src/auth/jwt.test.ts:48:19)\n      at Promise.then.completed (node_modules/jest-circus/build/utils.js:333:28)\n\nTests:       1 failed, 14 passed, 15 total\nSnapshots:   0 total\nTime:        3.421 s`
    },
    {
        id: "oom",
        title: "Container OOM (137)",
        icon: "⚡",
        tag: "Docker / Node Heap",
        badgeColor: "bg-cyan-100 text-cyan-800 border-cyan-200",
        log: `<--- Last few GCs --->\n[1420:0x5e2a300]    42100 ms: Mark-sweep (reduce) 4048.2 (4120.0) -> 4047.8 (4120.0) MB\n[1420:0x5e2a300]    42410 ms: Mark-sweep (reduce) 4048.5 (4120.0) -> 4048.0 (4120.0) MB\n\n<--- JS stacktrace --->\nFATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory\nAborted (core dumped)\ncommand terminated with exit code 137`
    },
    {
        id: "syntax",
        title: "Build / TypeScript Error",
        icon: "🔨",
        tag: "Compiler",
        badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200",
        log: `Failed to compile.\n\n./src/app/page.tsx:42:18\nType error: Property 'userRole' does not exist on type 'UserProfile'. Did you mean 'role'?\n\n  40 | function UserCard({ profile }: { profile: UserProfile }) {\n  41 |   return (\n> 42 |     <div>Role: {profile.userRole}</div>\n     |                  ^^^^^^^^\n  43 |   );\n  44 | }`
    }
];

export default function LogInput({ onAnalyze, loading }: LogInputProps) {
    const [content, setContent] = useState("");
    const [activeScenario, setActiveScenario] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const stats = useMemo(() => {
        if (!content) return { lines: 0, chars: 0, hasError: false, exitCode: null };
        const lines = content.split("\n").length;
        const chars = content.length;
        const hasError = /error|failed|fatal|exception|timeout/i.test(content);
        const exitMatch = content.match(/exit code (\d+)/i);
        const exitCode = exitMatch ? exitMatch[1] : null;
        return { lines, chars, hasError, exitCode };
    }, [content]);

    const handleSelectPreset = (scenario: typeof PRESET_SCENARIOS[0]) => {
        setContent(scenario.log);
        setActiveScenario(scenario.id);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            if (text) {
                setContent(text);
                setActiveScenario(null);
            }
        };
        reader.readAsText(file);
    };

    const handleClear = () => {
        setContent("");
        setActiveScenario(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    return (
        <div className="flex flex-col space-y-4">
            {/* Header */}
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                        <span>Direct CI/CD Log Parser</span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200 font-mono">
                            Local & Private
                        </span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Choose an automated failure scenario preset or paste raw terminal output below.
                    </p>
                </div>

                <div className="flex items-center space-x-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        accept=".log,.txt,.json"
                        className="hidden"
                    />
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 transition-colors flex items-center space-x-1"
                    >
                        <span>📁</span>
                        <span>Upload File</span>
                    </button>
                    {content && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded transition-colors"
                        >
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Visual Preset Scenario Cards */}
            <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Fast Simulation Presets:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {PRESET_SCENARIOS.map((item) => {
                        const isSelected = activeScenario === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => handleSelectPreset(item)}
                                className={`text-left p-2.5 rounded-lg border text-xs transition-all relative ${
                                    isSelected
                                        ? "bg-indigo-50/80 border-indigo-500 shadow-sm ring-1 ring-indigo-500"
                                        : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                                }`}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-sm">{item.icon}</span>
                                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${item.badgeColor}`}>
                                        {item.tag}
                                    </span>
                                </div>
                                <p className="font-bold text-slate-800 text-[11px] truncate leading-tight">
                                    {item.title}
                                </p>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Editor Area with HUD Status */}
            <div className="relative border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 transition-all bg-slate-900 shadow-inner">
                {/* Editor HUD Bar */}
                <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex justify-between items-center text-[11px] font-mono text-slate-400 select-none">
                    <div className="flex items-center space-x-3">
                        <span className="flex items-center space-x-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                            <span className="text-slate-300">RAW LOG STREAM</span>
                        </span>
                        {stats.lines > 0 && (
                            <span>{stats.lines} lines • {stats.chars} chars</span>
                        )}
                    </div>

                    <div className="flex items-center space-x-2">
                        {stats.exitCode && (
                            <span className="bg-rose-950 text-rose-300 px-1.5 py-0.5 rounded border border-rose-800/60 font-bold text-[10px]">
                                Exit: {stats.exitCode}
                            </span>
                        )}
                        {stats.hasError && (
                            <span className="bg-amber-950 text-amber-300 px-1.5 py-0.5 rounded border border-amber-800/60 text-[10px]">
                                Error Markers Found
                            </span>
                        )}
                    </div>
                </div>

                <textarea
                    className="w-full h-72 p-4 bg-slate-900 text-slate-100 font-mono text-xs outline-none resize-none placeholder:text-slate-600 leading-relaxed font-normal selection:bg-indigo-600"
                    placeholder="Paste full terminal build output, stack trace, or Docker log dump here..."
                    value={content}
                    onChange={(e) => {
                        setContent(e.target.value);
                        setActiveScenario(null);
                    }}
                />
            </div>

            {/* Submit Action Button */}
            <button
                onClick={() => onAnalyze(content)}
                disabled={loading || !content.trim()}
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md shadow-indigo-100 flex items-center justify-center space-x-2 active:scale-[0.99]"
            >
                {loading ? (
                    <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Running Two-Tier Diagnostic...</span>
                    </>
                ) : (
                    <>
                        <span>⚡</span>
                        <span>Diagnose Root Cause & Generate Solution</span>
                    </>
                )}
            </button>
        </div>
    );
}
