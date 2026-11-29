import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { PlannerProvider } from "@/components/PlannerProvider";
import { AppShell } from "@/components/AppShell";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Fiverr Project Financial Planner",
  description: "Calculate costs and returns and build a business case report.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: next-themes adds the theme class before React loads.
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.className} bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100`}
      >
        <ThemeProvider>
          <PlannerProvider>
            <AppShell>{children}</AppShell>
          </PlannerProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}