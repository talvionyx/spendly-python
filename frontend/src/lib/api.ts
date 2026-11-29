import type { DashboardSummary, Transaction, TransactionInput, TypeFilter } from "./types";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

interface ApiErrorBody {
  error?: { message?: string };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    if (init?.body) headers.set("Content-Type", "application/json");
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error("Unable to reach the Spendly API. Check that the backend is running and try again.");
  }

  if (response.status === 204) return undefined as T;

  const body = (await response.json().catch(() => ({}))) as T & ApiErrorBody;
  if (!response.ok) {
    throw new Error(body.error?.message ?? `Request failed (${response.status})`);
  }
  return body;
}

export async function fetchTransactions(filters: {
  type: TypeFilter;
  category: string;
}): Promise<Transaction[]> {
  const params = new URLSearchParams();
  if (filters.type !== "ALL") params.set("type", filters.type);
  if (filters.category) params.set("category", filters.category);
  const query = params.toString();
  const response = await request<{ data: Transaction[] }>(`/api/transactions${query ? `?${query}` : ""}`);
  return response.data;
}

export async function fetchSummary(): Promise<DashboardSummary> {
  return request<DashboardSummary>("/api/transactions/summary");
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const response = await request<{ data: Transaction }>("/api/transactions", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  const response = await request<{ data: Transaction }>(`/api/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function removeTransaction(id: string): Promise<void> {
  await request<void>(`/api/transactions/${id}`, { method: "DELETE" });
}

export async function fetchBudgets(month: string): Promise<import("./types").Budget[]> {
  return (await request<{data: import("./types").Budget[]}>(`/api/budgets?month=${encodeURIComponent(month)}`)).data;
}
export async function saveBudget(month: string, category: string, amount: string) {
  await request(`/api/budgets/${encodeURIComponent(month)}/${encodeURIComponent(category)}`, {method: "PUT", body: JSON.stringify({amount})});
}
export async function deleteBudget(month: string, category: string) {
  await request(`/api/budgets/${encodeURIComponent(month)}/${encodeURIComponent(category)}`, {method: "DELETE"});
}
export function fetchReport(start: string, end: string) {
  return request<import("./types").Report>(`/api/reports?${new URLSearchParams({start,end})}`);
}
