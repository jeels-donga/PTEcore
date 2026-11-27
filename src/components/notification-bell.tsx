"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Settings } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: number;
  created_at: string;
}

export function NotificationBell({ initialUnread = 0 }: { initialUnread?: number }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/student/notifications", {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (active && Array.isArray(data.notifications)) {
          setItems(data.notifications);
          const unread = data.notifications.filter(
            (n: NotificationItem) => n.is_read === 0
          ).length;
          setUnreadCount(unread);
          setLoaded(true);
        }
      } catch {
        // Ignore network hiccup during polling
      }
    };
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleOpenChange = async (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && unreadCount > 0) {
      setUnreadCount(0);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      try {
        await fetch("/api/student/notifications", { method: "PATCH" });
      } catch {
        // Ignore
      }
    }
  };

  const dotColor = (type: string) => {
    if (type === "warning") return "#f59e0b";
    if (type === "prediction") return "#8b5cf6";
    return "#3b82f6";
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        aria-label="Open notifications"
        className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#181b3a] transition-colors hover:bg-slate-100"
      >
        <Bell className="h-6 w-6" />
        {unreadCount > 0 && (
          <span
            className="bell-unread-dot absolute top-1.5 right-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#ef4444]"
            aria-label={`${unreadCount} unread notifications`}
          />
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[320px] max-w-[90vw] rounded-xl border border-[#e2e8f0] bg-white p-0 shadow-[0_10px_25px_rgba(0,0,0,0.1)]"
      >
        <div className="flex items-center justify-between border-b border-[#f1f5f9] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-[#181b3a]">Notifications</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-xs font-semibold text-[#3b82f6]">
                {unreadCount} New
              </span>
            )}
          </div>
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#64748b] hover:text-[#6366f1]"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </Link>
        </div>
        <div className="max-h-[340px] overflow-y-auto">
          {!loaded ? (
            <div className="px-4 py-6 text-center text-sm text-[#64748b]">
              Loading notifications...
            </div>
          ) : items.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-[#64748b]">
              You&apos;re all caught up!
            </div>
          ) : (
            <div className="divide-y divide-[#f1f5f9]">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-3 px-4 py-3 ${
                    item.is_read === 0 ? "bg-[#f8fafc]" : "bg-white"
                  }`}
                >
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: dotColor(item.type) }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-[#1e293b]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[12px] leading-snug text-[#64748b]">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[11px] text-[#94a3b8]">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
