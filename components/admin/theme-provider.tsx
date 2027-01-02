"use client";


import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

export function AdminThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
      storageKey="bucks-admin-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
