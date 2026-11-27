"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  ChevronDown,
  Flame,
  Crown,
  Gem,
  Target,
  Mic,
  BookOpen,
  PenLine,
  Headphones,
  EllipsisVertical,
  ArrowUp,
  ArrowDown,
  Award,
} from "lucide-react";
import type { DashboardPayload } from "@/lib/dashboard-data";
import { NotificationBell } from "@/components/notification-bell";
import {
  OverallScoreProgressChart,
  SkillsGainedRadarChart,
} from "@/components/dashboard-charts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function SectionIcon({ section }: { section: string }) {
  const s = section.toLowerCase();
  if (s.includes("speaking")) return <Mic className="h-5 w-5 text-[#181b3a]" />;
  if (s.includes("writing")) return <PenLine className="h-5 w-5 text-[#181b3a]" />;
  if (s.includes("listening")) return <Headphones className="h-5 w-5 text-[#181b3a]" />;
  return <BookOpen className="h-5 w-5 text-[#181b3a]" />;
}

export function DashboardClient({ data }: { data: DashboardPayload }) {
  const router = useRouter();
  const [activityFilter, setActivityFilter] = useState<string>("Active");

  const expiresFormatted = new Date(data.user.accessExpires).toLocaleString(
    "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }
  );

  const filteredActivities =
    activityFilter === "Active" || activityFilter === "All"
      ? data.recentActivity
      : data.recentActivity.filter(
          (a) => a.section.toLowerCase() === activityFilter.toLowerCase()
        );

  const kpis = [
    {
      value: data.totalTests,
      label: "Total Tests",
      delta: 0,
    },
    {
      value: data.activeMocks,
      label: "Active Mocks",
      delta: 0,
    },
    {
      value: data.attemptsCount,
      label: "Attempts",
      delta: data.attemptsDeltaPct,
    },
    {
      value: data.bestScore,
      label: "Best Score",
      delta: data.bestScoreDeltaPct,
    },
  ];

  return (
    <div className="dashboard-layout">
      {/* Left Main Content Column */}
      <div className="dashboard-left">
        {/* Dashboard Header Flex */}
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-extrabold leading-[1.6] text-[#181b3a]">
              PTE Practice Board
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[13.6px] font-semibold text-[#64748b]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#10b981]" />
              <span>Access Expires: {expiresFormatted}</span>
              <span className="text-[#cbd5e1]">•</span>
              <Link
                href="/settings"
                className="text-xs font-semibold text-[#6366f1] hover:underline"
              >
                Account Settings
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <NotificationBell initialUnread={data.unreadNotifications} />
          </div>
        </header>

        {/* KPI Stat Cards Row */}
        <section
          className="dashboard-stats-grid"
          aria-label="Key performance metrics"
        >
          {kpis.map((kpi) => {
            const isNegative = kpi.delta < 0;
            return (
              <div
                key={kpi.label}
                className="flex min-h-[146px] flex-col justify-between rounded-2xl bg-[#f0f4ff] p-6 transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div className="text-[24px] font-extrabold text-[#6366f1]">
                  {kpi.value}
                </div>
                <div className="text-[12.8px] font-semibold text-[#8a8c9e]">
                  {kpi.label}
                </div>
                <div
                  className={`mt-2 inline-flex items-center gap-1 text-[12px] font-bold ${
                    isNegative ? "text-[#ef4444]" : "text-[#50d890]"
                  }`}
                >
                  {isNegative ? (
                    <ArrowDown className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowUp className="h-3.5 w-3.5" />
                  )}
                  <span>{kpi.delta}%</span>
                </div>
              </div>
            );
          })}
        </section>

        {/* Charts Row: Overall Score Progress (2fr) + Skills gained (1fr) */}
        <section className="dashboard-charts-grid" aria-label="Progress charts">
          <div>
            <h3 className="mb-3 text-[17.6px] font-bold text-[#181b3a]">
              Overall Score Progress
            </h3>
            <OverallScoreProgressChart data={data.overallProgress} />
          </div>

          <div>
            <h3 className="mb-3 text-[17.6px] font-bold text-[#181b3a]">
              Skills gained
            </h3>
            <SkillsGainedRadarChart data={data.skillsRadar} />
          </div>
        </section>

        {/* Recent Activity List */}
        <section aria-label="Recent activity">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[17.6px] font-bold text-[#181b3a]">
              Recent Activity
            </h3>

            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#9698fa] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#7c7ef8]">
                <span>{activityFilter}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                {["Active", "Speaking", "Writing", "Reading", "Listening"].map(
                  (opt) => (
                    <DropdownMenuItem
                      key={opt}
                      onClick={() => setActivityFilter(opt)}
                      className="cursor-pointer"
                    >
                      {opt}
                    </DropdownMenuItem>
                  )
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-8 text-center text-sm text-[#64748b]">
              No completed attempts match this filter yet.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredActivities.map((act) => (
                <div key={act.id} className="recent-activity-row">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f8fafc]">
                    <SectionIcon section={act.section} />
                  </div>

                  <div className="min-w-0 flex-1 sm:max-w-[160px]">
                    <div className="truncate text-sm font-bold text-[#181b3a]">
                      {act.section}
                    </div>
                    <div className="truncate text-xs text-[#8a8c9e]">{act.testTitle}</div>
                  </div>

                  <div className="shrink-0 text-right text-xs font-bold text-[#50d890] sm:w-12 sm:text-sm">
                    {act.percentage}%
                  </div>

                  <div className="recent-activity-bar flex-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                      <div
                        className="h-full rounded-full bg-[#50d890] transition-all"
                        style={{
                          width: `${Math.max(4, Math.min(100, act.percentage))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="shrink-0 text-right text-xs font-bold text-[#181b3a] sm:min-w-[96px] sm:text-sm">
                    Score: {act.score} / 90
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`Actions for ${act.testTitle}`}
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748b] hover:bg-slate-100"
                    >
                      <EllipsisVertical className="h-5 w-5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem
                        onClick={() =>
                          router.push(
                            `/test/${act.testId}/results?attempt=${act.attemptId}`
                          )
                        }
                        className="cursor-pointer"
                      >
                        View Score Report
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          router.push(
                            `/test/${act.testId}/onboarding?target=${act.section.toLowerCase()}`
                          )
                        }
                        className="cursor-pointer"
                      >
                        Practice Again
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right Rail (280px fixed on desktop) */}
      <aside className="dashboard-right" aria-label="Community and achievements">
        {/* Community Card */}
        <div>
          <Link
            href="/community"
            className="mb-3 flex items-center justify-between text-[16px] font-bold text-[#181b3a] hover:text-[#6366f1]"
          >
            <span>Community</span>
            <ChevronRight className="h-4 w-4 text-[#64748b]" />
          </Link>

          <Link
            href="/community"
            className="grid grid-cols-5 gap-2 rounded-2xl bg-[#181b3a] p-4 shadow-sm transition-transform hover:scale-[1.01]"
          >
            {data.leaderboardTop5.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col items-center text-center"
              >
                <div className="flex h-[58px] w-full flex-col items-center justify-between rounded bg-white p-1 shadow-[0_2px_5px_rgba(0,0,0,0.2)]">
                  <div className="h-1.5 w-full rounded-sm bg-[#f59e0b]" />
                  <Award className="h-4 w-4 text-[#6366f1]" />
                  <span className="text-[9px] font-extrabold text-[#181b3a]">
                    {entry.overallScore}
                  </span>
                </div>
                <span className="mt-1.5 w-full truncate text-[10px] font-bold text-white">
                  {entry.shortName}
                </span>
                <span className="text-[10px] font-medium text-slate-300">
                  {entry.overallScore}pt
                </span>
              </div>
            ))}
          </Link>
        </div>

        {/* Achievements Cards */}
        <div>
          <h3 className="mb-3 text-[16px] font-bold text-[#181b3a]">
            Achievements
          </h3>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3.5 rounded-xl bg-[#a8a5ff] p-4 text-white">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/30">
                <Flame className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-base font-extrabold leading-tight">
                  {data.user.streakDays} Days
                </div>
                <div className="text-xs font-medium text-white/90">Streaks</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl bg-[#a8a5ff] p-4 text-white">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/30">
                <Crown className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-base font-extrabold leading-tight">
                  {data.attemptsCount}
                </div>
                <div className="text-xs font-medium text-white/90">
                  Tests Completed
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl bg-[#a8a5ff] p-4 text-white">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/30">
                <Gem className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-base font-extrabold leading-tight">
                  {data.bestScore} total
                </div>
                <div className="text-xs font-medium text-white/90">
                  Best Score
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA Card */}
        <div className="mt-auto flex flex-col items-center rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6 text-center">
          <Target className="h-10 w-10 text-[#181b3a]" />
          <p className="mt-3 text-sm font-medium text-[#475569]">
            Master your PTE exam by practicing daily with AI scoring.
          </p>
          <Link
            href="/practice-tests"
            className="mt-5 inline-flex h-[46px] w-full items-center justify-center rounded-3xl bg-[#181b3a] px-6 text-[13.6px] font-semibold text-white transition hover:bg-[#272b59]"
          >
            Start new practice
          </Link>
        </div>
      </aside>
    </div>
  );
}
