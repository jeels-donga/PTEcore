import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Mic, PenLine, BookOpen, Headphones, Play, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PteHeroBanner } from "@/components/pte-hero-banner";

export const dynamic = "force-dynamic";

export default async function PracticeTestsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [tests, completedAttempts] = await Promise.all([
    prisma.test.findMany({
      where: { type: "PRACTICE", isActive: true },
      include: {
        _count: { select: { questions: true } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.testAttempt.findMany({
      where: { userId: user.id, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
    }),
  ]);

  // Map best/latest score per (testId, sectionScope)
  const scoreMap = new Map<string, number>();
  for (const att of completedAttempts) {
    const key = `${att.testId}:${att.sectionScope.toLowerCase()}`;
    const prev = scoreMap.get(key) ?? 0;
    if (att.overallScore > prev) {
      scoreMap.set(key, att.overallScore);
    }
  }

  const sections = [
    { key: "speaking", label: "Speaking", icon: Mic },
    { key: "writing", label: "Writing", icon: PenLine },
    { key: "reading", label: "Reading", icon: BookOpen },
    { key: "listening", label: "Listening", icon: Headphones },
  ] as const;

  return (
    <div className="lumina-page-wrapper">
      <div className="mx-auto max-w-[1060px]">
        <PteHeroBanner activeTab="practice" />

        <div className="pte-test-grid">
          {tests.map((test) => (
            <article key={test.id} className={`pte-test-card ${test.theme}`}>
              {/* Top Row: Title + Count + 3D Icon */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[20px] font-extrabold text-[#181b3a]">
                    {test.title}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-[#64748b]">
                    {test._count.questions} questions available
                  </p>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={test.iconPath}
                  alt=""
                  className="h-24 w-24 shrink-0 object-contain"
                />
              </div>

              {/* 2x2 Section Boxes */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                {sections.map((sec) => {
                  const Icon = sec.icon;
                  const score = scoreMap.get(`${test.id}:${sec.key}`);
                  return (
                    <Link
                      key={sec.key}
                      href={`/test/${test.id}/onboarding?target=${sec.key}`}
                      className="rounded-xl border border-slate-100 bg-white/90 px-4 py-3 transition hover:border-slate-300 hover:bg-white"
                    >
                      <div
                        className="flex items-center gap-1.5 text-sm font-bold"
                        style={{ color: "var(--theme-accent)" }}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{sec.label}</span>
                      </div>
                      <div
                        className="mt-1 text-sm font-bold"
                        style={{
                          color: score !== undefined ? "var(--theme-accent)" : "#94a3b8",
                        }}
                      >
                        {score !== undefined ? `Score: ${score}` : "Start Practice"}
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Footer Tags + Play CTA */}
              <div className="mt-5 flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <span className="pte-tag">Practice</span>
                  <span className="pte-tag">
                    <Sparkles className="h-3 w-3" />
                    AI Scoring
                  </span>
                </div>

                <Link
                  href={`/test/${test.id}/onboarding?target=speaking`}
                  aria-label={`Start ${test.title}`}
                  className="pte-play-btn"
                >
                  <Play className="h-5 w-5 fill-current ml-0.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
