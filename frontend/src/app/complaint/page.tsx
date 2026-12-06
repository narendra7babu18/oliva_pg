"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send } from "lucide-react";
import { useSearchParams } from "next/navigation";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import ProfileMenu from "@/components/ProfileMenu";

const categories = ["Room Cleaning", "Water Problem", "Wi-Fi Problem", "Electricity Problem", "AC Problem", "Lift Problem", "Maintenance"] as const;
type ComplaintCategory = typeof categories[number];

export default function ComplaintPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f4f6f1] px-5 py-8">Loading complaint form...</main>}>
      <ComplaintForm />
    </Suspense>
  );
}

function ComplaintForm() {
  const searchParams = useSearchParams();
  const initialCategory = categories.find(value => value === searchParams.get("category")) || "Room Cleaning";
  const [category,setCategory]=useState<ComplaintCategory>(initialCategory);
  const [description,setDescription]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [submitting,setSubmitting]=useState(false);

  async function submit() {
    if(!description.trim()){
      setMessage("");
      setError("Enter a description before submitting your complaint.");
      return;
    }
    setError("");
    setMessage("");
    setSubmitting(true);
    try{
      const response=await fetch("/api/complaints",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category,description:description.trim()})});
      const result=await response.json();
      if(!response.ok){
        setError(result.error||"Could not submit your complaint. Please try again.");
        return;
      }
      setMessage("Complaint submitted successfully.");
      setDescription("");
    }catch{
      setError("Could not submit your complaint. Please try again.");
    }finally{
      setSubmitting(false);
    }
  }
  return (
    <main className="relative isolate min-h-screen bg-transparent px-5 py-8 pb-28 text-[#111827]">
      <AccountBackdrop />
      <div className="relative z-10 mx-auto max-w-2xl"><div className="flex items-center justify-between gap-4"><Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold text-[#173d31]"><ArrowLeft size={17}/>Back to dashboard</Link><ProfileMenu role="resident" variant="more" /></div>
      <div className="mt-8 rounded-[28px] bg-white p-7 shadow-xl md:p-10"><p className="text-sm font-bold uppercase tracking-[0.18em] text-[#8a6829]">Resident support</p><h1 className="mt-2 text-3xl font-bold">Raise other complaint</h1>
      <label htmlFor="complaint-category" className="mt-7 block text-sm font-bold">Problem category</label><select id="complaint-category" value={category} onChange={e=>{const selected=categories.find(value=>value===e.target.value);if(selected)setCategory(selected);}} className="mt-2 w-full rounded-xl border border-[#aeb7ac] px-4 py-3.5 font-bold">{categories.map(value=><option key={value}>{value}</option>)}</select>
      <label htmlFor="complaint-description" className="mt-5 block text-sm font-bold">Description</label><textarea id="complaint-description" value={description} onChange={e=>{setDescription(e.target.value);setError("");}} rows={5} maxLength={2000} required aria-invalid={Boolean(error)} aria-describedby={error?"complaint-error":undefined} className="mt-2 w-full rounded-xl border border-[#aeb7ac] px-4 py-3.5" placeholder="Describe the issue clearly"/>
      <button onClick={submit} disabled={submitting} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#173d31] py-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"><Send size={18}/>{submitting?"Submitting...":"Submit complaint"}</button>
      {error&&<p id="complaint-error" role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-center font-bold text-red-800">{error}</p>}
      {message&&<p role="status" className="mt-4 rounded-xl bg-[#edf3e8] p-4 text-center font-bold text-[#173d31]">{message}</p>}
      </div></div>
      <AccountTaskbar role="resident" active="services" />
    </main>
  );
}
