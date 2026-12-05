"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, KeyRound, UserRound } from "lucide-react";

const verhoeffMultiplication = [
  [0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],
  [5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0],
];
const verhoeffPermutation = [
  [0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],
  [9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8],
];

function isValidAadhaar(value: string) {
  if (!/^[2-9]\d{11}$/.test(value)) return false;
  let checksum = 0;
  for (let index = 0; index < value.length; index += 1) {
    const digit = Number(value[value.length - index - 1]);
    checksum = verhoeffMultiplication[checksum][verhoeffPermutation[index % 8][digit]];
  }
  return checksum === 0;
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export default function LoginPage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [sharing, setSharing] = useState("2 Sharing");
  const [roomType, setRoomType] = useState("AC");
  const [roomNumber, setRoomNumber] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [message, setMessage] = useState("");
  const [accountCreated, setAccountCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;
    setMessage("");
    setAccountCreated(false);
    if (!username.trim() || !password) {
      setMessage("Enter your user ID and password.");
      return;
    }
    if (creating) {
      if (!fullName.trim() || !/^\+?[0-9][0-9\s()-]{6,18}[0-9]$/.test(phone.trim())
        || !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || !isValidAadhaar(aadhaarNumber)
        || !roomNumber.trim() || !isValidDate(joiningDate)) {
        setMessage("Check the required details: valid phone and email, Aadhaar, joining date, and room details.");
        return;
      }
    }
    setSubmitting(true);
    try {
      const body = creating
        ? { username, fullName, phone, email, password, aadhaarLast4: aadhaarNumber.slice(-4), sharing, roomType, roomNumber: roomNumber.trim(), joiningDate }
        : { username, password };
      const response = await fetch(creating ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Unable to complete your request.");
        return;
      }
      if (creating) {
        setCreating(false);
        setPassword("");
        setMessage("Account created. Please log in with your new credentials.");
        setAccountCreated(true);
        return;
      }
      const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl");
      const roleHome = result.role === "owner" ? "/owner" : result.role === "supervisor" ? "/supervisor" : "/dashboard";
      const allowedCallback = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//")
        && ((result.role === "resident" && ["/dashboard", "/my-complaints", "/complaint", "/account"].some(prefix => callbackUrl.startsWith(prefix)))
          || (result.role === "supervisor" && ["/supervisor", "/manage-users", "/account"].some(prefix => callbackUrl.startsWith(prefix)))
          || (result.role === "owner" && ["/owner", "/manage-users", "/account"].some(prefix => callbackUrl.startsWith(prefix))));
      router.replace(allowedCallback && callbackUrl ? callbackUrl : roleHome);
      router.refresh();
    } catch {
      setMessage("Unable to reach the sign-in service. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#173d31] lg:grid-cols-[.82fr_1.18fr]">
      <section className="hidden bg-[#173d31] lg:block">
        <div className="sticky top-0 flex h-screen flex-col justify-between p-12 text-white">
          <Link href="/" className="flex items-center gap-2"><ArrowLeft size={18}/>Back to website</Link>
          <div><p className="text-5xl font-bold">Welcome home.</p><p className="mt-4 text-white/75">A comfortable stay, a connected community.</p></div>
        </div>
      </section>
      <section className="grid place-items-center px-4 py-8">
        <div className={`w-full rounded-[28px] bg-white p-6 shadow-2xl md:p-8 ${creating ? "max-w-3xl" : "max-w-md"}`}>
          <div className="mb-6 text-center"><Image src="/oliva-logo-v3.png" alt="Oliva Mens and Colive" width={180} height={120} priority className="mx-auto h-20 w-32 rounded-2xl bg-black object-contain"/><h1 className="mt-4 text-2xl font-bold text-[#111827]">{creating ? "Create your Oliva account" : "Welcome to Oliva"}</h1></div>
          {creating ? (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold md:col-span-2">Full name<input value={fullName} onChange={e=>setFullName(e.target.value)} autoComplete="name" maxLength={100} required className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <label className="text-sm font-bold">Phone number<input value={phone} onChange={e=>setPhone(e.target.value)} type="tel" autoComplete="tel" pattern="\\+?[0-9][0-9\\s()\\-]{6,18}[0-9]" required className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <label className="text-sm font-bold">Email address<input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="email" required placeholder="name@example.com" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <label className="text-sm font-bold">Aadhaar number<input value={aadhaarNumber} onChange={e=>setAadhaarNumber(e.target.value.replace(/\D/g,"").slice(0,12))} inputMode="numeric" maxLength={12} required className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <label className="text-sm font-bold">Joining date<input value={joiningDate} onChange={e=>setJoiningDate(e.target.value)} type="date" required className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <label className="text-sm font-bold">Room sharing name<select value={sharing} onChange={e=>setSharing(e.target.value)} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"><option>1 Sharing</option><option>2 Sharing</option><option>3 Sharing</option></select></label>
              <label className="text-sm font-bold">Room type<select value={roomType} onChange={e=>setRoomType(e.target.value)} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"><option>AC</option><option>Non-AC</option></select></label>
              <label className="text-sm font-bold">Room number<input value={roomNumber} onChange={e=>setRoomNumber(e.target.value)} maxLength={20} required placeholder="e.g. 204" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
                <label className="text-sm font-bold">User ID<input value={username} onChange={e=>setUsername(e.target.value.toLowerCase())} autoComplete="username" pattern="[a-z0-9._-]{3,32}" minLength={3} maxLength={32} required placeholder="3–32 letters or numbers" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
                <label className="text-sm font-bold">Password<div className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><input value={password} onChange={e=>setPassword(e.target.value)} type={showPassword?"text":"password"} autoComplete="new-password" minLength={10} maxLength={128} required placeholder="At least 10 characters" className="w-full py-3 font-normal outline-none"/><button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?"Hide password":"Show password"} className="ml-2 text-[#526158]">{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label>
              </div>
            </div>
          ) : (
            <>
              <p className="mb-6 text-center text-sm text-[#374151]">Sign in with your Oliva user ID and password.</p>
              <label className="mb-4 block text-sm font-bold text-[#111827]">User ID<div className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><UserRound size={18} className="text-[#526158]"/><input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" className="w-full px-3 py-3.5 font-normal outline-none" placeholder="Your user ID"/></div></label>
              <label className="block text-sm font-bold text-[#111827]">Password<div className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><KeyRound size={18} className="text-[#526158]"/><input value={password} onChange={e=>setPassword(e.target.value)} type={showPassword?"text":"password"} autoComplete="current-password" className="w-full px-3 py-3.5 font-normal outline-none" placeholder="Your password"/><button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?"Hide password":"Show password"} className="text-[#526158]">{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label>
              {!creating && <Link href="/forgot-password" className="mt-4 block text-center text-sm font-bold text-[#526158] underline">Forgot password</Link>}
            </>
          )}
          <button onClick={submit} disabled={submitting} className="mt-6 w-full rounded-xl bg-[#173d31] py-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{submitting ? (creating ? "Creating account..." : "Signing in...") : (creating ? "Create account and join" : "Login")}</button>
          <button onClick={()=>{setCreating(value=>!value);setMessage("");setAccountCreated(false);}} disabled={submitting} className="mt-4 w-full py-2 text-sm font-bold text-[#173d31]">{creating ? "Back to login" : "New resident? Create an account"}</button>
          {message && <p role={accountCreated ? "status" : "alert"} className={`mt-3 rounded-xl p-3 text-center text-sm font-bold ${accountCreated ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{message}</p>}
        </div>
      </section>
    </main>
  );
}
