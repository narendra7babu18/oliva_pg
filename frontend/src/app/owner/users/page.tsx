"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Download, Search, Trash2, UserX } from "lucide-react";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import ProfileMenu from "@/components/ProfileMenu";

type UserRow = {
  userId: string;
  username: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  createdAt: string;
  aadhaarLast4: string;
  joiningDate: string;
  roomNumber: string;
  monthlyRent: string | number;
  joiningStatus: string;
  paymentStatus: string;
  complaintStatus: string;
  complaintCount: number;
};

type ReportRecord = Record<string, string>;
type ViewTab = "residents" | "removed" | "supervisors" | "payments" | "complaints" | "requests";
const directoryViews: ViewTab[] = ["residents", "removed", "supervisors", "payments", "complaints", "requests"];

function getDirectoryView(): ViewTab {
  const view = new URLSearchParams(window.location.search).get("view");
  return directoryViews.find(value => value === view) ?? "residents";
}

function getServerDirectoryView(): ViewTab {
  return "residents";
}

function subscribeToDirectoryNavigation(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function formatAccountDate(value: string, dateOnly = false) {
  if (!value) return "—";
  const date = new Date(dateOnly ? `${value}T00:00:00+05:30` : value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
}

export default function OwnerUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [complaints, setComplaints] = useState<ReportRecord[]>([]);
  const [payments, setPayments] = useState<ReportRecord[]>([]);
  const [requests, setRequests] = useState<ReportRecord[]>([]);
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const initialView = useSyncExternalStore(subscribeToDirectoryNavigation, getDirectoryView, getServerDirectoryView);
  const [tabOverride, setTabOverride] = useState<ViewTab | null>(null);
  const tab = tabOverride ?? initialView;
  const [role, setRole] = useState<"" | "owner" | "supervisor">("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState("");
  const [paymentForm, setPaymentForm] = useState({ residentId: "", month: "", amount: "", status: "Unpaid" });
  const [paymentMessage, setPaymentMessage] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/owner/users", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load management records.");
    setUsers(result.users);
    setComplaints(result.complaints);
    setPayments(result.payments);
    setRequests(result.requests);
    setRole(result.role);
    setRecordsLoaded(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/owner/users", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load management records.");
        if (cancelled) return;
        setUsers(result.users);
        setComplaints(result.complaints);
        setPayments(result.payments);
        setRequests(result.requests);
        setRole(result.role);
        setRecordsLoaded(true);
      })
      .catch(reason => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load management records.");
      });
    return () => { cancelled = true; };
  }, []);

  async function updateStatus(type: string, id: string, status: string) {
    const action = type === "user"
      ? status === "hold" ? "place this resident on hold" : status === "inactive" ? "remove this resident" : "restore this resident"
      : `change this ${type} status to "${status}"`;
    if (!window.confirm(`Confirm you want to ${action}?`)) return;
    setError("");
    setSuccess("");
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

  async function deleteResident(userId: string) {
    const resident = users.find(user => user.userId === userId);
    if (!resident || !window.confirm(
      `Permanently delete ${resident.fullName} and their account, joining, payment, complaint, and registration records? This cannot be undone.`,
    )) return;
    setError("");
    setSuccess("");
    setBusy(userId);
    try {
      const response = await fetch("/api/owner/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not permanently delete resident.");
      setUsers(current => current.filter(user => user.userId !== userId));
      setComplaints(current => current.filter(row => row["Resident ID"] !== userId));
      setPayments(current => current.filter(row => row["Resident ID"] !== userId));
      setPaymentForm(current => current.residentId === userId ? { ...current, residentId: "" } : current);
      setSuccess(`${resident.fullName} and their associated records were permanently deleted.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not permanently delete resident.");
    } finally {
      setBusy("");
    }
  }

  async function assignComplaint(id: string, supervisorId: string) {
    const supervisorName = users.find(user => user.userId === supervisorId)?.fullName || "unassigned";
    if (!window.confirm(`Confirm assigning this complaint to ${supervisorName}?`)) return;
    setError("");
    setSuccess("");
    setBusy(id);
    try {
      const response = await fetch("/api/owner/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "assignment", id, supervisorId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not assign complaint.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not assign complaint.");
    } finally {
      setBusy("");
    }
  }

  async function recordPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const resident = users.find(user => user.userId === paymentForm.residentId);
    if (!resident || !window.confirm(`Record ${paymentForm.status.toLowerCase()} rent of ₹${paymentForm.amount} for ${resident.fullName}, ${paymentForm.month}?`)) return;
    setError("");
    setSuccess("");
    setPaymentMessage("");
    setSavingPayment(true);
    try {
      const response = await fetch("/api/owner/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...paymentForm, amount: Number(paymentForm.amount) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not record payment.");
      setPaymentMessage(`Payment record saved for ${paymentForm.month}.`);
      setPaymentForm(current => ({ ...current, month: "", amount: "" }));
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not record payment.");
    } finally {
      setSavingPayment(false);
    }
  }

  const normalizedSearch = search.trim().toLowerCase();
  const matches = (...values: unknown[]) => values.some(value => String(value ?? "").toLowerCase().includes(normalizedSearch));
  const activeResidents = users.filter(user => user.role === "resident" && user.status === "active" && matches(user.fullName, user.username, user.phone, user.email, user.roomNumber));
  const activeResidentCount = users.filter(user => user.role === "resident" && user.status === "active").length;
  const activeSupervisorCount = users.filter(user => user.role === "supervisor" && user.status === "active").length;
  const removedResidents = users.filter(user => user.role === "resident" && user.status !== "active" && matches(user.fullName, user.username, user.phone, user.email, user.roomNumber));
  const inactiveOrHeldResidents = users.filter(user => user.role === "resident" && user.status !== "active").length;
  const supervisors = users.filter(user => user.role === "supervisor" && matches(user.fullName, user.username, user.phone, user.email));
  const visibleComplaints = complaints.filter(row => matches(row.Resident, row.Category, row.Description, row.Supervisor, row.Status));
  const tabs: { id: ViewTab; label: string }[] = [
    { id: "residents", label: `Residents (${users.filter(user => user.role === "resident" && user.status === "active").length})` },
    { id: "removed", label: `Inactive / on hold (${inactiveOrHeldResidents})` },
    { id: "supervisors", label: `Supervisors (${users.filter(user => user.role === "supervisor").length})` },
    ...(role === "owner" ? [
      { id: "payments" as const, label: `Payments (${payments.length})` },
      { id: "requests" as const, label: `Supervisor requests (${requests.length})` },
    ] : []),
    { id: "complaints", label: `Assigned work (${complaints.length})` },
  ];
  const filteredPayments = payments.filter(row => matches(row.Resident, row["Login ID"], row.Amount, row.Status));
  const filteredRequests = requests.filter(row => matches(row.Supervisor, row.Item, row.Details, row.Status));
  const activeSection = role === "supervisor"
    ? tab === "complaints" ? "work" : "residents"
    : tab === "payments" ? "payments"
      : tab === "complaints" ? "complaints"
        : tab === "requests" ? "supervisor-activity" : "residents";
  const taskbarRole = role === "owner" || role === "supervisor" ? role : null;

  return (
    <main className="relative isolate min-h-screen bg-transparent px-5 py-9 pb-28 text-[#111827]">
      <AccountBackdrop />
      <div className="relative z-10 mx-auto max-w-6xl">
        <Link href={role === "supervisor" ? "/supervisor" : "/owner"} className="flex items-center gap-2 text-sm font-bold text-[#173d31]"><ArrowLeft size={17}/>Back to dashboard</Link>
        <section className="mt-7 rounded-3xl bg-white p-6 shadow-xl md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><h1 className="text-3xl font-bold">{role === "supervisor" ? "Supervisor account directory" : "Management"}</h1><p className="mt-2 text-[#4b5563]">Resident and supervisor details, account status, and work updates.</p></div>
            <div className="flex items-center gap-3">
              {role === "owner" && <a href="/api/owner/users?format=xlsx" className="inline-flex items-center gap-2 rounded-xl bg-[#173d31] px-4 py-3 font-bold text-white"><Download size={18}/>Export Excel report</a>}
              {taskbarRole && <ProfileMenu role={taskbarRole} variant="more" />}
            </div>
          </div>
          {error&&<p className="mt-6 rounded-xl bg-red-50 p-4 font-bold text-red-800">{error}</p>}
          {success&&<p role="status" className="mt-6 rounded-xl bg-[#edf3e8] p-4 font-bold text-[#173d31]">{success}</p>}
          {role === "owner" && tab === "residents" && <section aria-label="Active account totals" className="mt-6 grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl bg-[#f4f6f1] p-4"><p className="text-sm font-medium text-[#667168]">Active residents</p><p className="mt-1 text-2xl font-bold text-[#173d31]">{error ? "—" : recordsLoaded ? activeResidentCount : "…"}</p></article>
            <article className="rounded-xl bg-[#f4f6f1] p-4"><p className="text-sm font-medium text-[#667168]">Active supervisors</p><p className="mt-1 text-2xl font-bold text-[#173d31]">{error ? "—" : recordsLoaded ? activeSupervisorCount : "…"}</p></article>
          </section>}
          <label className="mt-6 flex items-center gap-3 rounded-xl border border-[#b9c1b7] px-4">
            <Search size={18} className="shrink-0 text-[#667168]" />
            <input value={search} onChange={event => setSearch(event.target.value)} className="w-full py-3 outline-none" placeholder="Search accounts, residents, or work" aria-label="Search account directory" />
          </label>
          <nav aria-label="Owner status views" className="mt-6 flex flex-wrap gap-2">
            {tabs.map(item => <button key={item.id} type="button" onClick={() => setTabOverride(item.id)} className={`rounded-full px-4 py-2 text-sm font-bold ${tab === item.id ? "bg-[#173d31] text-white" : "bg-[#edf3e8] text-[#173d31]"}`}>{item.label}</button>)}
          </nav>
          <div className="mt-5 overflow-x-auto">
            {(tab === "residents" || tab === "removed") && (
              <table className="w-full min-w-[1450px] text-left text-sm">
                <thead className="border-b text-[#4b5563]">
                  <tr>
                    {["Login ID", "Resident"].map(value => <th key={value} className="px-3 py-3 font-bold">{value}</th>)}
                    {role === "owner" && <th className="px-3 py-3 font-bold">Aadhaar</th>}
                    {["Room", "Account created", "Joining date", "Joining status", "Payment", "Complaint status", "Account", "Actions"].map(value => <th key={value} className="px-3 py-3 font-bold">{value}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {(tab === "residents" ? activeResidents : removedResidents).map(user => (
                    <tr key={user.userId} className="border-b border-[#edf0ea]">
                      <td className="px-3 py-3 font-bold">{user.username}</td>
                      <td className="px-3 py-3">{user.fullName}<span className="block text-xs text-[#667168]">{user.phone || user.email || "No contact details"}</span></td>
                      {role === "owner" && <td className="px-3 py-3 font-mono">{user.aadhaarLast4 ? `•••• •••• ${user.aadhaarLast4}` : "—"}</td>}
                      <td className="px-3 py-3">{user.roomNumber || "Not assigned"}</td>
                      <td className="whitespace-nowrap px-3 py-3">{formatAccountDate(user.createdAt)}</td>
                      <td className="whitespace-nowrap px-3 py-3">{formatAccountDate(user.joiningDate, true)}</td>
                      <td className="px-3 py-3">{user.joiningStatus}</td>
                      <td className="px-3 py-3">{user.paymentStatus}</td>
                      <td className="px-3 py-3">{user.complaintStatus} ({user.complaintCount})</td>
                      <td className="px-3 py-3 capitalize">{user.status === "hold" ? "On hold" : user.status}</td>
                      <td className="px-3 py-3">
                        {role === "owner" && (user.status === "active" ? (
                          <div className="flex items-center gap-2">
                            <button type="button" disabled={busy === user.userId} onClick={() => updateStatus("user", user.userId, "hold")} className="rounded-lg border border-amber-200 px-3 py-2 font-bold text-amber-800 disabled:opacity-50">{busy === user.userId ? "Updating..." : "Hold"}</button>
                            <button type="button" disabled={busy === user.userId} onClick={() => deleteResident(user.userId)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 font-bold text-red-700 disabled:opacity-50"><UserX size={15}/>{busy === user.userId ? "Deleting..." : "Remove"}</button>
                          </div>
                        ) : user.status === "hold" ? (
                          <div className="flex items-center gap-2">
                            <button type="button" disabled={busy === user.userId} onClick={() => updateStatus("user", user.userId, "active")} className="rounded-lg border border-green-200 px-3 py-2 font-bold text-green-800 disabled:opacity-50">{busy === user.userId ? "Updating..." : "Release hold"}</button>
                            <button type="button" disabled={busy === user.userId} onClick={() => deleteResident(user.userId)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 font-bold text-red-700 disabled:opacity-50"><UserX size={15}/>{busy === user.userId ? "Deleting..." : "Remove"}</button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button type="button" disabled={busy === user.userId} onClick={() => updateStatus("user", user.userId, "active")} className="rounded-lg border border-green-200 px-3 py-2 font-bold text-green-800 disabled:opacity-50">{busy === user.userId ? "Updating..." : "Restore"}</button>
                            <button type="button" disabled={busy === user.userId} onClick={() => deleteResident(user.userId)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 font-bold text-red-700 disabled:opacity-50"><Trash2 size={15}/>{busy === user.userId ? "Deleting..." : "Delete permanently"}</button>
                          </div>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {tab === "supervisors" && <table className="w-full min-w-[800px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Supervisor","Login ID","Email","Phone","Account status","Requests"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{supervisors.map(user=><tr key={user.userId} className="border-b border-[#edf0ea]"><td className="px-3 py-3 font-bold">{user.fullName}</td><td className="px-3 py-3">{user.username}</td><td className="px-3 py-3">{user.email || "—"}</td><td className="px-3 py-3">{user.phone || "—"}</td><td className="px-3 py-3 capitalize">{user.status}</td><td className="px-3 py-3">{requests.filter(request => request["Supervisor ID"] === user.userId).length}</td></tr>)}</tbody></table>}
            {tab === "payments" && <>
              <form onSubmit={recordPayment} className="mb-5 grid gap-3 rounded-xl bg-[#f4f6f1] p-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-sm font-bold">Resident<select required value={paymentForm.residentId} onChange={event => setPaymentForm(current => ({ ...current, residentId: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#b9c1b7] bg-white p-2.5 font-normal"><option value="">Select resident</option>{users.filter(user => user.role === "resident" && user.status === "active").map(user => <option key={user.userId} value={user.userId}>{user.fullName}</option>)}</select></label>
                <label className="text-sm font-bold">Rent month<input required type="month" value={paymentForm.month} onChange={event => setPaymentForm(current => ({ ...current, month: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#b9c1b7] bg-white p-2.5 font-normal" /></label>
                <label className="text-sm font-bold">Amount (₹)<input required type="number" min="1" max="10000000" step="0.01" value={paymentForm.amount} onChange={event => setPaymentForm(current => ({ ...current, amount: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#b9c1b7] bg-white p-2.5 font-normal" /></label>
                <div className="flex items-end gap-3"><label className="flex-1 text-sm font-bold">Status<select value={paymentForm.status} onChange={event => setPaymentForm(current => ({ ...current, status: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#b9c1b7] bg-white p-2.5 font-normal"><option>Unpaid</option><option>Paid</option></select></label><button type="submit" disabled={savingPayment} className="rounded-lg bg-[#173d31] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{savingPayment ? "Saving..." : "Record"}</button></div>
              </form>
              {paymentMessage && <p role="status" className="mb-4 rounded-lg bg-[#edf3e8] p-3 text-sm font-bold text-[#173d31]">{paymentMessage}</p>}
              <table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Resident","Login ID","Rent month","Amount","Status","Update status"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{filteredPayments.map(row=><tr key={row["Payment ID"] || `${row["Resident ID"]}-${row.Timestamp}`} className="border-b border-[#edf0ea]"><td className="px-3 py-3 font-bold">{row.Resident || row["Resident ID"]}</td><td className="px-3 py-3">{row["Login ID"] || "—"}</td><td className="px-3 py-3">{row["Billing Month"] || "—"}</td><td className="px-3 py-3">{row.Amount || "—"}</td><td className="px-3 py-3">{row.Status}</td><td className="px-3 py-3">{row["Payment ID"] ? <select aria-label={`Update payment ${row["Payment ID"]}`} disabled={busy === row["Payment ID"]} value={row.Status || "Unpaid"} onChange={event => updateStatus("payment", row["Payment ID"], event.target.value)} className="rounded-lg border border-[#b9c1b7] p-2"><option>Unpaid</option><option>Paid</option></select> : <span className="text-[#667168]">No payment ID</span>}</td></tr>)}</tbody></table>
            </>}
            {tab === "complaints" && <table className="w-full min-w-[1000px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Resident","Category","Details",role === "owner" ? "Assign supervisor" : "Supervisor","Status","Update status"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{visibleComplaints.map(row=><tr key={row["Complaint ID"]} className="border-b border-[#edf0ea]"><td className="px-3 py-3">{row.Resident || row["Resident ID"]}</td><td className="px-3 py-3">{row.Category}</td><td className="max-w-xs px-3 py-3">{row.Description}</td><td className="px-3 py-3">{role === "owner" ? <select aria-label={`Assign complaint ${row["Complaint ID"]}`} disabled={busy === row["Complaint ID"]} value={row["Supervisor ID"] || ""} onChange={event => assignComplaint(row["Complaint ID"], event.target.value)} className="max-w-48 rounded-lg border border-[#b9c1b7] p-2"><option value="">Unassigned</option>{users.filter(user => user.role === "supervisor" && (user.status === "active" || user.userId === row["Supervisor ID"])).map(user => <option key={user.userId} value={user.userId}>{user.fullName}{user.status === "active" ? "" : " (inactive)"}</option>)}</select> : row.Supervisor || "Unassigned"}</td><td className="px-3 py-3">{row.Status}</td><td className="px-3 py-3">{role === "owner" ? <select aria-label={`Update complaint ${row["Complaint ID"]}`} disabled={busy === row["Complaint ID"]} value={row.Status || "Open"} onChange={event => updateStatus("complaint", row["Complaint ID"], event.target.value)} className="rounded-lg border border-[#b9c1b7] p-2"><option value={row.Status}>{row.Status}</option>{row.Status === "Completed - Pending Owner" ? <option>Closed</option> : <><option>Open</option><option>In Progress</option><option>Resolved</option></>}</select> : <select aria-label={`Update assigned work ${row["Complaint ID"]}`} disabled={busy === row["Complaint ID"] || ["Completed - Pending Owner", "Closed"].includes(row.Status)} value={row.Status || "Open"} onChange={event => updateStatus("complaint", row["Complaint ID"], event.target.value)} className="rounded-lg border border-[#b9c1b7] p-2"><option value={row.Status}>{row.Status}</option><option>Completed - Pending Owner</option><option>Incomplete</option></select>}</td></tr>)}</tbody></table>}
            {tab === "requests" && <table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b text-[#4b5563]"><tr>{["Supervisor","Item","Details","Status","Update status"].map(value=><th key={value} className="px-3 py-3 font-bold">{value}</th>)}</tr></thead><tbody>{filteredRequests.map(row=><tr key={row["Request ID"]} className="border-b border-[#edf0ea]"><td className="px-3 py-3">{row.Supervisor || row["Supervisor ID"]}</td><td className="px-3 py-3 font-bold">{row.Item}</td><td className="px-3 py-3">{row.Details}</td><td className="px-3 py-3">{row.Status}</td><td className="px-3 py-3"><select aria-label={`Update request ${row["Request ID"]}`} disabled={busy === row["Request ID"]} value={row.Status || "Pending"} onChange={event => updateStatus("request", row["Request ID"], event.target.value)} className="rounded-lg border border-[#b9c1b7] p-2"><option>Pending</option><option>Approved</option><option>Completed</option><option>Rejected</option></select></td></tr>)}</tbody></table>}
            {((tab === "residents" && !activeResidents.length) || (tab === "removed" && !removedResidents.length) || (tab === "supervisors" && !supervisors.length) || (tab === "payments" && !filteredPayments.length) || (tab === "complaints" && !visibleComplaints.length) || (tab === "requests" && !filteredRequests.length)) && <p className="py-8 text-center text-[#4b5563]">No matching records are available in this section.</p>}
          </div>
        </section>
      </div>
      {taskbarRole && <AccountTaskbar role={taskbarRole} active={activeSection} />}
    </main>
  );
}
