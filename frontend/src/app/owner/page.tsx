"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Building2, ClipboardList, CreditCard, UserRound, Users } from "lucide-react";
import ProfileMenu from "@/components/ProfileMenu";

type Account = {
  role: "resident" | "supervisor" | "owner";
  status: string;
};

const ownerLinks = [
  { label: "Profile", description: "View and update your owner account", href: "/account", icon: UserRound },
  { label: "Residents management", description: "Resident accounts and joining details", href: "/owner/users?view=residents", icon: Users },
  { label: "Supervisor activity", description: "Supervisor requests and activity", href: "/owner/users?view=requests", icon: ClipboardList },
  { label: "Payments status", description: "Review and update rent records", href: "/owner/users?view=payments", icon: CreditCard },
  { label: "Complaints", description: "Review and manage resident complaints", href: "/owner/users?view=complaints", icon: ClipboardList },
];

export default function OwnerDashboard() {
  const [accounts, setAccounts] = useState<(Account & { paymentStatus?: string; complaintStatus?: string })[]>([]);
  const [complaintCount, setComplaintCount] = useState(0);
  const [ownerReviewCount, setOwnerReviewCount] = useState(0);
  const [requestCount, setRequestCount] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/owner/users", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load owner totals.");
        setAccounts(result.users);
        setComplaintCount(result.complaints.filter((complaint: { Status: string }) => !["resolved", "closed", "solved"].includes(complaint.Status.toLowerCase())).length);
        setOwnerReviewCount(result.complaints.filter((complaint: { Status: string }) => complaint.Status === "Completed - Pending Owner").length);
        setRequestCount(result.requests.filter((item: { Status: string }) => item.Status.toLowerCase() === "pending").length);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Could not load owner totals."));
  }, []);

  const activeCount = (role: Account["role"]) => accounts.filter(account => account.role === role && account.status === "active").length;
  const metrics = [
    { label: "Residents · active / total", value: `${activeCount("resident")} / ${accounts.filter(account => account.role === "resident").length}`, icon: Users },
    { label: "Supervisors · active / total", value: `${activeCount("supervisor")} / ${accounts.filter(account => account.role === "supervisor").length}`, icon: Users },
    { label: "Residents with payment not recorded", value: accounts.filter(account => account.role === "resident" && account.paymentStatus === "Not recorded").length, icon: CreditCard },
    { label: "Open complaints", value: complaintCount, icon: ClipboardList },
    { label: "Completed work awaiting owner closure", value: ownerReviewCount, icon: ClipboardList },
    { label: "Pending supervisor requests", value: requestCount, icon: ClipboardList },
  ];

  return (
    <main className="min-h-screen bg-[#f4f6f1] px-5 py-9 text-[#111827]">
      <div className="mx-auto max-w-6xl">
        <header className="rounded-3xl bg-[#173d31] p-7 text-white md:p-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d9bd75]">Oliva Mens &amp; Colive</p>
              <h1 className="mt-3 text-3xl font-bold md:text-4xl">Owner</h1>
              <p className="mt-2 text-white/75">Manage accounts and review current account limits.</p>
            </div>
            <ProfileMenu role="owner" />
          </div>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 font-bold text-red-800">{error}</p>}

        <section aria-label="Account overview" className="mt-6 grid gap-4 sm:grid-cols-3">
          {metrics.map(metric => (
            <article key={metric.label} className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-medium text-[#667168]"><metric.icon size={16}/>{metric.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#173d31]">{error ? "—" : metric.value}</p>
            </article>
          ))}
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-bold">Account management</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Link href="/owner/users" className="group flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex items-center gap-4"><Users className="text-[#315945]" /><span><strong className="block">Account directory</strong><span className="mt-1 block text-sm text-[#667168]">View and export resident and staff accounts</span></span></span>
              <ArrowRight className="text-[#667168] transition group-hover:translate-x-1" />
            </Link>
            <Link href="/manage-users" className="group flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex items-center gap-4"><Building2 className="text-[#315945]" /><span><strong className="block">Create an account</strong><span className="mt-1 block text-sm text-[#667168]">Add residents or invite management accounts</span></span></span>
              <ArrowRight className="text-[#667168] transition group-hover:translate-x-1" />
            </Link>
          </div>
        </section>

        <section className="mt-8 pb-8">
          <h2 className="text-xl font-bold">Quick access</h2>
          <nav aria-label="Owner dashboard sections" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ownerLinks.map(({ label, description, href, icon: Icon }) => (
              <Link key={label} href={href} className="group flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="flex items-center gap-3"><Icon className="shrink-0 text-[#315945]" /><span><strong className="block">{label}</strong><span className="mt-1 block text-sm text-[#667168]">{description}</span></span></span>
                <ArrowRight className="shrink-0 text-[#667168] transition group-hover:translate-x-1" />
              </Link>
            ))}
          </nav>
        </section>
      </div>
    </main>
  );
}
