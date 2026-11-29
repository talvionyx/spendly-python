"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ArrowLeftRight, Wallet, ChartNoAxesCombined, Settings, WalletCards } from "lucide-react";
import { useEffect, type ReactNode } from "react";
const links = [["/dashboard","Dashboard",LayoutDashboard],["/transactions","Transactions",ArrowLeftRight],["/budgets","Budgets",Wallet],["/reports","Reports",ChartNoAxesCombined],["/settings","Settings",Settings]] as const;
export function AppShell({children}:{children:ReactNode}) {
  const pathname=usePathname();
  useEffect(()=>{ try { document.documentElement.dataset.theme=localStorage.getItem("spendly-theme") === "dark" ? "dark":"light"; } catch {} },[]);
  return <div className="app-shell"><aside className="app-sidebar"><Link href="/dashboard" className="app-brand"><span><WalletCards size={22}/></span><div>spendly<span className="brand-dot">.</span><small>PERSONAL FINANCE</small></div></Link><nav aria-label="Main navigation">{links.map(([href,label,Icon])=><Link key={href} href={href} aria-current={pathname===href?"page":undefined} className={pathname===href?"nav-link active":"nav-link"}><Icon size={19}/><span>{label}</span></Link>)}</nav><div className="sidebar-foot">A clearer view of your money.<br/>Spendly 2.0</div></aside><div className="app-content">{children}</div></div>;
}
