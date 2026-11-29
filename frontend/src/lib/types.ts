export type TransactionType = "INCOME" | "EXPENSE";
export type TypeFilter = "ALL" | TransactionType;

export interface Transaction {
  id: string;
  title: string;
  amount: string;
  type: TransactionType;
  category: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummary {
  totalIncome: string;
  totalExpenses: string;
  balance: string;
}

export interface TransactionInput {
  title: string;
  amount: string;
  type: TransactionType;
  category: string;
  date: string;
}

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investment",
  "Other income",
] as const;

export const EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Housing",
  "Entertainment",
  "Bills",
  "Other expense",
] as const;

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES] as const;

export interface Budget {
  month: string;
  category: string;
  amount: string;
  spent: string;
  remaining: string;
}
export interface Report extends DashboardSummary {
  categories: { category: string; amount: string }[];
  trend: { date: string; income: string; expenses: string }[];
}
