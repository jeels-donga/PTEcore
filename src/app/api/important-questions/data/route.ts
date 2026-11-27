import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const mod = url.searchParams.get("module") ?? "";
  const submodule = url.searchParams.get("submodule") ?? "";

  const questions = await prisma.question.findMany({
    where: {
      isImportantBank: true,
      ...(mod ? { section: mod.toUpperCase() as "SPEAKING" | "WRITING" | "READING" | "LISTENING" } : {}),
      ...(submodule ? { submoduleSlug: submodule } : {}),
    },
    orderBy: { orderIndex: "asc" },
  });

  return NextResponse.json({ success: true, questions });
}
