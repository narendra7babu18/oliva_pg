"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, MoreVertical, Settings, User, Users } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

type ProfileMenuProps = {
  role: string;
  variant?: "profile" | "more";
};

export default function ProfileMenu({ role, variant = "profile" }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isMoreMenu = variant === "more";

  useEffect(() => {
    if (!open) return;
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-label={isMoreMenu ? "Open more options" : "Open profile options"}
        aria-expanded={open}
        className={`flex h-11 items-center gap-2 rounded-full bg-white/10 text-white hover:bg-white/20 ${isMoreMenu ? "w-11 justify-center" : "px-3"}`}
      >
        {isMoreMenu ? <MoreVertical size={21} /> : <><User size={19} /><span className="text-sm font-bold">Profile</span><ChevronDown size={16} /></>}
      </button>
      {open && (
        <div className="absolute right-0 top-14 z-50 w-60 rounded-2xl border border-[#dfe3dc] bg-white p-2 text-[#111827] shadow-2xl">
          {!isMoreMenu && <>
            <Link href="/account" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]">
              <Settings size={17} />My profile
            </Link>
            {["owner", "supervisor"].includes(role) && (
              <Link href="/owner/users" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]">
                <Users size={17} />Account directory
              </Link>
            )}
          </>}
          {role === "owner" && (
            <Link href="/manage-users" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]">
              <User size={17} />Create account
            </Link>
          )}
          <div className="my-1 border-t border-[#e5e7eb]" />
          <div onClick={() => setOpen(false)}>
            <LogoutButton className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-60" />
          </div>
        </div>
      )}
    </div>
  );
}
