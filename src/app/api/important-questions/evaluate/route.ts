import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateQuestionResponse } from "@/lib/scoring";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const questionId = String(body.questionId ?? "");
    const question = await prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      return NextResponse.json(
        { error: "Question not found." },
        { status: 404 }
      );
    }

    const evaluation = evaluateQuestionResponse({
      category: question.category,
      section: question.section,
      passage: question.passage,
      audioScript: question.audioScript,
      sampleAnswer: question.sampleAnswer,
      options: question.options,
      correctAnswer: question.correctAnswer,
      responseText: String(body.responseText ?? body.transcript ?? ""),
      selectedOptions: body.selectedOptions,
      recordingDurationMs: Number(body.recordingDurationMs ?? 0),
      requiredTimeMs: Number(body.requiredTimeMs ?? 0),
    });

    return NextResponse.json({
      success: true,
      score: {
        score: evaluation.score,
        maxScore: 90,
        feedback: evaluation.feedback,
        details: evaluation.subskills,
      },
      sampleAnswer: question.sampleAnswer,
      correctAnswer: question.correctAnswer,
      audioScript: question.audioScript,
    });
  } catch (err) {
    console.error("Evaluate important question error:", err);
    return NextResponse.json(
      { error: "Evaluation failed." },
      { status: 500 }
    );
  }
}
