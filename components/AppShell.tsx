"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SimulationFloatingBadge } from "./Simulation";
import { ThemeToggle } from "./ThemeToggle";

const TABS = [
  { href: "/", label: "Calculator" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/simulator", label: "Simulator" },
  { href: "/report", label: "Report" },
];

/** Sticky header with logo, tabs and theme toggle, wrapped around every page. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen">
      <header className="print:hidden sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              FP
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">Fiverr Project Financial Planner</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Costs, returns and business case</p>
            </div>
          </div>

          <nav aria-label="Main" className="order-last w-full md:order-none md:w-auto">
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {TABS.map((tab) => {
                const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-center text-sm font-medium transition md:flex-none ${
                      active
                        ? "bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          <ThemeToggle />
        </div>
      </header>

            <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8 print:max-w-none print:p-0">{children}</main>

      <SimulationFloatingBadge />
    </div>
  );
}