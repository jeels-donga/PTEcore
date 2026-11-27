import React from "react";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExamPlayer } from "@/components/exam-player";
import type { SkillSection } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

const VALID_SECTIONS = new Set(["speaking", "writing", "reading", "listening"]);

export default async function TestSectionPage({
  params,
}: {
  params: Promise<{ id: string; section: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id, section } = await params;
  const normalized = section.toLowerCase();
  if (!VALID_SECTIONS.has(normalized)) notFound();

  const test = await prisma.test.findUnique({
    where: { id },
    select: { id: true, title: true, type: true },
  });
  if (!test) notFound();

  const questions = await prisma.question.findMany({
    where: {
      testId: test.id,
      section: normalized.toUpperCase() as SkillSection,
    },
    orderBy: { orderIndex: "asc" },
  });

  return (
    <ExamPlayer
      testId={test.id}
      testTitle={test.title}
      testType={test.type}
      section={normalized}
      questions={questions}
    />
  );
}
