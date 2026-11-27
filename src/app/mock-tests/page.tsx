import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, Play, RotateCcw, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PteHeroBanner } from "@/components/pte-hero-banner";

export const dynamic = "force-dynamic";

export default async function MockTestsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [mocks, attempts] = await Promise.all([
    prisma.test.findMany({
      where: { type: "MOCK", isActive: true },
      include: {
        _count: { select: { questions: true } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.testAttempt.findMany({
      where: {
        userId: user.id,
        status: "COMPLETED",
        test: { type: "MOCK" },
      },
    }),
  ]);

  const bestByTest = new Map<string, number>();
  for (const att of attempts) {
    const cur = bestByTest.get(att.testId) ?? 0;
    if (att.overallScore > cur) {
      bestByTest.set(att.testId, att.overallScore);
    }
  }

  return (
    <div className="lumina-page-wrapper">
      <div className="mx-auto max-w-[1060px]">
        <PteHeroBanner activeTab="mock" />

        <div className="pte-test-grid">
          {mocks.map((mock) => {
            const best = bestByTest.get(mock.id);
            return (
              <article key={mock.id} className={`pte-test-card ${mock.theme}`}>
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-[20px] font-extrabold text-[#181b3a]">
                        {mock.title}
                      </h2>
                      <div className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#64748b]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{mock.durationMin} mins</span>
                      </div>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mock.iconPath}
                      alt=""
                      className="h-24 w-24 shrink-0 object-contain"
                    />
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {mock.description}
                  </p>

                  {best !== undefined && (
                    <div className="mt-4 rounded-xl border border-slate-100 bg-white/95 p-4 text-center">
                      <div className="text-[11px] font-bold tracking-wider text-[#94a3b8] uppercase">
                        Best Score
                      </div>
                      <div
                        className="mt-1 text-3xl font-black"
                        style={{ color: "var(--theme-accent)" }}
                      >
                        {best}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pte-tag">Full Exam</span>
                    <span className="pte-tag">{mock._count.questions} Qs</span>
                    <span className="pte-tag">
                      <Sparkles className="h-3 w-3" />
                      AI Scoring
                    </span>
                  </div>

                  <Link
                    href={`/test/${mock.id}/onboarding`}
                    aria-label={best !== undefined ? `Retake ${mock.title}` : `Start ${mock.title}`}
                    className="pte-play-btn"
                  >
                    {best !== undefined ? (
                      <RotateCcw className="h-4 w-4" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    )}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
