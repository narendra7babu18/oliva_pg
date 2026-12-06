"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ClipboardList } from "lucide-react";
import ProfileMenu from "@/components/ProfileMenu";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import AccountHeroBackground from "@/components/AccountHeroBackground";

type AssignedWork = {
  "Complaint ID": string;
  Resident: string;
  Category: string;
  Description: string;
  Status: string;
};

type Account = {
  role: "resident" | "supervisor" | "owner";
  status: string;
};

type SupervisorSection = "home" | "work" | "requests";

function getSupervisorSection(): SupervisorSection {
  const section = new URLSearchParams(window.location.search).get("section");
  return section === "home" || section === "work" || section === "requests" ? section : "home";
}

function getServerSupervisorSection(): SupervisorSection {
  return "home";
}

function subscribeToSupervisorSection(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

export default function SupervisorDashboard() {
  const [work, setWork] = useState<AssignedWork[]>([]);
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const requestedSection = useSyncExternalStore(subscribeToSupervisorSection, getSupervisorSection, getServerSupervisorSection);
  const [sectionOverride, setSectionOverride] = useState<SupervisorSection | null>(null);
  const selectedSection = sectionOverride ?? requestedSection;
  const [requestItem, setRequestItem] = useState("");
  const [requestDetails, setRequestDetails] = useState("");
  const [requestError, setRequestError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [savingRequest, setSavingRequest] = useState(false);

  const loadWork = useCallback(async () => {
    const response = await fetch("/api/owner/users", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load assigned work.");
    setWork(result.complaints);
    setAccounts(result.users);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/owner/users", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load assigned work.");
        if (!cancelled) {
          setWork(result.complaints);
          setAccounts(result.users);
        }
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

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError("");
    setRequestMessage("");
    setSavingRequest(true);
    try {
      const response = await fetch("/api/supervisor/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item: requestItem, details: requestDetails }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit the request.");
      setRequestMessage("Your request has been sent to the owner.");
      setRequestItem("");
      setRequestDetails("");
    } catch (reason) {
      setRequestError(reason instanceof Error ? reason.message : "Could not submit the request.");
    } finally {
      setSavingRequest(false);
    }
  }

  const activeCount = (role: Account["role"]) => accounts?.filter(account => account.role === role && account.status === "active").length ?? 0;

  return (
    <main className="relative isolate min-h-screen bg-transparent px-5 py-9 pb-28 text-[#111827]">
      <AccountBackdrop />
      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="relative isolate rounded-3xl bg-[#173d31] p-7 text-white md:p-10">
          <AccountHeroBackground />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d9bd75]">Oliva Mens &amp; Colive</p>
              <h1 className="mt-3 text-3xl font-bold md:text-4xl">Supervisor dashboard</h1>
              <p className="mt-2 text-white/75">Current active resident and supervisor accounts.</p>
            </div>
            <ProfileMenu role="supervisor" variant="more" />
          </div>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 font-bold text-red-800">{error}</p>}

        {selectedSection === "home" && <section className="mt-8">
          <h2 className="text-xl font-bold">Active accounts</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl bg-white p-6 shadow-sm"><p className="text-sm font-medium text-[#667168]">Active residents</p><p className="mt-2 text-3xl font-bold text-[#173d31]">{accounts === null || error ? "—" : activeCount("resident")}</p></article>
            <article className="rounded-2xl bg-white p-6 shadow-sm"><p className="text-sm font-medium text-[#667168]">Active supervisors</p><p className="mt-2 text-3xl font-bold text-[#173d31]">{accounts === null || error ? "—" : activeCount("supervisor")}</p></article>
          </div>
        </section>}

        {selectedSection === "work" && <section id="assigned-work" className="mt-8 scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3"><ClipboardList className="text-[#315945]" /><div><h2 className="text-xl font-bold">Assigned work</h2><p className="mt-1 text-sm text-[#667168]">Completed work is sent to the owner for final closure.</p></div></div>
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
        </section>}

        {selectedSection === "requests" && <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Send a request to the owner</h2>
          <p className="mt-2 text-sm text-[#667168]">Use this section to request supplies, maintenance, or other supervisor support.</p>
          <form onSubmit={submitRequest} className="mt-5 space-y-4">
            <label className="block text-sm font-bold">Request item
              <input value={requestItem} onChange={event => setRequestItem(event.target.value)} required maxLength={100} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" />
            </label>
            <label className="block text-sm font-bold">Details
              <textarea value={requestDetails} onChange={event => setRequestDetails(event.target.value)} required maxLength={1000} rows={4} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" />
            </label>
            <button type="submit" disabled={savingRequest} className="rounded-xl bg-[#173d31] px-5 py-3 font-bold text-white disabled:opacity-50">{savingRequest ? "Sending..." : "Send request"}</button>
          </form>
          {requestError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 font-bold text-red-800">{requestError}</p>}
          {requestMessage && <p role="status" className="mt-4 rounded-xl bg-[#edf3e8] p-4 font-bold text-[#173d31]">{requestMessage}</p>}
        </section>}
      </div>
      <AccountTaskbar
        role="supervisor"
        active={selectedSection}
        onSelectSection={section => {
          if (section === "home" || section === "work" || section === "requests") setSectionOverride(section);
        }}
      />
    </main>
  );
}
