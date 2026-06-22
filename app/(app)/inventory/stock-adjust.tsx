"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "./actions";

function Btn({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl border border-slate-300 px-4 py-2.5 font-medium hover:bg-slate-100 disabled:opacity-60"
    >
      {pending ? "…" : label}
    </button>
  );
}

export function StockAdjust({
  action,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-slate-700">Adjust stock by</span>
        <input
          name="delta"
          type="number"
          defaultValue={1}
          className="w-32 rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900"
        />
      </label>
      <Btn label="Apply (+/−)" />
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <p className="w-full text-xs text-slate-400">
        Use a negative number to remove stock (e.g. damaged parts). Receiving a PO adds stock automatically.
      </p>
    </form>
  );
}
