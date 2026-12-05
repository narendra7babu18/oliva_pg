"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Download, UserX } from "lucide-react";

type UserRow = {
  userId: string;
  username: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  createdAt: string;
  roomNumber: string;
  monthlyRent: string | number;
  joiningStatus: string;
  paymentStatus: string;
  complaintStatus: string;
  complaintCount: number;
};

type ReportRecord = Record<string, string>;
type ViewTab = "residents" | "supervisors" | "payments" | "complaints" | "requests";

export default function OwnerUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [complaints, setComplaints] = useState<ReportRecord[]>([]);
  const [payments, setPayments] = useState<ReportRecord[]>([]);
  const [requests, setRequests] = useState<ReportRecord[]>([]);
  const [tab, setTab] = useState<ViewTab>("residents");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/owner/users", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load management records.");
    setUsers(result.users);
    setComplaints(result.complaints);
    setPayments(result.payments);
    setRequests(result.requests);
  }, []);

  useEffect(() => {
    fetch("/api/owner/users", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load management records.");
        setUsers(result.users);
        setComplaints(result.complaints);
        setPayments(result.payments);
        setRequests(result.requests);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Could not load management records."));
  }, []);

  async function updateStatus(type: string, id: string, status: string) {
    setError("");
    setBusy(id);
    try {
      const response = await fetch("/api/owner/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update status.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update status.");
    } finally {
      setBusy("");
    }
  }

  const tabs: { id: ViewTab; label: string }[] = [
    { id: "residents", label: `Residents (${users.filter(user => user.role === "resident").length})` },
    { id: "supervisors", label: `Supervisors (${users.filter(user => user.role === "supervisor").length})` },
    { id: "payments", label: `Payments (${payments.length})` },
    { id: "complaints", label: `Complaints (${complaints.length})` },
    { id: "requests", label: `Supervisor requests (${requests.length})` },
  ];

  return (
    <main className="min-h-screen bg-[#f4f6f1] px-5 py-9 text-[#111827]">
      <div className="mx-auto max-w-6xl">
        <Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold text-[#173d31]"><ArrowLeft size={17}/>Back to dashboard</Link>
        <section className="mt-7 rounded-3xl bg-white p-6 shadow-xl md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><h1 className="text-3xl font-bold">Owner management</h1><p className="mt-2 text-[#4b5563]">Resident and supervisor details, payment, complaint, and request status.</p></div>
            <a href="/api/owner/users?format=xlsx" className="inline-flex items-center gap-2 rounded-xl bg-[#173d31] px-4 py-3 font-bold text-white"><Download size={18}/>Export Excel report</a>
          </div>
          {error&&<p className="mt-6 rounded-xl bg-red-50 p-4 font-bold text-red-800">{error}</p>}
          <nav aria-label="Owner status views" className="mt-6 flex flex-wrap gap-2">
            {tabs.map(item => <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`rounded-full px-4 py-2 text-sm font-bold ${tab === item.id ? "bg-[#173d31] text-white" : "bg-[#edf3e8] text-[#173d31]"}`}>{item.label}</button>)}
          </nav>
          <div className="mt-5 overflow-x-auto">
            {tab === "residents" && <table className="w-full min-w-[1050px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>            {["Login ID","Resident","Room","Joining","Payment","Complaints","Account","Action"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{users.filter(user => user.role === "resident").map(user=><tr key={user.userId} className="border-b border-[#edf0ea]"><td className="px-3 py-3 font-bold">{user.username}</td><td className="px-3 py-3">{user.fullName}<span className="block text-xs text-[#667168]">{user.phone || user.email || "No contact details"}</span></td>            <td className="px-3 py-3">{user.roomNumber || "Not assigned"}</td><td className="px-3 py-3">{user.joiningStatus}</td><td className="px-3 py-3">{user.paymentStatus}</td><td className="px-3 py-3">{user.complaintStatus} ({user.complaintCount})</td><td className="px-3 py-3 capitalize">{user.status}</td><td className="px-3 py-3">{user.status === "active" && <button type="button" disabled={busy === user.userId} onClick={() => updateStatus("user", user.userId, "inactive")} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 font-bold text-red-700 disabled:opacity-50"><UserX size={15}/>{busy === user.userId ? "Removing..." : "Remove"}</button>}</td></tr>)}</tbody></table>}
            {tab === "supervisors" && <table className="w-full min-w-[800px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Supervisor","Login ID","Email","Phone","Account status","Requests"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{users.filter(user => user.role === "supervisor").map(user=><tr key={user.userId} className="border-b border-[#edf0ea]"><td className="px-3 py-3 font-bold">{user.fullName}</td><td className="px-3 py-3">{user.username}</td><td className="px-3 py-3">{user.email || "—"}</td><td className="px-3 py-3">{user.phone || "—"}</td><td className="px-3 py-3 capitalize">{user.status}</td><td className="px-3 py-3">{requests.filter(request => request["Supervisor ID"] === user.userId).length}</td></tr>)}</tbody></table>}
            {tab === "payments" && <table className="w-full min-w-[750px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Resident","Login ID","Amount","Status","Update status"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{payments.map(row=><tr key={row["Payment ID"] || `${row["Resident ID"]}-${row.Timestamp}`} className="border-b border-[#edf0ea]"><td className="px-3 py-3 font-bold">{row.Resident || row["Resident ID"]}</td><td className="px-3 py-3">{row["Login ID"] || "—"}</td><td className="px-3 py-3">{row.Amount || "—"}</td><td className="px-3 py-3">{row.Status}</td><td className="px-3 py-3">{row["Payment ID"] ? <select aria-label={`Update payment ${row["Payment ID"]}`} disabled={busy === row["Payment ID"]} value={row.Status || "Unpaid"} onChange={event => updateStatus("payment", row["Payment ID"], event.target.value)} className="rounded-lg border border-[#b9c1b7] p-2"><option>Unpaid</option><option>Paid</option></select> : <span className="text-[#667168]">No payment ID</span>}</td></tr>)}</tbody></table>}
            {tab === "complaints" && <table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Resident","Category","Details","Assigned supervisor","Status","Update status"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{complaints.map(row=><tr key={row["Complaint ID"]} className="border-b border-[#edf0ea]"><td className="px-3 py-3">{row.Resident || row["Resident ID"]}</td><td className="px-3 py-3">{row.Category}</td><td className="max-w-xs px-3 py-3">{row.Description}</td><td className="px-3 py-3">{row.Supervisor || "Unassigned"}</td><td className="px-3 py-3">{row.Status}</td><td className="px-3 py-3"><select aria-label={`Update complaint ${row["Complaint ID"]}`} disabled={busy === row["Complaint ID"]} value={row.Status || "Open"} onChange={event => updateStatus("complaint", row["Complaint ID"], event.target.value)} className="rounded-lg border border-[#b9c1b7] p-2"><option>Open</option><option>In Progress</option><option>Resolved</option></select></td></tr>)}</tbody></table>}
            {tab === "requests" && <table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Supervisor","Item","Details","Status","Update status"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{requests.map(row=><tr key={row["Request ID"]} className="border-b border-[#edf0ea]"><td className="px-3 py-3">{row.Supervisor || row["Supervisor ID"]}</td><td className="px-3 py-3 font-bold">{row.Item}</td><td className="px-3 py-3">{row.Details}</td><td className="px-3 py-3">{row.Status}</td><td className="px-3 py-3"><select aria-label={`Update request ${row["Request ID"]}`} disabled={busy === row["Request ID"]} value={row.Status || "Pending"} onChange={event => updateStatus("request", row["Request ID"], event.target.value)} className="rounded-lg border border-[#b9c1b7] p-2"><option>Pending</option><option>Approved</option><option>Completed</option><option>Rejected</option></select></td></tr>)}</tbody></table>}
            {(tab === "payments" && !payments.length || tab === "complaints" && !complaints.length || tab === "requests" && !requests.length || tab === "residents" && !users.some(user => user.role === "resident") || tab === "supervisors" && !users.some(user => user.role === "supervisor")) && <p className="py-8 text-center text-[#4b5563]">No records are available in this section yet.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
