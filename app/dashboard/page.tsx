"use client";

import { useEffect, useState } from "react";
import { signout } from "@/app/login/actions";

const fallback = { leads: [], stats: { leads: 0, qualified: 0, pipeline: 0, executionStatus: "NOT CONNECTED" } };

export default function DashboardPage() {
  const [data, setData] = useState<any>(fallback);
  const [status, setStatus] = useState("CONNECTING");
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const load = async () => { try { const res = await fetch("/api/dashboard", { cache: "no-store" }); if (!res.ok) throw new Error(); setData(await res.json()); setStatus("LIVE"); setLastSync(new Date()); } catch { setStatus("OFFLINE"); } };
  useEffect(() => { load(); const timer = window.setInterval(load, 5000); return () => window.clearInterval(timer); }, []);
  const missionText = "NOT CONNECTED";

  return <main className="jarvis-shell">
    <header className="jarvis-topbar"><div className="brand-wrap"><div className="bot-mark">◉</div><div><strong>JARVIS</strong><span> AGENCY COMMAND CENTER</span></div></div><div className="top-actions"><span className={`live-pill ${status === "LIVE" ? "live" : ""}`}><i /> {status}</span><a href="/dashboard/crypto" className="ghost-btn">Crypto Ops</a><form action={signout}><button className="ghost-btn">Sign out</button></form></div></header>
    <section className="jarvis-main">
      <div className="hero-row"><div><div className="eyebrow">AUTONOMOUS REVENUE OPERATIONS</div><h1>Agency Command Center</h1><p>One living dashboard for JARVIS, agents, missions, sales, evidence and verified outcomes.</p></div><div className="sync">Last sync<br/><b>{lastSync ? lastSync.toLocaleTimeString() : "—"}</b></div></div>
      <div className="dashboard-grid">
        <section className="bot-card panel"><div className="panel-label">JARVIS</div><div className="jarvis-orb"><div className="orb-core">◉</div></div><div className="bot-state">{missionText}</div><div className="bot-copy">The remote Hermes execution runtime is not connected. Mission execution and evidence verification are unavailable.</div><button className="chat-btn" disabled title="JARVIS chat is not connected to a live execution runtime">Chat unavailable</button></section>
        <section className="panel metrics-panel"><div className="panel-label">AGENCY PULSE</div><div className="metric-grid"><Metric label="Leads" value={data.stats.leads}/><Metric label="Qualified" value={data.stats.qualified}/><Metric label="Pipeline" value={`$${Number(data.stats.pipeline).toLocaleString()}`}/><Metric label="Mission Runtime" value={data.stats.executionStatus ?? "NOT CONNECTED"}/></div><div className="operation-list">{[["LEAD CAPTURE","ACTIVE"],["AI FOLLOW-UP","NOT CONNECTED"],["APPOINTMENT CONVERSION","NOT CONNECTED"],["REVIEW + REFERRAL","NOT CONNECTED"],["STRIPE BILLING","NOT VERIFIED"]].map(([name,state]) => <div className="operation" key={name}><span>{name}</span><b>{state}</b></div>)}</div></section>
      </div>
      <section className="panel section-panel"><div className="section-head"><div><div className="panel-label">SALES PIPELINE</div><h2>Recent prospects</h2></div><span className="count">{data.leads.length} visible</span></div>{data.leads.length === 0 ? <div className="empty">No leads yet. New leads will appear here automatically.</div> : <div className="lead-table">{data.leads.map((lead: any) => <div className="lead-row" key={lead.id}><div><b>{lead.company_name || "Unnamed company"}</b><span>{lead.status || "NEW"}</span></div><strong>{lead.lead_score ?? "—"}</strong><strong>${Number(lead.pipeline_value || 0).toLocaleString()}</strong></div>)}</div>}</section>
      <section className="module-strip">{["MISSIONS","AGENTS","EXECUTIONS","EVIDENCE","VERIFICATION","CLIENTS","REPORTS"].map((x)=><div key={x} className="module"><span>○</span>{x}</div>)}</section>
    </section>
  </main>;
}
function Metric({ label, value }: { label: string; value: string | number }) { return <div className="metric"><span>{label}</span><strong>{value}</strong></div>; }
