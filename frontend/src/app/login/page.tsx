"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, KeyRound, UserRound } from "lucide-react";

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
  const videoRef = useRef<HTMLVideoElement>(null);
  const [creating, setCreating] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [photoConsent, setPhotoConsent] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream|null>(null);
  const [cameraError, setCameraError] = useState("");
  const [sharing, setSharing] = useState("2 Sharing");
  const [roomType, setRoomType] = useState("AC");
  const [roomNumber, setRoomNumber] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [roomFeatures, setRoomFeatures] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => () => cameraStream?.getTracks().forEach(track => track.stop()), [cameraStream]);

  function stopCamera() {
    if (videoRef.current) videoRef.current.srcObject = null;
    cameraStream?.getTracks().forEach(track => track.stop());
    setCameraStream(null);
  }

  async function startCamera() {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Live camera capture is not available in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStream(stream);
    } catch {
      setCameraError("Allow camera access to capture your required profile photo.");
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError("Wait for the camera preview, then capture again.");
      return;
    }
    const scale = Math.min(1, 720 / video.videoWidth, 720 / video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setProfilePhoto(canvas.toDataURL("image/jpeg", 0.82));
    setCameraError("");
    stopCamera();
  }

  async function submit() {
    if (submitting) return;
    setMessage("");
    if (!username.trim() || !password) {
      setMessage("Enter your user ID and password.");
      return;
    }
    if (creating) {
      if (!fullName.trim() || !/^\+?[0-9][0-9\s()-]{6,18}[0-9]$/.test(phone.trim())
        || !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || !isValidAadhaar(aadhaarNumber) || !profilePhoto || !photoConsent
        || !roomNumber.trim() || !isValidDate(joiningDate) || !roomFeatures.trim()) {
        setMessage("Check the required details: valid phone and email, Aadhaar, joining date, room details, and live photo consent.");
        return;
      }
    }
    setSubmitting(true);
    try {
      const body = creating
        ? { username, fullName, phone, email, password, aadhaarLast4: aadhaarNumber.slice(-4), profilePhoto, photoConsent, sharing, roomType, roomNumber: roomNumber.trim(), joiningDate, roomFeatures: roomFeatures.trim() }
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
      stopCamera();
      if (creating) {
        router.replace("/dashboard");
      } else {
        const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl");
        const roleHome = result.role === "owner" ? "/owner" : result.role === "supervisor" ? "/supervisor" : "/dashboard";
        const allowedCallback = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//")
          && ((result.role === "resident" && ["/dashboard", "/my-complaints", "/complaint", "/account"].some(prefix => callbackUrl.startsWith(prefix)))
            || (result.role === "supervisor" && ["/supervisor", "/manage-users", "/account"].some(prefix => callbackUrl.startsWith(prefix)))
            || (result.role === "owner" && ["/owner", "/manage-users", "/account"].some(prefix => callbackUrl.startsWith(prefix))));
        router.replace(allowedCallback && callbackUrl ? callbackUrl : roleHome);
      }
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
      <section className="grid place-items-start px-4 py-8 lg:place-items-center">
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
              <label className="text-sm font-bold">User ID<input value={username} onChange={e=>setUsername(e.target.value.toLowerCase())} autoComplete="username" pattern="[a-z0-9._-]{3,32}" minLength={3} maxLength={32} required placeholder="3–32 letters or numbers" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <label className="text-sm font-bold md:col-span-2">Password<input value={password} onChange={e=>setPassword(e.target.value)} type="password" autoComplete="new-password" minLength={10} maxLength={128} required placeholder="At least 10 characters" className="mt-2 w-full rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <label className="text-sm font-bold md:col-span-2">Room features<textarea value={roomFeatures} onChange={e=>setRoomFeatures(e.target.value)} maxLength={300} rows={3} required placeholder="e.g. attached bathroom, balcony, cupboard, study table" className="mt-2 w-full resize-none rounded-xl border border-[#b9c1b7] px-4 py-3 font-normal"/></label>
              <div className="md:col-span-2 rounded-2xl border border-[#dde3da] p-4">
                <p className="text-sm font-bold">Live profile photo</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {!cameraStream && !profilePhoto && <button type="button" onClick={()=>void startCamera()} className="rounded-xl bg-[#173d31] px-4 py-3 text-sm font-bold text-white">Start camera</button>}
                  {cameraStream && <button type="button" onClick={capturePhoto} className="rounded-xl bg-[#173d31] px-4 py-3 text-sm font-bold text-white">Capture photo</button>}
                  {profilePhoto && <button type="button" onClick={()=>{setProfilePhoto("");void startCamera();}} className="rounded-xl border border-[#173d31] px-4 py-3 text-sm font-bold text-[#173d31]">Retake photo</button>}
                </div>
                <video ref={videoRef} autoPlay playsInline muted className={`${cameraStream && !profilePhoto ? "block" : "hidden"} mt-4 aspect-video w-full max-w-md rounded-xl bg-black object-cover`}/>
                {profilePhoto && <div className="mt-4"><Image src={profilePhoto} alt="Captured profile photo" width={180} height={135} unoptimized className="aspect-[4/3] rounded-xl object-cover"/></div>}
                {cameraError && <p className="mt-3 text-sm font-bold text-red-700">{cameraError}</p>}
              </div>
              <label className="flex items-start gap-3 text-sm leading-6 md:col-span-2"><input type="checkbox" checked={photoConsent} onChange={e=>setPhotoConsent(e.target.checked)} required className="mt-1 h-4 w-4 accent-[#173d31]"/><span>Only Aadhaar&apos;s last four digits will be saved. I consent to storing this live photo for my resident profile.</span></label>
            </div>
          ) : (
            <>
              <p className="mb-6 text-center text-sm text-[#374151]">Sign in with your Oliva user ID and password.</p>
              <label className="mb-4 block text-sm font-bold text-[#111827]">User ID<div className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><UserRound size={18} className="text-[#526158]"/><input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" className="w-full px-3 py-3.5 font-normal outline-none" placeholder="Your user ID"/></div></label>
              <label className="block text-sm font-bold text-[#111827]">Password<div className="mt-2 flex items-center rounded-xl border border-[#b9c1b7] px-4"><KeyRound size={18} className="text-[#526158]"/><input value={password} onChange={e=>setPassword(e.target.value)} type="password" autoComplete="current-password" className="w-full px-3 py-3.5 font-normal outline-none" placeholder="Your password"/></div></label>
              {!creating && <Link href="/forgot-password" className="mt-4 block text-center text-sm font-bold text-[#526158] underline">Forgot password</Link>}
            </>
          )}
          <button onClick={submit} disabled={submitting} className="mt-6 w-full rounded-xl bg-[#173d31] py-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{submitting ? (creating ? "Creating account..." : "Signing in...") : (creating ? "Create account and join" : "Login")}</button>
          <button onClick={()=>{stopCamera();setCreating(value=>!value);setMessage("");}} disabled={submitting} className="mt-4 w-full py-2 text-sm font-bold text-[#173d31]">{creating ? "Back to login" : "New resident? Create an account"}</button>
          {message && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-center text-sm font-bold text-red-800">{message}</p>}
        </div>
      </section>
    </main>
  );
}
