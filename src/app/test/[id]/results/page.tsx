import React from "react";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  TestResultsClient,
  type QuestionResultItem,
} from "@/components/test-results-client";

export const dynamic = "force-dynamic";

export default async function TestResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ attempt?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const sp = await searchParams;

  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { orderIndex: "asc" } },
    },
  });
  if (!test) notFound();

  const attempt = sp.attempt
    ? await prisma.testAttempt.findFirst({
        where: { id: sp.attempt, userId: user.id, testId: test.id },
        include: { answers: true },
      })
    : await prisma.testAttempt.findFirst({
        where: { userId: user.id, testId: test.id },
        orderBy: [{ completedAt: "desc" }, { startedAt: "desc" }],
        include: { answers: true },
      });

  const answerMap = new Map<
    string,
    {
      responseText: string | null;
      audioRecording: string | null;
      score: number;
      isCorrect: boolean;
      feedback: string | null;
      subskills: Record<string, unknown> | null;
    }
  >();

  if (attempt) {
    for (const ans of attempt.answers) {
      answerMap.set(ans.questionId, {
        responseText: ans.responseText,
        audioRecording: ans.audioRecording,
        score: ans.score,
        isCorrect: ans.isCorrect,
        feedback: ans.feedback,
        subskills: (ans.subskills as Record<string, unknown>) ?? null,
      });
    }
  }

  const items: QuestionResultItem[] = test.questions.map((q) => ({
    questionId: q.id,
    orderIndex: q.orderIndex,
    section: q.section,
    category: q.category,
    title: q.title,
    sampleAnswer: q.sampleAnswer,
    answer: answerMap.get(q.id) ?? null,
  }));

  const attemptedCount = attempt?.answers.length ?? 0;
  const correctCount =
    attempt?.answers.filter((a) => a.isCorrect).length ?? 0;
  const overallPct =
    attempt?.accuracyPct ??
    (attemptedCount > 0
      ? Math.round(
          attempt!.answers.reduce((s, a) => s + (a.score / 90) * 100, 0) /
            attemptedCount
        )
      : 0);

  return (
    <TestResultsClient
      testTitle={test.title}
      testType={test.type}
      overallPct={overallPct}
      correctCount={correctCount}
      totalQuestions={test.questions.length}
      attemptedCount={attemptedCount}
      items={items}
    />
  );
}
