"use client";

import Link from "next/link";
import {
  BedDouble,
  ClipboardList,
  CreditCard,
  Grid2X2,
  Home,
  MessageSquareText,
  UserRound,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type AccountRole = "owner" | "resident" | "supervisor";
export type TaskbarAction = "home" | "room" | "payments" | "services" | "work" | "requests";

type TaskbarItem = {
  id: string;
  label: string;
  ariaLabel?: string;
  href: string;
  icon: LucideIcon;
  action?: TaskbarAction;
};

const sections: Record<AccountRole, TaskbarItem[]> = {
  owner: [
    { id: "profile", label: "Profile", href: "/account", icon: UserRound },
    { id: "residents", label: "Residents", ariaLabel: "Residents management", href: "/owner/users?view=residents", icon: Users },
    { id: "supervisor-activity", label: "Activity", ariaLabel: "Supervisor activity", href: "/owner/users?view=requests", icon: ClipboardList },
    { id: "payments", label: "Payments", ariaLabel: "Payments status", href: "/owner/users?view=payments", icon: CreditCard },
    { id: "complaints", label: "Complaints", href: "/owner/users?view=complaints", icon: MessageSquareText },
  ],
  resident: [
    { id: "profile", label: "Profile", href: "/account", icon: UserRound },
    { id: "home", label: "Home", href: "/dashboard?section=home", icon: Home, action: "home" },
    { id: "room", label: "My Room", href: "/dashboard?section=room", icon: BedDouble, action: "room" },
    { id: "payments", label: "Payments", href: "/dashboard?section=payments", icon: CreditCard, action: "payments" },
    { id: "services", label: "Services", href: "/dashboard?section=services", icon: Grid2X2, action: "services" },
  ],
  supervisor: [
    { id: "profile", label: "Profile", href: "/account", icon: UserRound },
    { id: "home", label: "Home", href: "/supervisor?section=home", icon: Home, action: "home" },
    { id: "residents", label: "Residents", href: "/owner/users?view=residents", icon: Users },
    { id: "work", label: "Assigned Work", href: "/supervisor?section=work", icon: ClipboardList, action: "work" },
    { id: "requests", label: "Requests", href: "/supervisor?section=requests", icon: Wrench, action: "requests" },
  ],
};

type AccountTaskbarProps = {
  role: AccountRole;
  active?: string | null;
  onSelectSection?: (section: TaskbarAction) => void;
};

export default function AccountTaskbar({ role, active = null, onSelectSection }: AccountTaskbarProps) {
  return (
    <nav aria-label={`${role} account sections`} className="fixed inset-x-0 bottom-0 z-50 border-t border-[#173d31]/10 bg-white/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(23,61,49,0.08)] backdrop-blur">
      <div className="mx-auto grid max-w-5xl grid-cols-5 gap-1">
        {sections[role].map(({ id, label, ariaLabel = label, href, icon: Icon, action }) => {
          const className = `flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-bold transition sm:text-xs ${
            active === id ? "text-[#173d31]" : "text-[#748076] hover:bg-[#edf3e8]"
          }`;
          const content = <><Icon size={20} aria-hidden="true" /><span className="max-w-full truncate">{label}</span></>;
          if (action && onSelectSection) {
            return (
              <button
                key={id}
                type="button"
                aria-current={active === id ? "page" : undefined}
                aria-label={ariaLabel}
                title={ariaLabel}
                onClick={() => onSelectSection(action)}
                className={className}
              >
                {content}
              </button>
            );
          }
          return (
            <Link
              key={id}
              href={href}
              aria-current={active === id ? "page" : undefined}
              aria-label={ariaLabel}
              title={ariaLabel}
              className={className}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
