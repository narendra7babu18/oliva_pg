"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function JoiningPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return (
    <main className="grid min-h-screen place-items-center bg-[#f4f6f1]">
      <p className="rounded-2xl bg-white px-6 py-4 font-bold text-[#173d31]">Opening your resident dashboard...</p>
    </main>
  );
}
