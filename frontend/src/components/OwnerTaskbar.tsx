"use client";

import Link from "next/link";
import { ClipboardList, CreditCard, UserRound, Users } from "lucide-react";

export type OwnerSection = "profile" | "residents" | "supervisor-activity" | "payments" | "complaints";

const sections: { id: OwnerSection; label: string; href: string; icon: typeof UserRound }[] = [
  { id: "profile", label: "Profile", href: "/account", icon: UserRound },
  { id: "residents", label: "Residents management", href: "/owner/users?view=residents", icon: Users },
  { id: "supervisor-activity", label: "Supervisor activity", href: "/owner/users?view=requests", icon: ClipboardList },
  { id: "payments", label: "Payments status", href: "/owner/users?view=payments", icon: CreditCard },
  { id: "complaints", label: "Complaints", href: "/owner/users?view=complaints", icon: ClipboardList },
];

type OwnerTaskbarProps = {
  active?: OwnerSection | null;
};

export default function OwnerTaskbar({ active = null }: OwnerTaskbarProps) {
  return (
    <nav aria-label="Owner sections" className="sticky top-0 z-30 -mx-5 overflow-x-auto bg-[#f4f6f1]/95 px-5 py-3 backdrop-blur">
      <div className="mx-auto flex min-w-max max-w-6xl gap-2">
        {sections.map(({ id, label, href, icon: Icon }) => (
          <Link
            key={id}
            href={href}
            aria-current={active === id ? "page" : undefined}
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
              active === id
                ? "bg-[#173d31] text-white shadow-sm"
                : "bg-white text-[#315945] hover:bg-[#e8eee4]"
            }`}
          >
            <Icon size={18} className="shrink-0" />
            <span className="whitespace-nowrap">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
