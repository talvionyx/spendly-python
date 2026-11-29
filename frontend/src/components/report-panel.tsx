"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchReport } from "@/lib/api";
import type { Report } from "@/lib/types";
import { formatCurrency, localToday } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const palette=["#2478d4","#11a886","#f1a32b","#885bd8","#e56478","#339dad","#a1a9bb"];
function monthRange() { const today=localToday(); return [today.slice(0,7)+"-01",today] as const; }
export function ReportPanel({compact=false}:{compact?:boolean}) {
  const [start,setStart]=useState<string>(()=>monthRange()[0]);
  const [end,setEnd]=useState<string>(()=>monthRange()[1]);
  const [report,setReport]=useState<Report|null>(null);
  const [error,setError]=useState(""); const [loading,setLoading]=useState(true); const [retry,setRetry]=useState(0);
  useEffect(()=>{let active=true; setLoading(true); setError(""); setReport(null);
    if(!start||!end||start>end){setError("Choose a valid date range.");setLoading(false);return;}
    fetchReport(start,end).then(r=>{if(active)setReport(r);}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load reports");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};
  },[start,end,retry]);
  function preset(period:string){ const now=new Date(); const today=localToday(); if(period==="week"){now.setDate(now.getDate()-6);const y=now.getFullYear(),m=String(now.getMonth()+1).padStart(2,"0"),d=String(now.getDate()).padStart(2,"0");setStart(`${y}-${m}-${d}`);} else setStart(period==="year"?today.slice(0,4)+"-01-01":today.slice(0,7)+"-01");setEnd(today); }
  function exportCsv(){if(!report)return; const rows=["Date,Income,Expenses",...report.trend.map(r=>`${r.date},${r.income},${r.expenses}`)];const url=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=`spendly-report-${start}-${end}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const trend=report?.trend??[]; const max=Math.max(1,...trend.flatMap(t=>[Number(t.income),Number(t.expenses)]));
  const total=Number(report?.totalExpenses??0); let angle=0; const segments=(report?.categories??[]).map((c,i)=>{const a=angle;angle+=total?Number(c.amount)/total*100:0;return `${palette[i%palette.length]} ${a}% ${angle}%`;});
  // Include zero-activity days in the chart rather than compressing the timeline.
  const fullDays=report?Array.from({length:Math.round((Date.parse(end)-Date.parse(start))/86400000)+1},(_,i)=>{const date=new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10);return trend.find(t=>t.date===date)??{date,income:"0",expenses:"0"};}):[];
  return <section className="report-section" aria-label="Financial reports">
    {!compact&&<div className="surface report-toolbar"><div className="preset-buttons">{["week","month","year"].map(p=><Button key={p} size="sm" variant="secondary" onClick={()=>preset(p)}>{p[0].toUpperCase()+p.slice(1)}</Button>)}</div><label>From<input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label><label>To<input type="date" value={end} onChange={e=>setEnd(e.target.value)}/></label><Button disabled={!report||loading} onClick={exportCsv}>Export daily CSV</Button></div>}
    {loading&&<div className="surface p-5" role="status">Loading financial reports…</div>}
    {error&&<div className="surface p-5" role="alert">{error} <Button variant="secondary" size="sm" onClick={()=>setRetry(r=>r+1)}>Retry</Button></div>}
    {report&&<>{!compact&&<div className="metric-grid">{[["Income",report.totalIncome],["Expenses",report.totalExpenses],["Net balance",report.balance]].map(([label,value])=><div className="surface metric" key={label}><small>{label}</small><strong>{formatCurrency(value)}</strong></div>)}</div>}
      <div className="report-grid"><div className="surface chart-card"><div className="chart-head"><div><h2>{compact?"Trend this month":"Income vs. expenses"}</h2><p>{start} — {end}</p></div>{compact&&<Link href="/reports" className="text-brand-600 text-sm font-semibold">Full reports →</Link>}</div>
        <div className="chart-legend"><span><i style={{background:palette[1]}}/>Income</span><span><i style={{background:palette[4]}}/>Expenses</span></div>
        {trend.length?<><div className="bar-chart" role="img" aria-label={`Daily income and expenses from ${start} to ${end}; details in reports table`}>
          {fullDays.map(t=><div className="bar-day" key={t.date} title={`${t.date}: income ${formatCurrency(t.income)}, expenses ${formatCurrency(t.expenses)}`}><div style={{height:`${Number(t.income)/max*100}%`,background:palette[1]}}/><div style={{height:`${Number(t.expenses)/max*100}%`,background:palette[4]}}/></div>)}
        </div><div className="chart-axis"><span>{start}</span><span>Peak daily amount {formatCurrency(max)}</span><span>{end}</span></div></>:<div className="chart-empty">No transactions in this period.</div>}
      </div><div className="surface chart-card"><div className="chart-head"><div><h2>Spending by category</h2><p>Expenses in selected period</p></div></div>{total>0?<><div className="donut" style={{background:`conic-gradient(${segments.join(",")})`}} role="img" aria-label={`Total spending ${formatCurrency(total)}; category breakdown follows`}><div><small>Total spent</small><strong>{formatCurrency(total)}</strong></div></div><div className="category-list">{report.categories.map((c,i)=><div key={c.category}><span><i style={{background:palette[i%palette.length]}}/>{c.category}</span><strong>{formatCurrency(c.amount)}</strong></div>)}</div></>:<div className="chart-empty">No expenses in this period.</div>}</div></div>
      {!compact&&<div className="surface chart-card"><h2>Daily breakdown</h2><div className="overflow-x-auto"><table className="report-table"><thead><tr><th>Date</th><th>Income</th><th>Expenses</th></tr></thead><tbody>{trend.map(t=><tr key={t.date}><td>{t.date}</td><td>{formatCurrency(t.income)}</td><td>{formatCurrency(t.expenses)}</td></tr>)}</tbody></table>{!trend.length&&<p className="chart-empty">No activity to display.</p>}</div></div>}</>}
  </section>;
}
