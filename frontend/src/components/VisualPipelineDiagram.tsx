"use client";

export default function VisualPipelineDiagram() {
    return (
        <div className="bg-gradient-to-br from-slate-950 to-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-md space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 font-mono">
                        Two-Tier Pipeline Architecture
                    </span>
                </div>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-500/30">
                    &lt; 35ms Latency Budget
                </span>
            </div>

            {/* Visual Step Connectors */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-center text-[10px]">
                {/* Step 1 */}
                <div className="bg-slate-900/90 p-2.5 rounded-lg border border-indigo-500/30 flex flex-col items-center justify-between">
                    <span className="text-sm mb-1">📥</span>
                    <span className="font-bold text-slate-200">Raw Log Dump</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">50k lines / Webhook</span>
                    <span className="mt-2 text-[8px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                        Input
                    </span>
                </div>

                {/* Step 2 */}
                <div className="bg-slate-900/90 p-2.5 rounded-lg border border-indigo-500/30 flex flex-col items-center justify-between">
                    <span className="text-sm mb-1">⚡</span>
                    <span className="font-bold text-indigo-300">Tier 1: ML Classifier</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">Random Forest + TF-IDF</span>
                    <span className="mt-2 text-[8px] bg-indigo-950 text-indigo-300 px-1.5 py-0.5 rounded font-mono border border-indigo-800/60">
                        &lt; 35ms • $0.00
                    </span>
                </div>

                {/* Step 3 */}
                <div className="bg-slate-900/90 p-2.5 rounded-lg border border-emerald-500/30 flex flex-col items-center justify-between">
                    <span className="text-sm mb-1">🤖</span>
                    <span className="font-bold text-emerald-300">Tier 2: Gemini Flash</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">Zero-Shot Reasoning</span>
                    <span className="mt-2 text-[8px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded font-mono border border-emerald-800/60">
                        Zero Hallucination
                    </span>
                </div>

                {/* Step 4 */}
                <div className="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30 flex flex-col items-center justify-between">
                    <span className="text-sm mb-1">🚀</span>
                    <span className="font-bold text-amber-300">Autonomous PR</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">Git Patch Dispatch</span>
                    <span className="mt-2 text-[8px] bg-amber-950 text-amber-300 px-1.5 py-0.5 rounded font-mono border border-amber-800/60">
                        Self-Healing
                    </span>
                </div>
            </div>
        </div>
    );
}
