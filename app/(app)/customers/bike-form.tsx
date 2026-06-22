"use client";

import { useActionState, useRef, useEffect } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "./actions";

function Add() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-xl border border-slate-300 px-4 py-2.5 font-medium hover:bg-slate-100 disabled:opacity-60">
      {pending ? "Adding…" : "Add bike"}
    </button>
  );
}

export function BikeForm({
  action,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the form after a successful add (no error returned).
  useEffect(() => {
    if (state && !state.error) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-600">Make</span>
        <input name="make" required placeholder="Trek" className="w-32 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-600">Model</span>
        <input name="model" required placeholder="Domane" className="w-36 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-600">Year</span>
        <input name="year" type="number" placeholder="2022" className="w-24 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900" />
      </label>
      <label className="flex flex-1 flex-col gap-1">
        <span className="text-xs font-medium text-slate-600">Notes</span>
        <input name="notes" placeholder="Di2, tubeless…" className="w-full min-w-40 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900" />
      </label>
      <Add />
      {state.error && <p className="w-full text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
