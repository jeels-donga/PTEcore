import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Medal } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const entries = await prisma.leaderboardEntry.findMany({
    orderBy: { rank: "asc" },
  });

  const ribbonGradient = (rank: number) => {
    if (rank === 1) return "from-[#fbbf24] to-[#f59e0b]";
    if (rank === 2) return "from-[#94a3b8] to-[#64748b]";
    return "from-[#d97706] to-[#b45309]";
  };

  return (
    <div className="lumina-page-wrapper">
      <div className="mx-auto max-w-[1060px]">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[14.4px] font-semibold text-[#64748b] hover:text-[#181b3a]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>

        <header className="mt-6 mb-10 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-[56px] sm:leading-[1.1]">
            <span className="text-[#a0aec0]">Community</span>{" "}
            <span className="text-[#1a202c]">Leaderboard</span>
          </h1>
          <p className="mt-3 text-[17.6px] text-[#64748b]">
            Get inspired by our top performing students
          </p>
        </header>

        <div className="lumina-grid">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="relative overflow-hidden rounded-3xl bg-white px-6 py-8 text-center shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-transform hover:-translate-y-1"
            >
              {entry.rank <= 3 && (
                <div
                  className={`absolute top-4 -right-9 w-[120px] rotate-45 bg-gradient-to-r ${ribbonGradient(
                    entry.rank
                  )} py-1 text-center text-xs font-extrabold text-white shadow-sm`}
                >
                  #{entry.rank}
                </div>
              )}

              {/* Original Generated Score Report Card */}
              <div className="mx-auto w-full max-w-[242px] overflow-hidden rounded-xl border border-[#e2e8f0] bg-white text-left shadow-sm">
                <div className="bg-[#f59e0b] px-3 py-2 text-[11px] font-extrabold text-white">
                  CorePrep X | PTE Core Report
                </div>
                <div className="p-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-semibold text-[#64748b]">
                        Candidate
                      </div>
                      <div className="text-xs font-bold text-[#181b3a]">
                        {entry.studentName}
                      </div>
                    </div>
                    <div className="flex h-12 w-12 flex-col items-center justify-center rounded-full bg-[#7e22ce] text-white">
                      <span className="text-[8px] uppercase opacity-85">
                        Score
                      </span>
                      <span className="text-base font-black leading-none">
                        {entry.overallScore}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 text-[10px] font-bold text-[#475569]">
                    Communicative Skills
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
                    {[
                      { k: "L", v: entry.listeningScore, c: "#0f172a" },
                      { k: "R", v: entry.readingScore, c: "#84cc16" },
                      { k: "S", v: entry.speakingScore, c: "#64748b" },
                      { k: "W", v: entry.writingScore, c: "#a21caf" },
                    ].map((s) => (
                      <div key={s.k} className="flex flex-col items-center">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-extrabold text-[#181b3a]"
                          style={{ borderColor: s.c }}
                        >
                          {s.v}
                        </div>
                        <span className="mt-1 text-[9px] font-semibold text-[#64748b]">
                          {s.k}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-[#f1f5f9] pt-2.5">
                    {[
                      { label: "Listening", val: entry.listeningScore, color: "#1e293b" },
                      { label: "Reading", val: entry.readingScore, color: "#a3e635" },
                      { label: "Speaking", val: entry.speakingScore, color: "#64748b" },
                      { label: "Writing", val: entry.writingScore, color: "#a21caf" },
                    ].map((bar) => (
                      <div key={bar.label} className="flex items-center gap-2 text-[9px]">
                        <span className="w-11 text-[#64748b]">{bar.label}</span>
                        <div className="h-2 flex-1 rounded-sm bg-[#f1f5f9]">
                          <div
                            className="h-full rounded-sm"
                            style={{
                              width: `${Math.round((bar.val / 90) * 100)}%`,
                              backgroundColor: bar.color,
                            }}
                          />
                        </div>
                        <span className="w-4 text-right font-bold text-[#1e293b]">
                          {bar.val}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="h-1.5 w-full bg-[#f59e0b]" />
              </div>

              <h3 className="mt-5 text-[20px] font-bold text-[#1e293b]">
                {entry.studentName}
              </h3>

              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-4 py-1.5 text-sm font-semibold">
                <Medal className="h-4 w-4 text-[#f59e0b]" />
                <span className="font-extrabold text-[#181b3a]">
                  {entry.overallScore}
                </span>
                <span className="text-[#94a3b8]">/ 90</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
