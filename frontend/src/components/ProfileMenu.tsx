"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Settings, User, Users } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

type ProfileMenuProps = {
  role: string;
};

export default function ProfileMenu({ role }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-label="Open profile options"
        aria-expanded={open}
        className="flex h-11 items-center gap-2 rounded-full bg-white/10 px-3 text-white hover:bg-white/20"
      >
        <User size={19} />
        <span className="text-sm font-bold">Profile</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-14 z-50 w-60 rounded-2xl border border-[#dfe3dc] bg-white p-2 text-[#111827] shadow-2xl">
          <Link href="/account" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]">
            <Settings size={17} />My profile
          </Link>
          {role === "owner" && (
            <Link href="/owner/users" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]">
              <Users size={17} />Owner account directory
            </Link>
          )}
          {["owner", "supervisor"].includes(role) && (
            <Link href="/manage-users" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold hover:bg-[#edf3e8]">
              <User size={17} />Create account
            </Link>
          )}
          <div className="my-1 border-t border-[#e5e7eb]" />
          <LogoutButton className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-60" />
        </div>
      )}
    </div>
  );
}
