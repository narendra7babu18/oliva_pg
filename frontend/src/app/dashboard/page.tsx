"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, BedDouble, IndianRupee, Wrench, Sparkles, Droplets, Wifi, Zap, User, Grid2X2, MoreVertical, Bot, Send, X, Settings, Users } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";
import AccountTaskbar from "@/components/AccountTaskbar";
import AccountBackdrop from "@/components/AccountBackdrop";
import AccountHeroBackground from "@/components/AccountHeroBackground";
import { getIndiaDateInputValue, getServerIndiaDateInputValue, subscribeToIndiaDateChanges } from "@/lib/date-validation";

const services = [
  ["My Room","BedDouble","#room"], ["Pay Rent","IndianRupee","#payments"],
  ["Raise Other Complaint","Wrench","/complaint"], ["Room Cleaning","Sparkles","/complaint?category=Room%20Cleaning"], ["Water Problem","Droplets","/complaint?category=Water%20Problem"],
  ["Wi-Fi Problem","Wifi","/complaint?category=Wi-Fi%20Problem"], ["Electricity","Zap","https://bijleebuddy.com/login.html"], ["My Complaints","Grid2X2","/my-complaints"],
];
const upiId = process.env.NEXT_PUBLIC_UPI_ID?.trim() ?? "";

type JoiningApplication = {
  applicationId: string;
  fullName: string;
  phone: string;
  email: string;
  aadhaarLast4: string;
  sharing: string;
  roomType: string;
  roomNumber: string;
  joiningDate: string;
  roomFeatures: string;
  monthlyRent: number;
  status: string;
};

type PaymentRecord = {
  id: string;
  amount: number;
  status: string;
  month: string;
  recordedAt: string;
};

type ResidentSection = "home" | "room" | "payments" | "services";

function getResidentSection(): ResidentSection {
  const section = new URLSearchParams(window.location.search).get("section");
  return section === "home" || section === "room" || section === "payments" || section === "services" ? section : "home";
}

function getServerResidentSection(): ResidentSection {
  return "home";
}

function subscribeToResidentSection(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

export default function Dashboard() {
  const [menuOpen,setMenuOpen]=useState(false);
  const requestedSection=useSyncExternalStore(subscribeToResidentSection,getResidentSection,getServerResidentSection);
  const [sectionOverride,setSectionOverride]=useState<ResidentSection|null>(null);
  const selectedSection=sectionOverride??requestedSection;
  const optionsRef=useRef<HTMLDivElement>(null);
  const [aiOpen,setAiOpen]=useState(false);
  const [noticesOpen,setNoticesOpen]=useState(false);
  const [paymentInfoOpen,setPaymentInfoOpen]=useState(false);
  const [question,setQuestion]=useState("");
  const [username,setUsername]=useState("Arjun Reddy");
  const [role,setRole]=useState("");
  const [profilePhoto,setProfilePhoto]=useState("");
  const [profileError,setProfileError]=useState("");
  const [joiningApplication,setJoiningApplication]=useState<JoiningApplication|null|undefined>(undefined);
  const [applicationError,setApplicationError]=useState("");
  const [paymentHistory,setPaymentHistory]=useState<PaymentRecord[]>([]);
  const [paidMonths,setPaidMonths]=useState(0);
  const [paymentLoading,setPaymentLoading]=useState(true);
  const [paymentError,setPaymentError]=useState("");
  const today=useSyncExternalStore(subscribeToIndiaDateChanges,getIndiaDateInputValue,getServerIndiaDateInputValue);
  const [selectedBillingMonth,setSelectedBillingMonth]=useState("");
  const billingMonth=selectedBillingMonth||today.slice(0,7);
  const [upiCopyMessage,setUpiCopyMessage]=useState("");
  const [messages,setMessages]=useState<{from:"ai"|"user";text:string}[]>([
    {from:"ai",text:"Hello! Welcome to Oliva Mens & Colive. I'm your Oliva AI Assistant. How can I help you today?"}
  ]);
  useEffect(()=>{
    fetch("/api/auth/session").then(response=>response.json()).then(data=>{
      if(data.user){setUsername(data.user.displayName);setRole(data.user.role);}
    }).catch(()=>undefined);
  },[]);
  useEffect(()=>{
    let cancelled=false;
    fetch("/api/profile",{cache:"no-store"}).then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not load your profile photo.");
      if(!cancelled&&typeof result.profilePhoto==="string")setProfilePhoto(result.profilePhoto);
    }).catch(reason=>{
      if(!cancelled)setProfileError(reason instanceof Error?reason.message:"Your profile photo could not be loaded.");
    });
    return()=>{cancelled=true;};
  },[]);
  useEffect(()=>{
    let cancelled=false;
    async function loadPayments(){
      try{
        const response=await fetch("/api/payments",{cache:"no-store"});
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||"Could not load payment history.");
        if(!cancelled){
          setPaymentHistory(result.payments);
          setPaidMonths(result.paidMonths);
        }
      }catch(reason){
        if(!cancelled)setPaymentError(reason instanceof Error?reason.message:"Could not load payment history.");
      }finally{
        if(!cancelled)setPaymentLoading(false);
      }
    }
    void loadPayments();
    return()=>{cancelled=true;};
  },[]);
  useEffect(()=>{
    if(!menuOpen)return;
    function closeOnOutsideClick(event:PointerEvent){
      if(event.target instanceof Node&&!optionsRef.current?.contains(event.target))setMenuOpen(false);
    }
    function closeOnEscape(event:KeyboardEvent){
      if(event.key==="Escape")setMenuOpen(false);
    }
    document.addEventListener("pointerdown",closeOnOutsideClick);
    document.addEventListener("keydown",closeOnEscape);
    return()=>{
      document.removeEventListener("pointerdown",closeOnOutsideClick);
      document.removeEventListener("keydown",closeOnEscape);
    };
  },[menuOpen]);
  useEffect(()=>{
    let cancelled=false;
    async function loadApplication(){
      try{
        const response=await fetch("/api/joining",{cache:"no-store"});
        if(response.status===401){
          if(!cancelled)setJoiningApplication(null);
          return;
        }
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||"Could not load your joining application.");
        if(!cancelled)setJoiningApplication(result.application);
      }catch(reason){
        if(!cancelled)setApplicationError(reason instanceof Error?reason.message:"Could not load your joining details. Please refresh the dashboard.");
      }
    }
    void loadApplication();
    return()=>{cancelled=true;};
  },[]);

  const monthAlreadyPaid=paymentHistory.some(payment=>payment.month===billingMonth&&payment.status.toLowerCase()==="paid");

  function selectSection(section:"home"|"room"|"payments"|"services"){
    setSectionOverride(section);
    setAiOpen(false);
    setNoticesOpen(false);
    setPaymentInfoOpen(false);
  }

  async function copyUpiId(){
    try{
      await navigator.clipboard.writeText(upiId);
      setUpiCopyMessage("UPI ID copied.");
    }catch{
      setUpiCopyMessage("Could not copy automatically. Select and copy the UPI ID above.");
    }
  }

  function askOliva(){
    const value=question.trim();
    if(!value)return;
    const lower=value.toLowerCase();
    let answer="I can help with confirmed Oliva Mens & Colive details. Please contact management for anything not listed.";
    if(lower.includes("address")||lower.includes("location")) answer="Oliva Mens & Colive is at Plot No. 1232, 100 Feet Road, Opposite Habeeb Mansion, Ayyappa Society, Chanda Naik Nagar, Madhapur, Hyderabad, Telangana 500081.";
    else if(lower.includes("rent")||lower.includes("price")||lower.includes("daily")) answer="Monthly rent per person: 1 sharing ₹24,000 Non-AC / ₹25,000 AC; 2 sharing ₹15,000 Non-AC / ₹16,000 AC; 3 sharing ₹11,500 Non-AC / ₹12,500 AC. Daily stay is ₹500 per person: 1 day ₹500, 2 days ₹1,000, 3 days ₹1,500, 7 days ₹3,500. Contact management to confirm daily-stay arrangements.";
    else if(lower.includes("food")||lower.includes("meal")) answer="Monthly residents receive breakfast, lunch and dinner, with vegetarian and non-vegetarian food, included in monthly rent. Contact management for meal timings and daily-stay arrangements.";
    else if(lower.includes("laundry")||lower.includes("washing")) answer="A washing machine and self-service laundry are available with no additional laundry charge. Contact management for the housekeeping schedule.";
    else if(lower.includes("electricity")||lower.includes("bill buddy")) answer="Residents currently pay or recharge electricity through the Bill Buddy app. Direct integration with Bill Buddy is not available.";
    else if(lower.includes("advance")||lower.includes("deposit")||lower.includes("payment")||lower.includes("upi")) answer="Advance is currently quoted as ₹3,000–₹5,000 and must be confirmed with management. Residents can pay monthly rent using UPI from the dashboard. Management verifies and records each payment.";
    else if(lower.includes("room number")||lower.includes("available room")) answer="Your requested room number is shown in My accommodation. Management must confirm availability and the final assignment.";
    else if(lower.includes("building")||lower.includes("lift")) answer="Lift access is available 24/7. Management confirms room allocation and availability.";
    else if(lower.includes("male")||lower.includes("female")||lower.includes("gender")) answer="Management has stated that male and female residents may stay in the same room. Please discuss rooming preferences and consent with management before booking.";
    else if(lower.includes("sharing")||lower.includes("room")) answer="Oliva offers 1, 2 and 3 sharing rooms. AC and Non-AC options are available.";
    else if(lower.includes("phone")||lower.includes("contact")) answer="You can contact Oliva at 7799478510 or 7799304785.";
    else if(lower.includes("amenity")||lower.includes("facility")||lower.includes("wifi")||lower.includes("cctv")||lower.includes("parking")||lower.includes("balcony")||lower.includes("terrace")) answer="Facilities include Wi-Fi, CCTV, housekeeping, washing machine, hot water, power backup, 24/7 lift, parking, RO drinking water, free balcony/terrace access and clothes-drying space.";
    else if(lower.includes("join")||lower.includes("joining")) answer="Your joining details were submitted during account creation. Review them under My accommodation.";
    setMessages(current=>[...current,{from:"user",text:value},{from:"ai",text:answer}]);
    setQuestion("");
  }

  return (
    <main id="home" className="relative isolate min-h-screen bg-transparent pb-28">
      <AccountBackdrop/>
      <div className="relative z-10">
      <header className="relative isolate bg-[#173d31] px-5 pb-16 pt-6 text-white lg:px-10">
        <AccountHeroBackground />
        <div className="relative z-10 mx-auto flex max-w-6xl items-center justify-between">
          <div className="rounded-xl bg-black px-2 py-1"><Image src="/oliva-logo-v3.png" alt="Oliva Mens and Colive" width={180} height={120} priority className="h-24 w-36 object-contain" /></div>
          <div className="relative flex items-center gap-3">
            <button onClick={()=>{setNoticesOpen(true);setAiOpen(false);setPaymentInfoOpen(false)}} className="grid h-11 w-11 place-items-center rounded-full bg-white/10" aria-label="Open notices"><Bell size={20}/></button>
            <button onClick={()=>{setAiOpen(true);setNoticesOpen(false);setPaymentInfoOpen(false)}} className="grid h-11 w-11 place-items-center rounded-full border-2 border-white/30 bg-black text-white" aria-label="Open Oliva AI Agent" title="Oliva AI Agent"><Bot size={20}/></button>
            <div className="relative" ref={optionsRef}>
              <button type="button" onClick={()=>setMenuOpen(value=>!value)} aria-expanded={menuOpen} className="grid h-11 w-11 place-items-center rounded-full bg-white/10" aria-label="Open options"><MoreVertical size={20}/></button>
              {menuOpen&&<div className="absolute right-0 top-14 z-50 w-60 rounded-2xl border border-[#dfe3dc] bg-white p-2 text-[#111827] shadow-2xl">
                <Link href="/account" onClick={()=>setMenuOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]"><Settings size={17}/>My account</Link>
                {["owner","supervisor"].includes(role)&&<Link href="/owner/users" onClick={()=>setMenuOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]"><Users size={17}/>Account directory</Link>}
                {role==="owner"&&<Link href="/manage-users" onClick={()=>setMenuOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]"><User size={17}/>Create account</Link>}
                <button onClick={()=>{setNoticesOpen(true);setAiOpen(false);setPaymentInfoOpen(false);setMenuOpen(false)}} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]"><Bell size={17}/>Notices</button>
                <div className="my-1 border-t border-[#e5e7eb]"/>
                <div onClick={()=>setMenuOpen(false)}><LogoutButton className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"/></div>
              </div>}
            </div>
          </div>
        </div>
        {selectedSection==="home"&&<div id="profile" className="relative z-10 mx-auto mt-8 flex max-w-6xl items-center gap-4 scroll-mt-6">
          {profilePhoto?<Image src={profilePhoto} alt="Your profile photo" width={64} height={64} unoptimized className="h-16 w-16 rounded-full border-2 border-white/40 object-cover"/>:<div aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full border-2 border-white/40 bg-white/10 text-xl font-bold">{username.slice(0,1).toUpperCase()}</div>}
          <div><p className="text-[#d9bd75]">Good morning</p><h1 className="mt-1 text-3xl font-bold">{username}</h1><p className="mt-1 text-sm capitalize text-white/70">{role||"resident"} profile</p>{profileError&&<p role="status" className="mt-1 text-xs text-white/75">{profileError}</p>}</div>
        </div>}
      </header>
      <section className="mx-auto mt-8 max-w-6xl px-5 lg:px-10">
        {applicationError&&(selectedSection==="home"||selectedSection==="room"||selectedSection==="payments")&&<p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-800">{applicationError}</p>}
        <div className={`grid gap-4 ${selectedSection==="room"?"md:grid-cols-1":"md:grid-cols-[1.4fr_.6fr]"}`}>
          {(selectedSection==="home"||selectedSection==="room")&&<div id="room" className="scroll-mt-6 rounded-3xl bg-white p-6 shadow-xl shadow-[#173d31]/5">
            <p className="text-sm text-[#7a817b]">My accommodation</p>
            <h2 className="mt-2 text-2xl font-bold">Room assignment details</h2>
            {joiningApplication?<><div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#edf0ea] pt-5 text-sm sm:grid-cols-3">
              <div><p className="text-xs text-[#8a918b]">Resident</p><p className="mt-1 break-words font-bold">{joiningApplication.fullName}</p></div>
              <div><p className="text-xs text-[#8a918b]">Phone</p><p className="mt-1 break-words font-bold">{joiningApplication.phone}</p></div>
              <div><p className="text-xs text-[#8a918b]">Email</p><p className="mt-1 break-all font-bold">{joiningApplication.email}</p></div>
              {joiningApplication.aadhaarLast4&&<div><p className="text-xs text-[#8a918b]">Aadhaar</p><p className="mt-1 font-bold">•••• {joiningApplication.aadhaarLast4}</p></div>}
              <div><p className="text-xs text-[#8a918b]">Requested room</p><p className="mt-1 font-bold">{joiningApplication.roomNumber}</p></div>
              <div><p className="text-xs text-[#8a918b]">Sharing</p><p className="mt-1 font-bold">{joiningApplication.sharing}</p></div>
              <div><p className="text-xs text-[#8a918b]">Room type</p><p className="mt-1 font-bold">{joiningApplication.roomType}</p></div>
              {joiningApplication.joiningDate&&<div><p className="text-xs text-[#8a918b]">Joining date</p><p className="mt-1 font-bold">{joiningApplication.joiningDate}</p></div>}
              {joiningApplication.roomFeatures&&<div className="col-span-2"><p className="text-xs text-[#8a918b]">Room features</p><p className="mt-1 font-bold">{joiningApplication.roomFeatures}</p></div>}
              <div><p className="text-xs text-[#8a918b]">Application ID</p><p className="mt-1 font-bold">{joiningApplication.applicationId}</p></div>
            </div><p className="mt-4 text-xs leading-5 text-[#667168]">Your room number is a request until management confirms the assignment. Status: <strong>{joiningApplication.status}</strong>.</p></>:<p className="mt-4 border-t border-[#edf0ea] pt-5 text-sm leading-6 text-[#667168]">{joiningApplication===undefined?"Loading your application details...":"No joining application is linked to this account yet."}</p>}
          </div>}
          {(selectedSection==="home"||selectedSection==="payments")&&<div id="payments" className="scroll-mt-6 rounded-3xl bg-[#d9bd75] p-6 text-[#173d31]">
            <p className="text-sm font-bold">Payment information</p>
            {joiningApplication?<><p className="mt-3 text-sm">{joiningApplication.fullName} · {joiningApplication.applicationId}</p><p className="mt-3 text-2xl font-bold">₹{joiningApplication.monthlyRent.toLocaleString("en-IN")}</p><p className="text-sm">Monthly rent per person</p><div className="mt-4 space-y-2 border-t border-[#173d31]/15 pt-4 text-sm"><p>Advance: ₹3,000–₹5,000</p></div><p className="mt-3 text-xs leading-5">Amounts and payment verification must be confirmed by management.</p></>:<p className="mt-3 text-sm">{joiningApplication===undefined?"Loading payment details...":"Submit a joining application to see the rent details here."}</p>}
            {joiningApplication&&<div className="mt-4 rounded-xl bg-white/70 p-4 text-sm">
              <p className="font-bold">Pay monthly rent</p>
              <label className="mt-3 block text-xs font-bold">Rent month<input type="month" value={billingMonth} max={today.slice(0,7)} onChange={event=>setSelectedBillingMonth(event.target.value)} className="mt-1 w-full rounded-lg border border-[#b9c1b7] bg-white px-3 py-2 text-sm"/></label>
              {upiId?<><div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-xs">UPI ID:</span><code className="break-all font-bold">{upiId}</code><button type="button" onClick={copyUpiId} className="rounded-lg border border-[#173d31]/20 px-2 py-1 text-xs font-bold">Copy</button></div>
                {monthAlreadyPaid?<p className="mt-3 rounded-lg bg-[#edf3e8] p-3 text-xs font-bold">Rent for this month is already recorded as paid.</p>:<a href={`upi://pay?${new URLSearchParams({pa:upiId,pn:"Oliva Mens & Colive",am:String(joiningApplication.monthlyRent),cu:"INR",tn:`Rent ${billingMonth}`})}`} className="mt-3 block rounded-xl bg-[#173d31] px-4 py-3 text-center font-bold text-white">Open UPI app · Pay ₹{joiningApplication.monthlyRent.toLocaleString("en-IN")}</a>}
                <p className="mt-2 text-xs leading-5">On a computer, copy the UPI ID into your UPI app. Before paying, confirm the recipient shown by your app is Oliva Mens &amp; Colive. Payment is recorded only after management verifies it.</p>
                {upiCopyMessage&&<p role="status" className="mt-2 text-xs font-bold">{upiCopyMessage}</p>}
              </>:<p role="alert" className="mt-3 text-xs leading-5">UPI payments are not configured. Contact management to confirm the payment details.</p>}
            </div>}
            <div className="mt-4 rounded-xl bg-white/70 p-4">
              <p className="text-sm font-bold">Months paid: {paymentError?"—":paymentLoading?"…":paidMonths}</p>
              {paymentError&&<p role="alert" className="mt-2 text-xs leading-5 text-red-800">{paymentError}</p>}
              {paymentLoading&&<p className="mt-2 text-xs">Loading payment history...</p>}
              {!paymentLoading&&!paymentError&&paymentHistory.length===0&&<p className="mt-2 text-xs leading-5">No payment history has been recorded yet.</p>}
              {!paymentLoading&&!paymentError&&paymentHistory.length>0&&<ul className="mt-3 max-h-52 space-y-2 overflow-y-auto">
                {paymentHistory.map(payment=><li key={payment.id} className="flex items-start justify-between gap-3 border-t border-[#173d31]/10 pt-2 text-sm">
                  <span><strong className="block">{payment.month?new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric"}).format(new Date(`${payment.month}-01T00:00:00`)):"Billing month not set"}</strong><span className="text-xs">₹{payment.amount.toLocaleString("en-IN")}{payment.recordedAt&&` · ${new Date(payment.recordedAt).toLocaleDateString("en-IN")}`}</span></span>
                  <span className="shrink-0 rounded-full bg-[#edf3e8] px-2.5 py-1 text-xs font-bold">{payment.status}</span>
                </li>)}
              </ul>}
            </div>
            <button onClick={()=>{setPaymentInfoOpen(true);setAiOpen(false);setNoticesOpen(false)}} className="mt-5 w-full rounded-xl bg-[#173d31] py-3 text-sm font-bold text-white">Contact management</button>
          </div>}
        </div>
        {selectedSection==="services"&&<><div id="services" className="mt-8 scroll-mt-6 flex items-center justify-between"><h2 className="text-xl font-bold">Services and complaints</h2><Link href="/complaint" className="text-sm font-bold text-[#52705d]">Raise other complaint</Link></div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {services.map(([title,icon,href])=>{
            const icons: Record<string, typeof BedDouble>={BedDouble,IndianRupee,Wrench,Sparkles,Droplets,Wifi,Zap,Grid2X2,UserPlus:User};
            const Icon=icons[icon]||Grid2X2;
            return <Link key={title} href={href} onClick={title==="My Room"?()=>selectSection("room"):title==="Pay Rent"?()=>selectSection("payments"):undefined} target={title==="Electricity"?"_blank":undefined} rel={title==="Electricity"?"noopener noreferrer":undefined} className="group rounded-2xl border border-[#173d31]/8 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#edf3e8] text-[#315945]"><Icon size={21}/></div><p className="mt-4 text-sm font-bold">{title}</p></Link>
          })}
        </div></>}
      </section>
      {aiOpen&&<aside role="dialog" aria-label="Oliva AI Agent" className="fixed bottom-20 right-4 z-50 w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-[#dfe3dc] bg-white shadow-2xl lg:bottom-6">
        <div className="flex items-center justify-between bg-[#173d31] px-5 py-4 text-white"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#d9bd75] text-[#173d31]"><Bot size={20}/></div><div><p className="font-bold">Oliva AI Agent</p><p className="text-xs text-white/70">PG information only</p></div></div><button onClick={()=>setAiOpen(false)} aria-label="Close AI agent"><X size={20}/></button></div>
        <div className="h-72 overflow-y-auto space-y-3 p-4">
          {messages.map((message,index)=><div key={index} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${message.from==="ai"?"bg-[#edf3e8] text-[#111827]":"ml-auto bg-[#173d31] text-white"}`}>{message.text}</div>)}
        </div>
        <div className="flex gap-2 border-t border-[#edf0ea] p-3"><input value={question} onChange={event=>setQuestion(event.target.value)} onKeyDown={event=>{if(event.key==="Enter")askOliva();}} className="min-w-0 flex-1 rounded-xl border border-[#b9c1b7] px-3 py-3 text-sm text-[#111827] outline-none" placeholder="Ask about Oliva PG"/><button onClick={askOliva} className="grid h-12 w-12 place-items-center rounded-xl bg-[#d9bd75] text-[#173d31]" aria-label="Send question"><Send size={18}/></button></div>
      </aside>}
      {noticesOpen&&<aside role="dialog" aria-label="Notices" className="fixed bottom-20 right-4 z-50 w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-[#dfe3dc] bg-white shadow-2xl lg:bottom-6">
        <div className="flex items-center justify-between bg-[#173d31] px-5 py-4 text-white"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#d9bd75] font-bold text-[#173d31]">N</span><div><p className="font-bold">Notices</p><p className="text-xs text-white/70">Oliva announcements</p></div></div><button onClick={()=>setNoticesOpen(false)} aria-label="Close notices"><X size={20}/></button></div>
        <div className="p-5 text-sm text-[#4b5563]"><p>No notices have been posted yet.</p><p className="mt-3">For urgent updates, contact Oliva at <a className="font-bold text-[#173d31] underline" href="tel:+917799478510">7799478510</a>.</p></div>
      </aside>}
      {paymentInfoOpen&&<aside role="dialog" aria-label="Payment information" className="fixed bottom-20 right-4 z-50 w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-[#dfe3dc] bg-white shadow-2xl lg:bottom-6">
        <div className="flex items-center justify-between bg-[#173d31] px-5 py-4 text-white"><div><p className="font-bold">Payment information</p><p className="text-xs text-white/70">Please confirm before paying</p></div><button onClick={()=>setPaymentInfoOpen(false)} aria-label="Close payment information"><X size={20}/></button></div>
        <div className="p-5 text-sm leading-6 text-[#4b5563]"><p>Use Pay Rent in your dashboard to open your UPI app with the monthly rent amount. Verify the recipient before paying; management must confirm payment before it is recorded.</p><a className="mt-4 inline-block font-bold text-[#173d31] underline" href="tel:+917799478510">Call 7799478510</a></div>
      </aside>}
      </div>
      <AccountTaskbar
        role="resident"
        active={selectedSection}
        onSelectSection={section=>{
          if(section==="home"||section==="room"||section==="payments"||section==="services")selectSection(section);
        }}
      />
    </main>
  );
}
