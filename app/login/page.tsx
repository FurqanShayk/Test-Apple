import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  // Already signed in? Skip the form.
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="WrenchOS" className="h-14 w-14" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">WrenchOS</h1>
            <p className="text-sm text-slate-500">Bike shop point of sale</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <LoginForm />
        </div>

        <p className="mt-6 rounded-xl bg-slate-100 p-3 text-center text-xs text-slate-500">
          Demo logins (password <span className="font-mono">password123</span>):
          <br />
          owner@wrenchos.dk · mechanic@wrenchos.dk
        </p>
      </div>
    </main>
  );
}
