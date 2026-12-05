"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

export default function ForgotPasswordPage() {
  const [username, setUsername] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/auth/recover-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, newUsername, recoveryCode, newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not recover account.");
      setMessage(result.message);
      setRecoveryCode("");
      setNewPassword("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not recover account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#173d31] px-5 py-10">
      <section className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl">
        <Link href="/login" className="flex items-center gap-2 text-sm font-bold text-[#173d31]"><ArrowLeft size={17} />Back to login</Link>
        <h1 className="mt-7 text-2xl font-bold text-[#111827]">Forgot password</h1>
        <p className="mt-2 text-sm leading-6 text-[#4b5563]">Use the one-time recovery code you created for your account while signed in. It works for resident, supervisor, and owner accounts.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-bold">Your user ID
            <input value={username} onChange={event => setUsername(event.target.value)} autoComplete="username" required minLength={3} maxLength={32} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" />
          </label>
          <label className="block text-sm font-bold">New user ID <span className="font-normal text-[#667168]">(optional)</span>
            <input value={newUsername} onChange={event => setNewUsername(event.target.value)} autoComplete="username" minLength={3} maxLength={32} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal" />
          </label>
          <label className="block text-sm font-bold">Recovery code
            <input value={recoveryCode} onChange={event => setRecoveryCode(event.target.value)} autoComplete="off" required className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-mono font-normal" />
          </label>
          <label className="block text-sm font-bold">New password
            <span className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><input value={newPassword} onChange={event => setNewPassword(event.target.value)} type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={10} maxLength={128} className="w-full py-3 font-normal outline-none" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="text-[#526158]">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>
          </label>
          <button type="submit" disabled={saving} className="w-full rounded-xl bg-[#173d31] py-4 font-bold text-white disabled:opacity-60">{saving ? "Updating account..." : "Reset password"}</button>
        </form>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">{error}</p>}
        {message && <div role="status" className="mt-4 rounded-xl bg-[#edf3e8] p-3 text-sm font-bold text-[#173d31]">{message}<Link href="/login" className="mt-2 block underline">Go to login</Link></div>}
      </section>
    </main>
  );
}
