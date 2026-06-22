"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "./actions";

type Supplier = { id: string; name: string };
type Product = {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  category: string | null;
  supplierId: string | null;
  costMinor: number;
  priceMinor: number;
  stockQty: number;
  reorderPoint: number;
};

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required,
  step,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  type?: string;
  required?: boolean;
  step?: string;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type={type}
        step={step}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900"
      />
    </label>
  );
}

function SaveButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
    >
      {pending ? "Saving…" : label}
    </button>
  );
}

export function ProductForm({
  action,
  suppliers,
  product,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  suppliers: Supplier[];
  product?: Product;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});

  return (
    <form action={formAction} className="max-w-2xl">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" name="name" required defaultValue={product?.name} />
        <Field label="Category" name="category" defaultValue={product?.category ?? ""} placeholder="Tires, Drivetrain…" />
        <Field label="SKU" name="sku" required defaultValue={product?.sku} />
        <Field label="Barcode" name="barcode" defaultValue={product?.barcode ?? ""} placeholder="Optional" />

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Supplier</span>
          <select
            name="supplierId"
            defaultValue={product?.supplierId ?? ""}
            className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900"
          >
            <option value="">— None —</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <div />

        <Field label="Cost price (DKK)" name="cost" required step="0.01" type="number" defaultValue={product ? (product.costMinor / 100).toFixed(2) : ""} />
        <Field label="Sale price incl. VAT (DKK)" name="price" required step="0.01" type="number" defaultValue={product ? (product.priceMinor / 100).toFixed(2) : ""} />
        <Field label="Stock quantity" name="stockQty" required type="number" defaultValue={product?.stockQty ?? 0} />
        <Field label="Reorder point" name="reorderPoint" required type="number" defaultValue={product?.reorderPoint ?? 0} />
      </div>

      {state.error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <div className="mt-6 flex items-center gap-3">
        <SaveButton label={product ? "Save changes" : "Create product"} />
        <Link href="/inventory" className="text-sm font-medium text-slate-500 hover:underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
