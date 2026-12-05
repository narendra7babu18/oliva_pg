"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";

type Role = "resident" | "supervisor" | "owner";

export default function ManageUsersPage() {
  const [actorRole,setActorRole]=useState("");
  const [values,setValues]=useState({fullName:"",username:"",password:"",role:"resident" as Role});
  const [message,setMessage]=useState("");
  useEffect(()=>{fetch("/api/auth/session").then(response=>response.json()).then(data=>setActorRole(data.user?.role||""));},[]);
  async function submit() {
    setMessage("");
    const response=await fetch("/api/management/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(values)});
    const result=await response.json();
    setMessage(response.ok?`Created ${result.role} account “${result.username}”.`:result.error||"Account creation failed.");
    if(response.ok)setValues(current=>({...current,fullName:"",username:"",password:""}));
  }
  return (
    <main className="min-h-screen bg-[#f4f6f1] px-5 py-10 text-[#111827]">
      <div className="mx-auto max-w-2xl"><Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold text-[#173d31]"><ArrowLeft size={17}/>Back to dashboard</Link>
        <section className="mt-7 rounded-3xl bg-white p-8 shadow-xl">
          <h1 className="text-3xl font-bold">Create an account</h1><p className="mt-2 text-[#4b5563]">Create resident, supervisor, or owner credentials. Supervisor accounts are limited to five and owner accounts to two.</p>
          <label className="mt-6 block text-sm font-bold">Full name<input value={values.fullName} onChange={event=>setValues(current=>({...current,fullName:event.target.value}))} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3.5 font-normal"/></label>
          <label className="mt-4 block text-sm font-bold">User ID<input value={values.username} onChange={event=>setValues(current=>({...current,username:event.target.value}))} autoComplete="username" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3.5 font-normal"/></label>
          <label className="mt-4 block text-sm font-bold">Password<input value={values.password} onChange={event=>setValues(current=>({...current,password:event.target.value}))} type="password" autoComplete="new-password" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3.5 font-normal" placeholder="At least 10 characters"/></label>
          <label className="mt-4 block text-sm font-bold">Account role<select value={values.role} onChange={event=>setValues(current=>({...current,role:event.target.value as Role}))} className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3.5"><option value="resident">Resident</option>{actorRole==="owner"&&<><option value="supervisor">Supervisor</option><option value="owner">Owner</option></>}</select></label>
          {actorRole==="supervisor"&&<p className="mt-3 text-sm text-[#4b5563]">Supervisors can create resident accounts only.</p>}
          <button onClick={submit} className="mt-6 w-full rounded-xl bg-[#173d31] py-4 font-bold text-white">Create user</button>
          {message&&<p className="mt-4 rounded-xl bg-[#edf3e8] p-4 text-center text-sm font-bold text-[#173d31]">{message}</p>}
        </section>
      </div>
    </main>
  );
}
