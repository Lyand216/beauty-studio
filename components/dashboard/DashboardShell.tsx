"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { LogOut, Menu, RefreshCw, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import type { SyncState } from "@/lib/store";
import { cn } from "@/lib/utils";

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

export interface DashboardUser {
  name: string;
  email: string;
  roleLabel: string;
  avatarUrl?: string;
}

interface DashboardShellProps {
  portalLabel: string;
  pageTitle: string;
  pageDescription: string;
  navItems: DashboardNavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  user: DashboardUser;
  syncStatus: SyncState;
  onRefresh: () => void;
  onLogout: () => void;
  children: ReactNode;
}

function SidebarContent({
  portalLabel,
  navItems,
  activeNav,
  onSelectNav,
  user,
  syncStatus,
  onLogout,
  onCloseMobile,
}: {
  portalLabel: string;
  navItems: DashboardNavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  user: DashboardUser;
  syncStatus: SyncState;
  onLogout: () => void;
  onCloseMobile?: () => void;
}) {
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="size-8" />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-tight text-navy">
              BEAUTY STUDIO
            </p>
            <p className="truncate font-mono text-[10px] uppercase tracking-wider text-cobalt">
              {portalLabel}
            </p>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-navy/60 hover:bg-mist hover:text-navy lg:hidden"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Menu workspace" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-wider text-navy/45">
          Menu Utama
        </p>
        {navItems.map((item) => {
          const active = item.id === activeNav;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectNav(item.id);
                onCloseMobile?.();
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-150",
                active
                  ? "bg-mist font-semibold text-cobalt"
                  : "font-medium text-navy/70 hover:bg-porcelain hover:text-navy",
              )}
            >
              <span
                className={cn(
                  "shrink-0",
                  active ? "text-cobalt" : "text-navy/50",
                )}
              >
                {item.icon}
              </span>
              <span className="flex-1 truncate">{item.label}</span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
                    active
                      ? "bg-cobalt text-surface"
                      : "bg-porcelain text-navy/70 border border-line",
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom User & Sync Section */}
      <div className="shrink-0 border-t border-line p-4">
        <div className="flex items-center gap-3">
          {user.avatarUrl ? (
            <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-line bg-mist">
              <Image
                src={user.avatarUrl}
                alt={user.name}
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mist font-display text-xs font-bold text-cobalt">
              {initials || "BS"}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-navy">
                {user.name}
              </p>
              <span className="shrink-0 rounded-full bg-mist px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cobalt">
                {user.roleLabel}
              </span>
            </div>
            <p className="truncate font-mono text-[11px] text-navy/55">
              {user.email}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-navy/55">
            <span
              className={cn(
                "size-2 rounded-full",
                syncStatus === "error"
                  ? "bg-cobalt"
                  : syncStatus === "syncing"
                    ? "animate-pulse bg-plum"
                    : "bg-plum",
              )}
              aria-hidden="true"
            />
            {syncStatus === "syncing"
              ? "Menyinkronkan..."
              : syncStatus === "error"
                ? "Gangguan sync"
                : "PostgreSQL aktif"}
          </span>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-porcelain px-2.5 py-1.5 text-xs font-medium text-navy transition-colors hover:border-cobalt/40 hover:bg-mist hover:text-cobalt"
          >
            <LogOut size={13} aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({
  portalLabel,
  pageTitle,
  pageDescription,
  navItems,
  activeNav,
  onSelectNav,
  user,
  syncStatus,
  onRefresh,
  onLogout,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-porcelain text-navy">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-line">
        <SidebarContent
          portalLabel={portalLabel}
          navItems={navItems}
          activeNav={activeNav}
          onSelectNav={onSelectNav}
          user={user}
          syncStatus={syncStatus}
          onLogout={onLogout}
        />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Tutup panel navigasi"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-navy/35 backdrop-blur-xs"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-line bg-surface shadow-xl">
            <SidebarContent
              portalLabel={portalLabel}
              navItems={navItems}
              activeNav={activeNav}
              onSelectNav={onSelectNav}
              user={user}
              syncStatus={syncStatus}
              onLogout={onLogout}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line bg-porcelain/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-navy hover:bg-mist lg:hidden"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold tracking-tight text-navy sm:text-xl">
                {pageTitle}
              </h1>
              <p className="hidden truncate text-xs text-navy/60 sm:block">
                {pageDescription}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={syncStatus === "syncing"}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-navy transition-colors hover:border-cobalt/40 hover:bg-mist hover:text-cobalt disabled:opacity-60"
          >
            <RefreshCw
              size={13}
              className={syncStatus === "syncing" ? "animate-spin" : ""}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Muat ulang</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
