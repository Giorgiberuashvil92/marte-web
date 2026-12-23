"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { FiAlertCircle, FiCalendar, FiCreditCard, FiHome, FiLogOut, FiTruck } from "react-icons/fi";
import { api } from "./model";
import { useFleet } from "./store";

const NAV = [
  { href: "/business", label: "მთავარი", icon: FiHome },
  { href: "/business/cars", label: "მანქანები", icon: FiTruck },
  { href: "/business/fines", label: "ჯარიმები", icon: FiAlertCircle },
  { href: "/business/expenses", label: "ხარჯები", icon: FiCreditCard },
  { href: "/business/plan", label: "გეგმა", icon: FiCalendar },
];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { company, refresh } = useFleet();
  async function signOut() {
    await api("/api/business-auth/logout", "POST").catch(() => undefined);
    await refresh();
  }
  return (
    <div className="min-h-dvh lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-[#DDE3EC] bg-white p-4 lg:flex">
        <div className="mb-6 flex items-center gap-2 px-2 pt-1 font-bold"><Image src="/logo.png" alt="" width={44} height={25} className="h-6 w-11 object-contain" />MARTE</div>
        <nav className="space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium ${pathname === href ? "bg-[#E8F0FF] text-[#0047B3]" : "text-[#46536A] hover:bg-[#F4F6F9]"}`}>
              <Icon size={19} />{label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-[#DDE3EC] pt-3">
          <p className="truncate px-3 text-[15px] font-semibold" title={company?.name}>{company?.name}</p>
          <button onClick={signOut} className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[15px] text-[#46536A] hover:bg-[#F4F6F9]"><FiLogOut size={18} />გასვლა</button>
        </div>
      </aside>
      <header className="flex items-center justify-between border-b border-[#DDE3EC] bg-white px-4 py-2 lg:hidden">
        <span className="truncate font-bold">{company?.name}</span>
        <button onClick={signOut} aria-label="გასვლა" className="grid size-11 place-items-center"><FiLogOut size={19} /></button>
      </header>
      <main className="mx-auto max-w-[1180px] px-4 pt-6 pb-28 sm:px-8 lg:pt-9 lg:pb-12">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-[#DDE3EC] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
            className={`flex min-h-15 flex-col items-center justify-center gap-1 text-[11px] font-medium ${pathname === href ? "text-[#0057D9]" : "text-[#5B687D]"}`}>
            <Icon size={20} />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
