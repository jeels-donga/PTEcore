import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { IMPORTANT_SUBMODULES } from "@/lib/pte-catalog";
import { ImportantHubClient } from "@/components/important-hub-client";

export const dynamic = "force-dynamic";

export default async function ImportantQuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const resolvedParams = await searchParams;
  const counts = await prisma.question.groupBy({
    by: ["submoduleSlug"],
    where: { isImportantBank: true },
    _count: { _all: true },
  });

  const countMap = new Map<string, number>();
  for (const c of counts) {
    if (c.submoduleSlug) countMap.set(c.submoduleSlug, c._count._all);
  }

  const items = IMPORTANT_SUBMODULES.map((sub) => ({
    ...sub,
    total: countMap.get(sub.slug) ?? 0,
  }));

  return (
    <ImportantHubClient
      items={items}
      initialTab={resolvedParams.tab || "speaking"}
    />
  );
}
