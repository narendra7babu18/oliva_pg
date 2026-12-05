"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

type LogoutButtonProps = {
  className: string;
};

export default function LogoutButton({ className }: LogoutButtonProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    if (!window.confirm("Are you sure you want to log out?")) return;
    setError("");
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not log out. Please try again.");
      router.replace("/login");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={logout} disabled={loggingOut} className={className}>
        <LogOut size={17} />{loggingOut ? "Logging out..." : "Log out"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm font-bold text-red-700">{error}</p>}
    </div>
  );
}
