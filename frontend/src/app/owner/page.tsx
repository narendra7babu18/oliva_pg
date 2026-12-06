"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import ProfileMenu from "@/components/ProfileMenu";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import AccountHeroBackground from "@/components/AccountHeroBackground";

type Account = {
  role: "resident" | "supervisor" | "owner";
  status: string;
};

export default function OwnerDashboard() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/owner/users", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load owner totals.");
        setAccounts(result.users);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Could not load owner totals."));
  }, []);

  const activeCount = (role: Account["role"]) => accounts?.filter(account => account.role === role && account.status === "active").length ?? 0;
  const metrics = [
    { label: "Active residents", value: activeCount("resident"), icon: Users },
    { label: "Active supervisors", value: activeCount("supervisor"), icon: Users },
  ];

  return (
    <main className="relative isolate min-h-screen bg-transparent px-5 py-9 pb-28 text-[#111827]">
      <AccountBackdrop />
      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="relative isolate rounded-3xl bg-[#173d31] p-7 text-white md:p-10">
          <AccountHeroBackground />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d9bd75]">Oliva Mens &amp; Colive</p>
              <h1 className="mt-3 text-3xl font-bold md:text-4xl">Owner</h1>
              <p className="mt-2 text-white/75">Current active resident and supervisor accounts.</p>
            </div>
            <ProfileMenu role="owner" variant="more" />
          </div>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 font-bold text-red-800">{error}</p>}

        <section aria-label="Active accounts" className="mt-6 grid gap-4 sm:grid-cols-2">
          {metrics.map(metric => (
            <article key={metric.label} className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-medium text-[#667168]"><metric.icon size={16}/>{metric.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#173d31]">{error || accounts === null ? "—" : metric.value}</p>
            </article>
          ))}
        </section>

      </div>
      <AccountTaskbar role="owner" />
    </main>
  );
}
