"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "./actions";

type Supplier = { id: string; name: string; email: string | null; phone: string | null; leadTimeDays: number };

function Save({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
      {pending ? "Saving…" : label}
    </button>
  );
}

export function SupplierForm({
  action,
  supplier,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  supplier?: Supplier;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="max-w-xl">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium text-slate-700">Name</span>
          <input name="name" required defaultValue={supplier?.name} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input name="email" type="email" defaultValue={supplier?.email ?? ""} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Phone</span>
          <input name="phone" defaultValue={supplier?.phone ?? ""} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Lead time (days)</span>
          <input name="leadTimeDays" type="number" min={0} defaultValue={supplier?.leadTimeDays ?? 7} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
      </div>
      {state.error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="mt-6 flex items-center gap-3">
        <Save label={supplier ? "Save changes" : "Create supplier"} />
        <Link href="/suppliers" className="text-sm font-medium text-slate-500 hover:underline">Cancel</Link>
      </div>
    </form>
  );
}
