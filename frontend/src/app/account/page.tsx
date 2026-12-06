"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";
import AccountTaskbar, { type AccountRole } from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import ProfileMenu from "@/components/ProfileMenu";

export default function AccountPage() {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const taskbarRole: AccountRole | null = role === "owner" || role === "resident" || role === "supervisor" ? role : null;

  useEffect(() => {
    fetch("/api/account", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load your account.");
        setUsername(result.username);
        setDisplayName(result.displayName);
        setRole(result.role);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Could not load your account."))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayName, currentPassword, newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update your account.");
      setUsername(result.username);
      setDisplayName(result.displayName);
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Account updated successfully.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update your account.");
    } finally {
      setSaving(false);
    }
  }

  async function generateRecoveryCode() {
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create a recovery code.");
      setRecoveryCode(result.recoveryCode);
      setCurrentPassword("");
      setMessage("Save this recovery code now. It will only be shown once; generating another code invalidates this one.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create a recovery code.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="relative isolate min-h-screen bg-transparent px-5 py-9 pb-28 text-[#111827]">
      <AccountBackdrop />
      <div className="relative z-10 mx-auto max-w-6xl">
        <section className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-xl md:p-8">
          <div className="flex items-center justify-between gap-4">
            <Link href={role === "owner" ? "/owner" : role === "supervisor" ? "/supervisor" : "/dashboard"} className="flex items-center gap-2 text-sm font-bold text-[#173d31]"><ArrowLeft size={17} />Back to dashboard</Link>
            {taskbarRole && <ProfileMenu role={taskbarRole} variant="more" />}
          </div>
          <h1 className="mt-7 text-3xl font-bold">My account</h1>
          <p className="mt-2 text-sm text-[#667168]">Update your login details or create a recovery code for your account.</p>
          {loading ? <p className="mt-6 text-sm text-[#667168]">Loading account…</p> : (
            <>
              <form onSubmit={submit} className="mt-6 space-y-4">
                <label className="block text-sm font-bold">Login user ID
                  <input value={username} onChange={event => setUsername(event.target.value)} autoComplete="username" required minLength={3} maxLength={32} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" />
                </label>
                <label className="block text-sm font-bold">Full name
                  <input value={displayName} onChange={event => setDisplayName(event.target.value)} autoComplete="name" required minLength={2} maxLength={100} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" />
                </label>
                <label className="block text-sm font-bold">Current password
                  <span className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><input value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} type={showCurrentPassword ? "text" : "password"} autoComplete="current-password" required className="w-full py-3 font-normal outline-none" /><button type="button" onClick={() => setShowCurrentPassword(value => !value)} aria-label={showCurrentPassword ? "Hide current password" : "Show current password"} className="text-[#526158]">{showCurrentPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>
                </label>
                <label className="block text-sm font-bold">New password <span className="font-normal text-[#667168]">(leave blank to keep current)</span>
                  <span className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><input value={newPassword} onChange={event => setNewPassword(event.target.value)} type={showNewPassword ? "text" : "password"} autoComplete="new-password" minLength={10} maxLength={128} className="w-full py-3 font-normal outline-none" /><button type="button" onClick={() => setShowNewPassword(value => !value)} aria-label={showNewPassword ? "Hide new password" : "Show new password"} className="text-[#526158]">{showNewPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>
                </label>
                <button type="submit" disabled={saving || loading} className="w-full rounded-xl bg-[#173d31] py-4 font-bold text-white disabled:opacity-60">{saving ? "Saving..." : "Save account changes"}</button>
              </form>

              <div className="mt-8 border-t border-[#e5e7eb] pt-6">
                <h2 className="text-lg font-bold">Recovery code</h2>
                <p className="mt-2 text-sm leading-6 text-[#667168]">Create this while signed in and store it somewhere private. It can reset only your account and works once. You need your login ID and this code if you forget your password.</p>
                <button type="button" onClick={generateRecoveryCode} disabled={saving || loading || !currentPassword} className="mt-4 w-full rounded-xl border border-[#173d31] py-3 font-bold text-[#173d31] disabled:cursor-not-allowed disabled:opacity-50">Generate or replace recovery code</button>
                {recoveryCode && <p className="mt-4 break-all rounded-xl bg-[#edf3e8] p-4 font-mono text-sm font-bold text-[#173d31]" aria-live="polite">{recoveryCode}</p>}
              </div>
              <div className="mt-8 border-t border-[#e5e7eb] pt-6">
                <LogoutButton className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-3 font-bold text-red-700 hover:bg-red-50 disabled:opacity-60" />
              </div>
            </>
          )}
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">{error}</p>}
          {message && <p role="status" className="mt-4 rounded-xl bg-[#edf3e8] p-3 text-sm font-bold text-[#173d31]">{message}</p>}
        </section>
      </div>
      {taskbarRole && <AccountTaskbar role={taskbarRole} />}
    </main>
  );
}
