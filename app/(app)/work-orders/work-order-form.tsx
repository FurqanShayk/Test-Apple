"use client";

import Link from "next/link";
import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createWorkOrder, type FormState } from "./actions";

type Bike = { id: string; make: string; model: string };
type Customer = { id: string; name: string; bikes: Bike[] };

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
      {pending ? "Creating…" : "Create work order"}
    </button>
  );
}

export function WorkOrderForm({ customers }: { customers: Customer[] }) {
  const [state, formAction] = useActionState<FormState, FormData>(createWorkOrder, {});
  const [customerId, setCustomerId] = useState("");
  const bikes = customers.find((c) => c.id === customerId)?.bikes ?? [];

  return (
    <form action={formAction} className="max-w-xl">
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Customer</span>
          <select name="customerId" required value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900">
            <option value="">— Choose customer —</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Bike (optional)</span>
          <select name="bikeId" disabled={!customerId} className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900 disabled:bg-slate-50">
            <option value="">— No specific bike —</option>
            {bikes.map((b) => (
              <option key={b.id} value={b.id}>{b.make} {b.model}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Problem description</span>
          <textarea name="problemDescription" required rows={4} placeholder="Rear brake rubbing, wants a full service…" className="rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900" />
        </label>
      </div>

      {state.error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}

      <div className="mt-6 flex items-center gap-3">
        <Save />
        <Link href="/work-orders" className="text-sm font-medium text-slate-500 hover:underline">Cancel</Link>
      </div>
    </form>
  );
}
