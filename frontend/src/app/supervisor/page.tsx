"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ClipboardList, Settings, Users } from "lucide-react";
import ProfileMenu from "@/components/ProfileMenu";

export default function SupervisorDashboard() {
  const [item, setItem] = useState("");
  const [details, setDetails] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/supervisor/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, details }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit request.");
      setItem("");
      setDetails("");
      setMessage(`Request submitted (${result.status}).`);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not submit request.");
    } finally {
      setSaving(false);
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
              <p className="mt-2 text-white/75">Resident account support and daily operations.</p>
            </div>
            <ProfileMenu role="supervisor" />
          </div>
        </header>

        <section className="mt-8">
          <h2 className="text-xl font-bold">Available actions</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Link href="/manage-users" className="group flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex items-center gap-4"><Users className="text-[#315945]" /><span><strong className="block">Create resident account</strong><span className="mt-1 block text-sm text-[#667168]">Supervisors can create resident accounts only</span></span></span>
              <ArrowRight className="text-[#667168] transition group-hover:translate-x-1" />
            </Link>
            <article className="flex items-center gap-4 rounded-2xl bg-white p-6 shadow-sm">
              <ClipboardList className="text-[#315945]" />
              <span><strong className="block">Assigned work</strong><span className="mt-1 block text-sm text-[#667168]">Review resident complaints and follow-ups with the owner.</span></span>
            </article>
            <Link href="/account" className="group flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex items-center gap-4"><Settings className="text-[#315945]" /><span><strong className="block">My account</strong><span className="mt-1 block text-sm text-[#667168]">Change your login ID, name, or password</span></span></span>
              <ArrowRight className="text-[#667168] transition group-hover:translate-x-1" />
            </Link>
          </div>
        </section>
        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Request supplies or support</h2>
          <form onSubmit={submitRequest} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">Item or request<input required maxLength={100} value={item} onChange={event => setItem(event.target.value)} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" placeholder="Cleaning supplies"/></label>
            <label className="text-sm font-bold sm:col-span-2">Details<textarea required maxLength={1000} value={details} onChange={event => setDetails(event.target.value)} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" rows={3}/></label>
            <button disabled={saving} className="rounded-xl bg-[#173d31] px-5 py-3 font-bold text-white disabled:opacity-60 sm:col-span-2">{saving ? "Submitting..." : "Submit request"}</button>
          </form>
          {message && <p role="status" className="mt-4 rounded-xl bg-[#edf3e8] p-3 text-sm font-bold text-[#173d31]">{message}</p>}
        </section>
      </div>
    </main>
  );
}
