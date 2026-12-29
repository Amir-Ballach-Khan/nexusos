"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BrainCircuit, RefreshCw, Users, Workflow } from "lucide-react";

type Risk = { project_id: number; project_name: string; score: number; classification: string; score_type: string; active_tasks: number; overdue_tasks: number; blocked_tasks: number; unassigned_tasks: number; pending_reviews: number; recommended_actions: string[] };
type Overview = {
  generated_at: string;
  scope: string;
  project_risk_radar: { projects_assessed: number; projects: Risk[] };
  workforce_intelligence: { people_in_scope: number; people: Array<{ user_id: number; name: string; assigned_tasks: number; open_tasks: number; overdue_tasks: number; completed_tasks: number }> ; capacity_utilization: { available: boolean; reason: string } };
  bottleneck_detection: { open_records: number; average_age_days: number | null; median_age_days: number | null; records: Array<{ type: string; record_id: number; title: string; status: string; age_days: number }> };
  forecasting_engine: { status: string; reason: string };
  what_if_simulator: { status: string; reason: string };
  ask_nexus_ai: { status: string; reason: string };
};

function Panel({ title, icon: Icon, children }: { title: string; icon: typeof AlertTriangle; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-white/[0.08] bg-[#0c1627]/80 p-5"><div className="mb-4 flex items-center gap-2"><Icon size={17} className="text-cyan-300"/><h3 className="text-xs font-semibold text-white">{title}</h3></div>{children}</section>;
}

export function IntelligenceEvidencePanel() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/intelligence/overview", { cache: "no-store", signal });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "Unable to load intelligence data.");
      setData(payload as Overview);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Unable to load intelligence data.");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, []);
  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort(); }, [load]);

  return <div className="mt-6 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">LIVE OPERATIONAL INTELLIGENCE</p><p className="mt-1 text-[10px] text-slate-400">Evidence-backed calculations · scope: {data?.scope ?? "—"}</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-300 disabled:opacity-50"><RefreshCw size={12}/>{loading ? "Refreshing" : "Refresh"}</button></div>
    {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[.05] p-4 text-xs text-rose-200">{error}</p>}
    {loading && !data && <p className="text-xs text-slate-400">Calculating authorized operational signals…</p>}
    {data && <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Project Risk Radar" icon={AlertTriangle}>
          <p className="mb-3 text-[10px] text-slate-400">{data.project_risk_radar.projects_assessed} projects assessed. Scores are deterministic rules, not probabilities.</p>
          {data.project_risk_radar.projects.length ? <div className="space-y-3">{data.project_risk_radar.projects.slice(0, 8).map((p) => <div key={p.project_id} className="rounded-xl border border-white/[.06] p-3"><div className="flex items-center justify-between gap-3"><p className="text-[11px] font-semibold">{p.project_name}</p><span className="text-[10px] font-bold tabular-nums text-cyan-200">{p.score}/100 · {p.classification}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300" style={{ width: `${p.score}%` }}/></div><p className="mt-2 text-[9px] text-slate-500">{p.overdue_tasks} overdue · {p.blocked_tasks} blocked · {p.unassigned_tasks} unassigned · {p.pending_reviews} awaiting review</p></div>)}</div> : <p className="text-[10px] text-slate-500">No projects in this access scope.</p>}
        </Panel>
        <Panel title="Workforce Intelligence" icon={Users}>
          <p className="mb-3 text-[10px] text-slate-400">{data.workforce_intelligence.people_in_scope} people · workload counts are not productivity ratings.</p>
          <div className="space-y-2">{data.workforce_intelligence.people.slice(0, 8).map((p) => <div key={p.user_id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[.06] p-3"><div><p className="text-[10px] font-semibold">{p.name}</p><p className="mt-1 text-[9px] text-slate-500">{p.open_tasks} open · {p.overdue_tasks} overdue</p></div><span className="text-xs font-semibold tabular-nums">{p.assigned_tasks}</span></div>)}</div>
          <p className="mt-3 text-[9px] leading-5 text-amber-200/80">Capacity utilization unavailable: {data.workforce_intelligence.capacity_utilization.reason}</p>
        </Panel>
        <Panel title="Bottleneck Detection" icon={Workflow}>
          <p className="mb-3 text-[10px] text-slate-400">{data.bottleneck_detection.open_records} active queue records · average age {data.bottleneck_detection.average_age_days ?? "—"} days · median {data.bottleneck_detection.median_age_days ?? "—"} days.</p>
          {data.bottleneck_detection.records.slice(0, 8).map((r) => <div key={`${r.type}-${r.record_id}`} className="flex items-start justify-between gap-3 border-t border-white/[.06] py-2"><div><p className="text-[10px] font-medium">{r.title}</p><p className="text-[9px] text-slate-500">{r.type.replaceAll("_", " ")} · {r.status}</p></div><span className="shrink-0 text-[10px] tabular-nums text-amber-200">{r.age_days}d</span></div>)}
        </Panel>
        <Panel title="Predictive & Conversational Engines" icon={BrainCircuit}>
          {[ ["Forecasting Engine", data.forecasting_engine.status, data.forecasting_engine.reason], ["What-if Simulator", data.what_if_simulator.status, data.what_if_simulator.reason], ["Ask Nexus AI", data.ask_nexus_ai.status, data.ask_nexus_ai.reason] ].map(([name, status, reason]) => <div key={name} className="border-t border-white/[.06] py-3 first:border-0 first:pt-0"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-semibold">{name}</p><span className="rounded-full border border-amber-300/20 px-2 py-1 text-[8px] text-amber-200">{status}</span></div><p className="mt-2 text-[9px] leading-5 text-slate-400">{reason}</p></div>)}
        </Panel>
      </div>
      <p className="text-[9px] text-slate-500">Updated {new Date(data.generated_at).toLocaleString()} · source: live operational database records.</p>
    </>}
  </div>;
}
