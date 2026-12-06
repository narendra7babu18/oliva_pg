"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Search, Users } from "lucide-react";
import ProfileMenu from "@/components/ProfileMenu";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import AccountHeroBackground from "@/components/AccountHeroBackground";

type Account = {
  userId: string;
  username: string;
  fullName: string;
  phone: string | null;
  role: "resident" | "supervisor" | "owner";
  status: string;
  aadhaarLast4: string;
  joiningDate: string;
  roomNumber: string;
  joiningStatus: string;
  paymentStatus: string;
};

function formatAccountDate(value: string) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00+05:30`);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
}

export default function OwnerDashboard() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [error, setError] = useState("");
  const [residentSearch, setResidentSearch] = useState("");
  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(null);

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
  const residents = accounts?.filter(account => account.role === "resident") ?? [];
  const normalizedResidentSearch = residentSearch.trim().toLowerCase();
  const filteredResidents = residents.filter(resident =>
    `${resident.fullName} ${resident.username}`.toLowerCase().includes(normalizedResidentSearch),
  );
  const metrics = [
    { label: "Active residents", value: activeCount("resident") },
    { label: "Active supervisors", value: activeCount("supervisor") },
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
              <p className="flex items-center gap-2 text-sm font-medium text-[#667168]"><Users size={16}/>{metric.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#173d31]">{error || accounts === null ? "—" : metric.value}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Resident details</h2>
              <p className="mt-1 text-sm text-[#667168]">Resident accounts and their current joining and payment status.</p>
            </div>
          </div>

          {residents.length > 0 && (
            <label className="mt-5 flex max-w-xl items-center gap-3 rounded-xl border border-[#b9c1b7] px-4">
              <Search size={18} className="shrink-0 text-[#667168]" />
              <input
                value={residentSearch}
                onChange={event => {
                  setResidentSearch(event.target.value);
                  setSelectedResidentId(null);
                }}
                className="w-full py-3 outline-none"
                placeholder="Search residents by name"
                aria-label="Search residents by name"
              />
            </label>
          )}

          {accounts === null && !error && <p className="mt-6 text-sm text-[#667168]">Loading resident details...</p>}
          {accounts !== null && residents.length === 0 && <p className="mt-6 rounded-xl bg-[#f4f6f1] p-5 text-sm text-[#667168]">No resident accounts are available.</p>}
          {residents.length > 0 && filteredResidents.length === 0 && <p className="mt-6 rounded-xl bg-[#f4f6f1] p-5 text-sm text-[#667168]">No residents match your search.</p>}
          {filteredResidents.length > 0 && (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {filteredResidents.map(resident => (
                <article key={resident.userId} className="rounded-2xl border border-[#e7ebe4] bg-[#fbfcfa] p-5">
                  <button
                    type="button"
                    onClick={() => setSelectedResidentId(selectedResidentId === resident.userId ? null : resident.userId)}
                    className="flex w-full items-center justify-between gap-3 text-left"
                    aria-expanded={selectedResidentId === resident.userId}
                    aria-controls={`resident-details-${resident.userId}`}
                  >
                    <span className="truncate text-lg font-bold">{resident.fullName}</span>
                    <ChevronDown size={20} className={`shrink-0 text-[#667168] transition-transform ${selectedResidentId === resident.userId ? "rotate-180" : ""}`} />
                  </button>
                  {selectedResidentId === resident.userId && (
                    <div id={`resident-details-${resident.userId}`} className="mt-4 border-t border-[#e7ebe4] pt-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm text-[#667168]">{resident.username}{resident.phone ? ` · ${resident.phone}` : ""}</p>
                          <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${resident.status === "active" ? "bg-[#e6f2e7] text-[#27613b]" : resident.status === "hold" ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-700"}`}>
                            {resident.status === "hold" ? "On hold" : resident.status}
                          </p>
                        </div>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div><dt className="text-xs text-[#748076]">Room</dt><dd className="mt-1 font-semibold">{resident.roomNumber || "Not assigned"}</dd></div>
                        <div><dt className="text-xs text-[#748076]">Joining date</dt><dd className="mt-1 font-semibold">{formatAccountDate(resident.joiningDate)}</dd></div>
                        <div><dt className="text-xs text-[#748076]">Joining status</dt><dd className="mt-1 font-semibold">{resident.joiningStatus || "—"}</dd></div>
                        <div><dt className="text-xs text-[#748076]">Payment</dt><dd className="mt-1 font-semibold">{resident.paymentStatus || "—"}</dd></div>
                        {resident.aadhaarLast4 && <div><dt className="text-xs text-[#748076]">Aadhaar</dt><dd className="mt-1 font-mono font-semibold">•••• {resident.aadhaarLast4}</dd></div>}
                      </dl>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      <AccountTaskbar role="owner" active="residents" />
    </main>
  );
}
