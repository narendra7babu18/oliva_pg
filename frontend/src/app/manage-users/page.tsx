"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import ProfileMenu from "@/components/ProfileMenu";

type Role = "resident" | "supervisor" | "owner";

export default function ManageUsersPage() {
  const [actorRole,setActorRole]=useState("");
  const [values,setValues]=useState({fullName:"",username:"",password:"",role:"resident" as Role});
  const [showPassword,setShowPassword]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{fetch("/api/auth/session").then(response=>response.json()).then(data=>setActorRole(data.user?.role||""));},[]);
  async function submit() {
    if(actorRole!=="owner"){
      setMessage("Only the owner can create accounts.");
      return;
    }
    if(!window.confirm(`Create a ${values.role} account for ${values.fullName || "this user"}?`))return;
    setMessage("");
    const response=await fetch("/api/management/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(values)});
    const result=await response.json();
    setMessage(response.ok?`Created ${result.role} account “${result.username}”.`:result.error||"Account creation failed.");
    if(response.ok)setValues(current=>({...current,fullName:"",username:"",password:""}));
  }
  return (
    <main className="relative isolate min-h-screen bg-transparent px-5 py-10 pb-28 text-[#111827]">
      <AccountBackdrop />
      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-4">
            <Link href="/owner/users?view=residents" className="flex items-center gap-2 text-sm font-bold text-[#173d31]"><ArrowLeft size={17}/>Back to residents</Link>
            {actorRole === "owner" && <ProfileMenu role="owner" variant="more" />}
          </div>
          <section className="mt-7 rounded-3xl bg-white p-8 shadow-xl">
            <h1 className="text-3xl font-bold">Create an account</h1><p className="mt-2 text-[#4b5563]">Create resident, supervisor, or owner credentials. Supervisor accounts are limited to five and owner accounts to two.</p>
            {actorRole !== "owner" && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-800">Only the owner can create accounts.</p>}
            {actorRole === "owner" && <>
              <label className="mt-6 block text-sm font-bold">Full name<input value={values.fullName} onChange={event => setValues(current => ({ ...current, fullName: event.target.value }))} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3.5 font-normal" /></label>
              <label className="mt-4 block text-sm font-bold">User ID<input value={values.username} onChange={event => setValues(current => ({ ...current, username: event.target.value }))} autoComplete="username" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3.5 font-normal" /></label>
              <label className="mt-4 block text-sm font-bold">Password<span className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><input value={values.password} onChange={event => setValues(current => ({ ...current, password: event.target.value }))} type={showPassword ? "text" : "password"} autoComplete="new-password" className="w-full py-3.5 font-normal outline-none" placeholder="At least 10 characters" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="text-[#526158]">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></span></label>
              <label className="mt-4 block text-sm font-bold">Account role<select value={values.role} onChange={event => setValues(current => ({ ...current, role: event.target.value as Role }))} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3.5"><option value="resident">Resident</option><option value="supervisor">Supervisor</option><option value="owner">Owner</option></select></label>
              <button onClick={submit} className="mt-6 w-full rounded-xl bg-[#173d31] py-4 font-bold text-white">Create user</button>
            </>}
            {message && <p className="mt-4 rounded-xl bg-[#edf3e8] p-4 text-center text-sm font-bold text-[#173d31]">{message}</p>}
          </section>
        </div>
      </div>
      {actorRole === "owner" && <AccountTaskbar role="owner" />}
    </main>
  );
}
