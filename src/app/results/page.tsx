import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Target, CheckCircle2, Clock, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PteHeroBanner } from "@/components/pte-hero-banner";

export const dynamic = "force-dynamic";

export default async function AnalyticsResultsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const attempts = await prisma.testAttempt.findMany({
    where: { userId: user.id },
    include: {
      test: { select: { id: true, title: true } },
    },
    orderBy: [{ completedAt: "desc" }, { startedAt: "desc" }],
  });

  const completed = attempts.filter((a) => a.status === "COMPLETED");
  const inProgress = attempts.filter((a) => a.status === "IN_PROGRESS");

  const avgScore =
    completed.length > 0
      ? Math.round(
          completed.reduce((sum, a) => sum + a.overallScore, 0) / completed.length
        )
      : 0;
  const bestScore =
    completed.length > 0
      ? Math.max(...completed.map((a) => a.overallScore))
      : 0;

  return (
    <div className="lumina-page-wrapper">
      <div className="mx-auto max-w-[1060px]">
        <PteHeroBanner activeTab="analytics" />

        <p className="mb-6 text-base font-medium text-[#64748b]">
          {completed.length} completed test attempts
        </p>

        {/* 4 Summary Tiles */}
        <div className="analytics-cards-grid">
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-6 text-center shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef2ff] text-[#6366f1]">
              <Target className="h-6 w-6" />
            </div>
            <div className="mt-3 text-4xl font-black text-[#6366f1]">
              {avgScore}
            </div>
            <div className="mt-1 text-sm font-medium text-[#64748b]">
              Average Score
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-6 text-center shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dcfce7] text-[#16a34a]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="mt-3 text-4xl font-black text-[#181b3a]">
              {completed.length}
            </div>
            <div className="mt-1 text-sm font-medium text-[#64748b]">
              Completed
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-6 text-center shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#d97706]">
              <Clock className="h-6 w-6" />
            </div>
            <div className="mt-3 text-4xl font-black text-[#181b3a]">
              {inProgress.length}
            </div>
            <div className="mt-1 text-sm font-medium text-[#64748b]">
              In Progress
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-6 text-center shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef2ff] text-[#6366f1]">
              <Trophy className="h-6 w-6" />
            </div>
            <div className="mt-3 text-4xl font-black text-[#181b3a]">
              {bestScore}
            </div>
            <div className="mt-1 text-sm font-medium text-[#64748b]">
              Best Score
            </div>
          </div>
        </div>

        {/* All Test Attempts Table */}
        <div className="rounded-3xl bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] sm:p-8">
          <h2 className="mb-5 text-xl font-extrabold text-[#181b3a]">
            All Test Attempts
          </h2>

          {attempts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#cbd5e1] p-10 text-center text-sm text-[#64748b]">
              No test attempts recorded yet. Start a Practice Test or Mock Test to
              see your score history.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#f1f5f9] text-xs font-bold text-[#181b3a]">
                    <th className="py-3 pr-4">Test</th>
                    <th className="py-3 px-3">Section</th>
                    <th className="py-3 px-3">Overall</th>
                    <th className="py-3 px-3">Speaking</th>
                    <th className="py-3 px-3">Writing</th>
                    <th className="py-3 px-3">Reading</th>
                    <th className="py-3 px-3">Listening</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {attempts.map((a) => {
                    const dt = a.completedAt ?? a.startedAt;
                    return (
                      <tr key={a.id} className="hover:bg-[#f8fafc]">
                        <td className="py-4 pr-4 font-semibold text-[#1e293b]">
                          <Link
                            href={`/test/${a.test.id}/results?attempt=${a.id}`}
                            className="hover:text-[#6366f1] hover:underline"
                          >
                            {a.test.title}
                          </Link>
                        </td>
                        <td className="py-4 px-3">
                          <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[11px] font-bold tracking-wide text-[#475569] uppercase">
                            {a.sectionScope}
                          </span>
                        </td>
                        <td className="py-4 px-3 font-extrabold text-[#6366f1]">
                          {a.overallScore}
                        </td>
                        <td className="py-4 px-3 font-medium text-[#334155]">
                          {a.speakingScore}
                        </td>
                        <td className="py-4 px-3 font-medium text-[#334155]">
                          {a.writingScore}
                        </td>
                        <td className="py-4 px-3 font-medium text-[#334155]">
                          {a.readingScore}
                        </td>
                        <td className="py-4 px-3 font-medium text-[#334155]">
                          {a.listeningScore}
                        </td>
                        <td className="py-4 px-3">
                          <span
                            className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${
                              a.status === "COMPLETED"
                                ? "bg-[#dcfce7] text-[#166534]"
                                : "bg-[#fef3c7] text-[#b45309]"
                            }`}
                          >
                            {a.status === "COMPLETED" ? "completed" : "in progress"}
                          </span>
                        </td>
                        <td className="py-4 pl-3 text-[#64748b]">
                          {dt.toLocaleDateString("en-US")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
