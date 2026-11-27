import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const reviews = await prisma.studentReview.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ success: true, reviews });
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let name = "";
    let rating = 5;
    let feedback = "";
    let avatarUrl: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      name = String(formData.get("name") ?? "").trim();
      rating = Number(formData.get("rating") ?? 5);
      feedback = String(formData.get("feedback") ?? "").trim();
      const file = formData.get("avatar");
      if (file instanceof File && file.size > 0) {
        if (file.size > 2 * 1024 * 1024) {
          return NextResponse.json(
            { error: "Image must be less than 2MB." },
            { status: 400 }
          );
        }
        const bytes = Buffer.from(await file.arrayBuffer());
        avatarUrl = `data:${file.type || "image/png"};base64,${bytes.toString("base64")}`;
      }
    } else {
      const body = await req.json();
      name = String(body.name ?? "").trim();
      rating = Number(body.rating ?? 5);
      feedback = String(body.feedback ?? "").trim();
    }

    if (!name || !feedback || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Please provide your name, rating (1-5), and feedback." },
        { status: 400 }
      );
    }

    const review = await prisma.studentReview.create({
      data: {
        name,
        rating: Math.round(rating),
        feedback,
        avatarUrl: avatarUrl ?? null,
      },
    });

    return NextResponse.json({ success: true, review });
  } catch (err) {
    console.error("Review submit error:", err);
    return NextResponse.json(
      { error: "Failed to submit review." },
      { status: 500 }
    );
  }
}
