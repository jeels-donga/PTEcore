import React from "react";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OnboardingClient } from "@/components/onboarding-client";

export const dynamic = "force-dynamic";

export default async function TestOnboardingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ target?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const sp = await searchParams;
  const test = await prisma.test.findUnique({
    where: { id },
    select: { id: true, title: true, type: true },
  });

  if (!test) notFound();

  return (
    <OnboardingClient
      testId={test.id}
      testTitle={test.title}
      testType={test.type}
      targetSection={(sp.target || "speaking").toLowerCase()}
    />
  );
}
