"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "./actions";

type Customer = { id: string; name: string; email: string | null; phone: string | null; notes: string | null };

function Save({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
      {pending ? "Saving…" : label}
    </button>
  );
}

export function CustomerForm({
  action,
  customer,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  customer?: Customer;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="max-w-xl">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium text-slate-700">Name</span>
          <input name="name" required defaultValue={customer?.name} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input name="email" type="email" defaultValue={customer?.email ?? ""} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Phone</span>
          <input name="phone" defaultValue={customer?.phone ?? ""} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium text-slate-700">Notes</span>
          <textarea name="notes" rows={3} defaultValue={customer?.notes ?? ""} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
      </div>
      {state.error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="mt-6 flex items-center gap-3">
        <Save label={customer ? "Save changes" : "Create customer"} />
        <Link href="/customers" className="text-sm font-medium text-slate-500 hover:underline">Cancel</Link>
      </div>
    </form>
  );
}
