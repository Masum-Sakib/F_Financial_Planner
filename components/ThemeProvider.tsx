"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/** Follows the system light/dark setting until the user picks one. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}