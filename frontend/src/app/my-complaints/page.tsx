"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, MessageSquare } from "lucide-react";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import ProfileMenu from "@/components/ProfileMenu";

type Complaint = {
  id: string;
  category: string;
  description: string;
  status: string;
  createdAt: string;
};

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadComplaints() {
      try {
        const response = await fetch("/api/complaints", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) {
          setError(result.error || "Could not load your complaints.");
          return;
        }
        setComplaints(result.complaints);
      } catch {
        setError("Could not load your complaints. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    void loadComplaints();
  }, []);

  return (
    <main className="relative isolate min-h-screen bg-transparent px-5 py-8 pb-28 text-[#111827]">
      <AccountBackdrop />
      <div className="relative z-10 mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold text-[#173d31]">
            <ArrowLeft size={17} />Back to dashboard
          </Link>
          <ProfileMenu role="resident" variant="more" />
        </div>
        <section className="mt-8 rounded-[28px] bg-white p-7 shadow-xl shadow-[#173d31]/5 md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#8a6829]">Resident support</p>
              <h1 className="mt-2 text-3xl font-bold">My complaints</h1>
            </div>
            <Link href="/complaint" className="rounded-xl bg-[#173d31] px-5 py-3 text-sm font-bold text-white">
              Raise other complaint
            </Link>
          </div>
          {loading && <p className="mt-8 text-sm text-[#667168]">Loading your complaints...</p>}
          {error && <p role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>}
          {!loading && !error && complaints.length === 0 && (
            <div className="mt-8 rounded-2xl bg-[#f4f6f1] p-6 text-center">
              <MessageSquare className="mx-auto text-[#52705d]" size={28} />
              <p className="mt-3 font-bold">No complaints yet</p>
              <p className="mt-1 text-sm text-[#667168]">Complaints you submit will appear here.</p>
            </div>
          )}
          {!loading && !error && complaints.length > 0 && (
            <ul className="mt-8 space-y-4">
              {complaints.map(complaint => (
                <li key={complaint.id} className="rounded-2xl border border-[#173d31]/10 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-bold">{complaint.category}</h2>
                    <span className="rounded-full bg-[#edf3e8] px-3 py-1 text-xs font-bold text-[#315945]">{complaint.status}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#4b5563]">{complaint.description}</p>
                  <p className="mt-3 text-xs text-[#667168]">{new Date(complaint.createdAt).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <AccountTaskbar role="resident" active="services" />
    </main>
  );
}
