"use client";

import Link from "next/link";
import { ReportPanel } from "@/components/report-panel";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  FilterX,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { TransactionFormDialog } from "@/components/transaction-form-dialog";
import { fetchSummary, fetchTransactions, removeTransaction } from "@/lib/api";
import { ALL_CATEGORIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES, type DashboardSummary, type Transaction, type TypeFilter } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

const emptySummary: DashboardSummary = {
  totalIncome: "0.00",
  totalExpenses: "0.00",
  balance: "0.00",
};

export function FinancePage({dashboard}: {dashboard:boolean}) {
  const requestNumber = useRef(0);
  const [summaryError, setSummaryError] = useState("");
  const [summary, setSummary] = useState<DashboardSummary>(emptySummary);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadTransactions = useCallback(async () => {
    const requestId = ++requestNumber.current;
    setLoading(true);
    setPageError("");
    try {
      const data = await fetchTransactions({ type: typeFilter, category: categoryFilter });
      if (requestId === requestNumber.current) setTransactions(data);
    } catch (error) {
      if (requestId === requestNumber.current) setPageError(error instanceof Error ? error.message : "Unable to load transactions.");
    } finally {
      if (requestId === requestNumber.current) setLoading(false);
    }
  }, [typeFilter, categoryFilter]);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError("");
    try {
      const data = await fetchSummary();
      setSummary(data);
    } catch (error) {
      setSummaryError(error instanceof Error ? error.message : "Unable to load your financial summary.");
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const hasActiveFilters = typeFilter !== "ALL" || categoryFilter !== "" || !!search || !!from || !!to;
  const filteredRows = useMemo(() => {
    const rows = transactions.filter(t => (!search || `${t.title} ${t.category}`.toLowerCase().includes(search.toLowerCase())) && (!from || t.date >= from) && (!to || t.date <= to));
    if (sort === "oldest") rows.sort((a,b)=>a.date.localeCompare(b.date));
    if (sort === "amount") rows.sort((a,b)=>Number(b.amount)-Number(a.amount));
    return rows;
  }, [transactions,search,from,to,sort]);
  const visibleRows = dashboard ? filteredRows.slice(0,5) : filteredRows;
  const categoryOptions = useMemo(() => {
    if (typeFilter === "INCOME") return INCOME_CATEGORIES;
    if (typeFilter === "EXPENSE") return EXPENSE_CATEGORIES;
    return ALL_CATEGORIES;
  }, [typeFilter]);

  function openCreateDialog() {
    setEditingTransaction(null);
    setFormOpen(true);
  }

  function openEditDialog(transaction: Transaction) {
    setEditingTransaction(transaction);
    setFormOpen(true);
  }

  async function handleSaved(message: string) {
    setNotice(message);
    setRevision(r=>r+1);
    await Promise.all([loadTransactions(), loadSummary()]);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await removeTransaction(deleteTarget.id);
      setDeleteTarget(null);
      setNotice("Transaction deleted successfully.");
      setRevision(r=>r+1);
      await Promise.all([loadTransactions(), loadSummary()]);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Unable to delete this transaction.");
    } finally {
      setDeleting(false);
    }
  }

  function clearFilters() {
    setTypeFilter("ALL");
    setCategoryFilter("");
    setSearch(""); setFrom(""); setTo(""); setSort("newest");
  }

  const summaryCards = [
    {
      label: "Total income",
      value: summary.totalIncome,
      icon: ArrowUpRight,
      tone: "green" as const,
      description: "Money received",
    },
    {
      label: "Total expenses",
      value: summary.totalExpenses,
      icon: ArrowDownRight,
      tone: "rose" as const,
      description: "Money spent",
    },
    {
      label: "Current balance",
      value: summary.balance,
      icon: Wallet,
      tone: "blue" as const,
      description: "Income minus expenses",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f7f9fc]">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="text-sm font-semibold text-slate-600">{dashboard ? "Overview" : "Manage your money"}</div>
          <Button onClick={openCreateDialog}>
            <Plus size={17} strokeWidth={2.4} />
            Add transaction
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-9 sm:px-6 lg:px-8 lg:pt-11">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Your overview</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-[34px]">{dashboard ? "Dashboard" : "Transactions"}</h1>
            <p className="mt-2 text-sm text-slate-500">{dashboard ? "Your income, expenses, and recent activity in one place." : "Search, filter and manage your financial activity."}</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {dashboard ? "All-time summary" : "Transaction history"}
          </div>
        </div>

        {notice ? (
          <div role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 size={17} /> {notice}
          </div>
        ) : null}

        {dashboard && summaryError && <div role="alert" className="surface p-4 mb-4">{summaryError} <Button variant="secondary" size="sm" onClick={()=>void loadSummary()}>Retry</Button></div>}
        {dashboard && <section aria-label="Financial summary" className="mb-8 grid gap-4 md:grid-cols-3">
          {summaryCards.map((item) => {
            const Icon = item.icon;
            const toneClasses = {
              green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
              rose: "bg-rose-50 text-rose-600 ring-rose-100",
              blue: "bg-brand-50 text-brand-700 ring-brand-100",
            };
            return (
              <Card key={item.label} className="relative overflow-hidden p-5 sm:p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">{item.label}</p>
                    <p className={`mt-3 text-[27px] font-bold tracking-tight ${item.tone === "green" ? "text-emerald-700" : item.tone === "rose" ? "text-rose-600" : "text-slate-900"}`}>
                      {summaryLoading ? <span className="inline-block h-8 w-36 animate-pulse rounded-md bg-slate-100" /> : summaryError ? "Unavailable" : formatCurrency(item.value)}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">{item.description}</p>
                  </div>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${toneClasses[item.tone]}`}>
                    <Icon size={19} strokeWidth={2.1} />
                  </div>
                </div>
              </Card>
            );
          })}
        </section>}
        {dashboard && <ReportPanel key={revision} compact />}

        <section aria-labelledby="transactions-heading">
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 id="transactions-heading" className="text-lg font-bold tracking-tight text-slate-900">{dashboard ? "Recent transactions" : "Transaction history"}</h2>
                <p className="mt-1 text-sm text-slate-500">A record of the money moving in and out.</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="sr-only" htmlFor="type-filter">Filter by type</label>
                <select
                  id="type-filter"
                  value={typeFilter}
                  onChange={(event) => {
                    setTypeFilter(event.target.value as TypeFilter);
                    setCategoryFilter("");
                  }}
                  className="h-10 min-w-[145px] rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                >
                  <option value="ALL">All types</option>
                  <option value="INCOME">Income</option>
                  <option value="EXPENSE">Expense</option>
                </select>
                <label className="sr-only" htmlFor="category-filter">Filter by category</label>
                <select
                  id="category-filter"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className="h-10 min-w-[160px] rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                >
                  <option value="">All categories</option>
                  {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
                {hasActiveFilters ? (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="h-10">
                    <FilterX size={15} /> Clear
                  </Button>
                ) : null}
              </div>
            </div>

            {dashboard ? <div className="px-6 py-3 text-sm"><Link className="text-brand-600 font-semibold" href="/transactions">View all transactions →</Link></div> : <div className="filter-extra"><label>Search<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Title or category" /></label><label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)} /></label><label>To<input type="date" value={to} onChange={e=>setTo(e.target.value)} /></label><label>Sort<select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount">Highest amount</option></select></label></div>}
            {pageError ? (
              <div className="m-5 flex flex-col items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5 text-sm text-rose-800">
                  <CircleAlert size={18} className="mt-0.5 shrink-0" />
                  <span>{pageError}</span>
                </div>
                <Button variant="secondary" size="sm" onClick={() => { void loadTransactions(); void loadSummary(); }}>
                  <RefreshCw size={14} /> Retry
                </Button>
              </div>
            ) : null}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Title</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5 text-right">Amount</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                      <tr key={`skeleton-${index}`}>
                        {Array.from({ length: 6 }).map((__, cell) => (
                          <td key={cell} className="px-4 py-5 first:pl-6 last:pr-6">
                            <div className={`h-4 animate-pulse rounded bg-slate-100 ${cell === 1 ? "w-36" : "w-20"}`} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : visibleRows.length > 0 ? (
                    visibleRows.map((transaction) => (
                      <tr key={transaction.id} className="group transition-colors hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">{formatDate(transaction.date)}</td>
                        <td className="px-4 py-4">
                          <div className="max-w-[230px] truncate text-sm font-semibold text-slate-800">{transaction.title}</div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{transaction.category}</span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${transaction.type === "INCOME" ? "text-emerald-700" : "text-slate-500"}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${transaction.type === "INCOME" ? "bg-emerald-500" : "bg-slate-400"}`} />
                            {transaction.type === "INCOME" ? "Income" : "Expense"}
                          </span>
                        </td>
                        <td className={`whitespace-nowrap px-4 py-4 text-right text-sm font-bold tabular-nums ${transaction.type === "INCOME" ? "text-emerald-700" : "text-slate-800"}`}>
                          {transaction.type === "INCOME" ? "+" : "−"}{formatCurrency(transaction.amount)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-1 opacity-100 transition sm:opacity-60 sm:group-hover:opacity-100">
                            <button
                              type="button"
                              aria-label={`Edit ${transaction.title}`}
                              onClick={() => openEditDialog(transaction)}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${transaction.title}`}
                              onClick={() => { setDeleteError(""); setDeleteTarget(transaction); }}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : !pageError ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center">
                        <div className="mx-auto flex max-w-sm flex-col items-center">
                          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                            {hasActiveFilters ? <FilterX size={22} /> : <Wallet size={22} />}
                          </div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {hasActiveFilters ? "No transactions match these filters" : "No transactions yet"}
                          </h3>
                          <p className="mt-1.5 text-sm leading-6 text-slate-500">
                            {hasActiveFilters
                              ? "Try changing your filters or clear them to see all activity."
                              : "Add your first income or expense to start seeing your finances clearly."}
                          </p>
                          {hasActiveFilters ? (
                            <Button variant="secondary" size="sm" onClick={clearFilters} className="mt-4">Clear filters</Button>
                          ) : (
                            <Button size="sm" onClick={openCreateDialog} className="mt-4"><Plus size={15} /> Add transaction</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr><td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-400">Transactions could not be loaded. Use Retry to try again.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {!loading && !pageError && visibleRows.length > 0 ? (
              <div className="border-t border-slate-100 px-6 py-3.5 text-xs text-slate-400">
                Showing {visibleRows.length} of {filteredRows.length} transactions
              </div>
            ) : null}
          </Card>
        </section>

        <footer className="mt-8 flex flex-col gap-2 text-center text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <span>Spendly · Simple personal finance tracking</span>
          <span>Your summary includes all saved transactions. Filters apply to the transaction list.</span>
        </footer>
      </div>

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingTransaction(null);
        }}
        transaction={editingTransaction}
        onSaved={handleSaved}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => { if (!open && !deleting) setDeleteTarget(null); }}
        title="Delete transaction?"
        description={deleteTarget ? `“${deleteTarget.title}” will be permanently removed. This action cannot be undone.` : "This action cannot be undone."}
        size="sm"
      >
        {deleteError ? (
          <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{deleteError}</div>
        ) : null}
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" onClick={() => void handleDelete()} disabled={deleting}>
            {deleting ? <><LoaderCircle size={15} className="animate-spin" /> Deleting…</> : <><Trash2 size={15} /> Delete transaction</>}
          </Button>
        </div>
      </Dialog>
    </main>
  );
}
