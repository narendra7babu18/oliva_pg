"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ClipboardList, Settings, Users } from "lucide-react";
import ProfileMenu from "@/components/ProfileMenu";

type AssignedWork = {
  "Complaint ID": string;
  Resident: string;
  Category: string;
  Description: string;
  Status: string;
};

export default function SupervisorDashboard() {
  const [work, setWork] = useState<AssignedWork[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const loadWork = useCallback(async () => {
    const response = await fetch("/api/owner/users", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load assigned work.");
    setWork(result.complaints);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/owner/users", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load assigned work.");
        if (!cancelled) setWork(result.complaints);
      })
      .catch(reason => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load assigned work.");
      });
    return () => { cancelled = true; };
  }, []);

  async function updateWork(id: string, status: "Completed - Pending Owner" | "Incomplete") {
    if (!window.confirm(`Confirm marking this assigned work as "${status}"?`)) return;
    setError("");
    setBusy(id);
    try {
      const response = await fetch("/api/owner/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "complaint", id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update assigned work.");
      await loadWork();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update assigned work.");
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f6f1] px-5 py-9 text-[#111827]">
      <div className="mx-auto max-w-6xl">
        <header className="rounded-3xl bg-[#173d31] p-7 text-white md:p-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d9bd75]">Oliva Mens &amp; Colive</p>
              <h1 className="mt-3 text-3xl font-bold md:text-4xl">Supervisor dashboard</h1>
              <p className="mt-2 text-white/75">Review assigned resident work and report completion to the owner.</p>
            </div>
            <ProfileMenu role="supervisor" />
          </div>
        </header>

        <section className="mt-8">
          <h2 className="text-xl font-bold">Available actions</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Link href="/owner/users" className="group flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex items-center gap-4"><Users className="text-[#315945]" /><span><strong className="block">Account directory</strong><span className="mt-1 block text-sm text-[#667168]">Search resident and supervisor accounts</span></span></span>
              <ArrowRight className="text-[#667168] transition group-hover:translate-x-1" />
            </Link>
            <Link href="/account" className="group flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex items-center gap-4"><Settings className="text-[#315945]" /><span><strong className="block">My account</strong><span className="mt-1 block text-sm text-[#667168]">Change your login ID, name, or password</span></span></span>
              <ArrowRight className="text-[#667168] transition group-hover:translate-x-1" />
            </Link>
          </div>
        </section>

        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3"><ClipboardList className="text-[#315945]" /><div><h2 className="text-xl font-bold">Assigned work</h2><p className="mt-1 text-sm text-[#667168]">Completed work is sent to the owner for final closure.</p></div></div>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 font-bold text-red-800">{error}</p>}
          {!error && work.length === 0 && <p className="mt-5 rounded-xl bg-[#f4f6f1] p-5 text-sm text-[#667168]">No work has been assigned to your account.</p>}
          {work.length > 0 && <div className="mt-5 space-y-3">
            {work.map(item => (
              <article key={item["Complaint ID"]} className="rounded-xl border border-[#edf0ea] p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{item.Category} · {item.Resident}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#4b5563]">{item.Description}</p>
                    <p className="mt-2 text-xs text-[#667168]">Status: <strong>{item.Status}</strong></p>
                  </div>
                  {!["Completed - Pending Owner", "Closed"].includes(item.Status) && <div className="flex shrink-0 gap-2">
                    <button type="button" disabled={busy === item["Complaint ID"]} onClick={() => updateWork(item["Complaint ID"], "Completed - Pending Owner")} className="rounded-lg bg-[#173d31] px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Mark completed</button>
                    <button type="button" disabled={busy === item["Complaint ID"]} onClick={() => updateWork(item["Complaint ID"], "Incomplete")} className="rounded-lg border border-[#b9c1b7] px-3 py-2 text-sm font-bold text-[#173d31] disabled:opacity-50">Mark incomplete</button>
                  </div>}
                  {["Completed - Pending Owner", "Closed"].includes(item.Status) && <span className="rounded-full bg-[#edf3e8] px-3 py-2 text-sm font-bold text-[#315945]">{item.Status === "Closed" ? "Closed by owner" : "Sent to owner"}</span>}
                </div>
              </article>
            ))}
          </div>}
        </section>
      </div>
    </main>
  );
}
