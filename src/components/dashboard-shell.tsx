"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Star,
  CircleHelp,
  MessageCircle,
  LogOut,
  Menu,
  Settings,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { NotificationBell } from "@/components/notification-bell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ShellUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Practice Test", href: "/practice-tests", icon: BookOpen },
  { label: "Mock Test", href: "/mock-tests", icon: ClipboardList },
  { label: "Prediction File", href: "/predictions", icon: Star },
  { label: "Important Questions", href: "/important-questions", icon: CircleHelp },
  { label: "Write Review", href: "/review", icon: MessageCircle },
];

function computeInitials(name?: string) {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function DashboardShell({
  user,
  children,
}: {
  user: ShellUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Match reference sidebar visibility rules: hide on auth, standalone review, active test, or important-questions study player (>=3 segments)
  const segments = pathname.split("/").filter(Boolean);
  const isImportantStudy =
    pathname.startsWith("/important-questions/") && segments.length >= 3;
  const hideChrome =
    !user ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/review" ||
    pathname.startsWith("/test/") ||
    isImportantStudy;

  if (hideChrome) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = computeInitials(user?.name);

  return (
    <div className="app-layout">
      {/* Mobile Sticky Header (<= 1024px) */}
      <header className="mobile-header">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#181b3a] hover:bg-slate-100"
        >
          <Menu className="h-6 w-6" />
        </button>

        <Link href="/dashboard" className="no-underline">
          <BrandLogo compact />
        </Link>

        <div className="flex items-center gap-2">
          <NotificationBell />
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Student menu"
              className="flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#e2e8f0] text-xs font-bold text-[#4a5568]"
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="min-w-[200px] rounded-xl border border-[#e2e8f0] bg-white p-2 shadow-[0_10px_25px_rgba(0,0,0,0.1)]"
            >
              <div className="px-2 py-1.5">
                <p className="text-sm font-semibold text-[#0f172a]">{user.name}</p>
                <p className="truncate text-xs text-[#64748b]">{user.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => router.push("/settings")}
                className="cursor-pointer rounded-lg px-2 py-2 text-sm text-[#1e293b]"
              >
                <Settings className="mr-2 h-4 w-4" />
                Account Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleLogout}
                className="mt-1 cursor-pointer rounded-lg bg-[#fee2e2] px-2 py-2 text-sm font-medium text-[#ef4444] focus:bg-[#fecaca]"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      <div
        className={`mobile-sidebar-overlay ${mobileOpen ? "open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Persistent Left Sidebar (300px Desktop, 280px Drawer Mobile) */}
      <aside className={`lumina-sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="lumina-sidebar-header">
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Toggle sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#374151] lg:cursor-default"
          >
            <Menu className="h-6 w-6" />
          </button>
          <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
            <BrandLogo />
          </Link>
          <div className="w-6" aria-hidden="true" />
        </div>

        <nav className="lumina-sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`lumina-nav-link ${isActive ? "active" : ""}`}
              >
                <Icon className="h-[22px] w-[22px] shrink-0 text-[#374151]" strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="lumina-sidebar-footer">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="lumina-logout-btn"
          >
            <LogOut className="h-5 w-5 rotate-180" />
            <span>{loggingOut ? "Logging out..." : "Log Out"}</span>
          </button>
        </div>
      </aside>

      {/* Scrollable Main Area */}
      <main className="main-content">{children}</main>
    </div>
  );
}
