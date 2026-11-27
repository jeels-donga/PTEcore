"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mic,
  PenLine,
  BookOpen,
  Headphones,
  Activity,
  Repeat,
  Image as ImageIcon,
  MessageSquare,
  HelpCircle,
  FileText,
  Mail,
  Type,
  CheckSquare,
  ArrowUpDown,
  SquareMousePointer,
  CircleDot,
  AudioLines,
  ListChecks,
  TextCursorInput,
  CircleCheck,
  Sparkles,
  Highlighter,
  Keyboard,
} from "lucide-react";
import type { ImportantSubmoduleMeta, ModuleKey } from "@/lib/pte-catalog";

interface HubItem extends ImportantSubmoduleMeta {
  total: number;
}

const TABS: { key: string; module: ModuleKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "speaking", module: "Speaking", label: "Speaking", icon: Mic },
  { key: "writing", module: "Writing", label: "Writing", icon: PenLine },
  { key: "reading", module: "Reading", label: "Reading", icon: BookOpen },
  { key: "listening", module: "Listening", label: "Listening", icon: Headphones },
];

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Activity,
  Repeat,
  Image: ImageIcon,
  MessageSquare,
  HelpCircle,
  FileText,
  Mail,
  Type,
  CheckSquare,
  ArrowUpDown,
  SquareMousePointer,
  CircleDot,
  AudioLines,
  ListChecks,
  TextCursorInput,
  CircleCheck,
  Sparkles,
  Highlighter,
  Keyboard,
};

export function ImportantHubClient({
  items,
  initialTab,
}: {
  items: HubItem[];
  initialTab: string;
}) {
  const router = useRouter();
  const normalized = TABS.find(
    (t) => t.key === initialTab.toLowerCase()
  )?.key ?? "speaking";
  const [activeTab, setActiveTab] = useState(normalized);

  const activeModule =
    TABS.find((t) => t.key === activeTab)?.module ?? "Speaking";
  const visibleItems = items.filter((i) => i.module === activeModule);

  const selectTab = (key: string) => {
    setActiveTab(key);
    router.replace(`/important-questions?tab=${key}`, { scroll: false });
  };

  return (
    <div className="lumina-page-wrapper">
      <div className="mx-auto max-w-[932px] rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-10">
        {/* Hero Row */}
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[32px] font-extrabold text-[#0f172a] sm:text-[35.2px]">
              Important Practice
            </h1>
            <p className="mt-2 text-[16.8px] text-[#64748b]">
              Sharpen your skills with targeted practice questions
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/important-illustration.svg"
            alt="Important Practice"
            className="hidden h-[160px] w-[260px] shrink-0 object-contain sm:block"
          />
        </div>

        {/* Floating Tab Bar */}
        <div className="mt-6 flex flex-wrap items-center rounded-2xl border border-[#f1f5f9] bg-white px-2 shadow-[0_2px_10px_rgba(0,0,0,0.04)] sm:max-w-[707px]">
          {TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const isActive = tab.key === activeTab;
            return (
              <React.Fragment key={tab.key}>
                {idx > 0 && (
                  <div
                    className="hidden h-7 w-px bg-[#e2e8f0] sm:block"
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  onClick={() => selectTab(tab.key)}
                  className={`relative flex flex-1 cursor-pointer items-center justify-center gap-2 px-4 py-4 text-sm font-semibold transition ${
                    isActive
                      ? "text-[#6366f1]"
                      : "text-[#64748b] hover:text-[#181b3a]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute right-4 bottom-0 left-4 h-[3px] rounded-full bg-[#6366f1]" />
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* Submodule Cards Grid */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {visibleItems.map((sub) => {
            const Icon = ICON_MAP[sub.iconName] ?? FileText;
            return (
              <Link
                key={sub.slug}
                href={`/important-questions/${encodeURIComponent(sub.module)}/${encodeURIComponent(sub.slug)}`}
                className="flex min-h-[180px] flex-col justify-between rounded-2xl border border-[#f1f5f9] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition hover:-translate-y-0.5 hover:border-[#c7d2fe] hover:shadow-md"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f5f3ff] text-[#6366f1]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#181b3a]">
                      {sub.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#64748b]">
                      {sub.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#f8fafc] pt-3 text-xs font-semibold text-[#64748b]">
                  <span>Total Questions {sub.total}</span>
                  <span className="text-[#6366f1]">Start Studying →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
