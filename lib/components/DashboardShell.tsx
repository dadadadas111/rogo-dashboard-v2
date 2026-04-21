"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { NAV_ITEMS } from "@/lib/config/navigation";
import { Sidebar } from "@/lib/components/Sidebar";
import { LogoutButton } from "@/lib/components/LogoutButton";
import { Badge } from "@/lib/components/ui/badge";
import { usePartnerContext } from "@/lib/hooks/usePartnerContext";

function getCurrentSection(pathname: string) {
  return NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session } = usePartnerContext();
  const currentSection = getCurrentSection(pathname);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-accent">Partner dashboard</p>
                  <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    {currentSection?.title ?? "Overview"}
                  </h1>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Clean workspace scaffolding for organizations, projects, products, users, and permissions.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">{session.email || "Signed out"}</Badge>
                  <Badge variant="accent">{session.activePartnerId ?? "No partner"}</Badge>
                  <LogoutButton />
                </div>
              </div>
              <Sidebar mode="mobile" />
            </div>
          </header>

          <main className="flex-1">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
