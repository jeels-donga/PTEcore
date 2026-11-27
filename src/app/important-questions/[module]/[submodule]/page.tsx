import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { IMPORTANT_SUBMODULES } from "@/lib/pte-catalog";
import { StudyPlayer } from "@/components/study-player";

export const dynamic = "force-dynamic";

export default async function ImportantStudyPage({
  params,
}: {
  params: Promise<{ module: string; submodule: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { module, submodule } = await params;
  const decodedModule = decodeURIComponent(module);
  const decodedSub = decodeURIComponent(submodule);

  const meta = IMPORTANT_SUBMODULES.find(
    (s) =>
      s.module.toLowerCase() === decodedModule.toLowerCase() &&
      s.slug.toLowerCase() === decodedSub.toLowerCase()
  );

  const questions = await prisma.question.findMany({
    where: {
      isImportantBank: true,
      section: decodedModule.toUpperCase() as
        | "SPEAKING"
        | "WRITING"
        | "READING"
        | "LISTENING",
      submoduleSlug: meta?.slug ?? decodedSub,
    },
    orderBy: { orderIndex: "asc" },
  });

  return (
    <StudyPlayer
      moduleName={meta?.module ?? decodedModule}
      submoduleTitle={meta?.title ?? decodedSub}
      questions={questions}
    />
  );
}
