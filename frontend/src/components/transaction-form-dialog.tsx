"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Transaction, TransactionInput, TransactionType } from "@/lib/types";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/types";
import { createTransaction, updateTransaction } from "@/lib/api";
import { localToday } from "@/lib/utils";

const formSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a title").max(80, "Use 80 characters or fewer"),
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,12}(\.\d{1,2})?$/, "Enter a valid amount (up to 2 decimal places)")
      .refine((value) => Number(value) > 0, "Amount must be greater than zero"),
    type: z.enum(["INCOME", "EXPENSE"]),
    category: z.string().min(1, "Choose a category"),
    date: z.string().min(1, "Choose a date"),
  })
  .superRefine((value, context) => {
    const categories = value.type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!categories.includes(value.category as never)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["category"], message: "Choose a valid category" });
    }
  });

type FormValues = TransactionInput;
type FormErrors = Partial<Record<keyof FormValues, string>>;

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
  onSaved: (message: string) => Promise<void>;
}

const emptyForm = (): FormValues => ({
  title: "",
  amount: "",
  type: "EXPENSE",
  category: "Food",
  date: localToday(),
});

export function TransactionFormDialog({ open, onOpenChange, transaction, onSaved }: TransactionFormDialogProps) {
  const [values, setValues] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [requestError, setRequestError] = useState("");
  const [saving, setSaving] = useState(false);
  const isEditing = Boolean(transaction);

  const categories = useMemo(
    () => (values.type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
    [values.type],
  );

  useEffect(() => {
    if (!open) return;
    if (transaction) {
      setValues({
        title: transaction.title,
        amount: transaction.amount,
        type: transaction.type,
        category: transaction.category,
        date: transaction.date,
      });
    } else {
      setValues(emptyForm());
    }
    setErrors({});
    setRequestError("");
  }, [open, transaction]);

  function updateField<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((current) => {
      const next = { ...current, [field]: value };
      if (field === "type") {
        const nextCategories = value === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        if (!nextCategories.includes(current.category as never)) {
          next.category = nextCategories[0];
        }
      }
      return next;
    });
    setErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = formSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof FormValues;
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setRequestError("");
    try {
      if (transaction) {
        await updateTransaction(transaction.id, parsed.data);
        await onSaved("Transaction updated successfully.");
      } else {
        await createTransaction(parsed.data);
        await onSaved("Transaction added successfully.");
      }
      onOpenChange(false);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Unable to save this transaction.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
  const labelClass = "text-sm font-semibold text-slate-700";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit transaction" : "Add transaction"}
      description={isEditing ? "Update the details below and save your changes." : "Add a clear record of money coming in or going out."}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {requestError ? (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
            {requestError}
          </div>
        ) : null}

        <div>
          <label className={labelClass} htmlFor="transaction-title">Title / description</label>
          <input
            id="transaction-title"
            className={inputClass}
            value={values.title}
            maxLength={80}
            placeholder="e.g. Monthly salary"
            onChange={(event) => updateField("title", event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "title-error" : undefined}
          />
          {errors.title ? <p id="title-error" className="mt-1 text-xs text-rose-600">{errors.title}</p> : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="transaction-type">Type</label>
            <select
              id="transaction-type"
              className={inputClass}
              value={values.type}
              onChange={(event) => updateField("type", event.target.value as TransactionType)}
            >
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="transaction-category">Category</label>
            <select
              id="transaction-category"
              className={inputClass}
              value={values.category}
              onChange={(event) => updateField("category", event.target.value)}
              aria-invalid={Boolean(errors.category)}
            >
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
            {errors.category ? <p className="mt-1 text-xs text-rose-600">{errors.category}</p> : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="transaction-amount">Amount (USD)</label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
              <input
                id="transaction-amount"
                className={`${inputClass} mt-0 pl-8`}
                type="text"
                inputMode="decimal"
                value={values.amount}
                placeholder="0.00"
                onChange={(event) => updateField("amount", event.target.value)}
                aria-invalid={Boolean(errors.amount)}
              />
            </div>
            {errors.amount ? <p className="mt-1 text-xs text-rose-600">{errors.amount}</p> : null}
          </div>
          <div>
            <label className={labelClass} htmlFor="transaction-date">Date</label>
            <input
              id="transaction-date"
              className={inputClass}
              type="date"
              value={values.date}
              max="9999-12-31"
              onChange={(event) => updateField("date", event.target.value)}
              aria-invalid={Boolean(errors.date)}
            />
            {errors.date ? <p className="mt-1 text-xs text-rose-600">{errors.date}</p> : null}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button type="submit" disabled={saving} className="min-w-32">
            {saving ? "Saving…" : isEditing ? "Save changes" : "Add transaction"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
