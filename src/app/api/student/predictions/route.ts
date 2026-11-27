import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const files = await prisma.predictionFile.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    success: true,
    files: files.map((f) => ({
      id: f.id,
      title: f.title,
      category: f.category,
      file_path: f.filePath,
      file_size: f.fileSize,
      is_new: f.isNew ? 1 : 0,
      created_at: f.createdAt.toISOString(),
    })),
  });
}
