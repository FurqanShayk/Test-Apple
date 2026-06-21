import Link from "next/link";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Placeholder used by feature stubs until their vertical slice is built. */
export function ComingSoon({
  feature,
  buildStep,
}: {
  feature: string;
  buildStep: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p className="text-lg font-semibold text-slate-700">{feature}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        This screen is scaffolded but not yet built. It lands in{" "}
        <span className="font-medium text-slate-700">{buildStep}</span>.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-block rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
