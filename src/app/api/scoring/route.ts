import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  calculatePteOverall,
  calculatePteSectionScore,
  evaluateQuestionResponse,
} from "@/lib/scoring";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const contentType = req.headers.get("content-type") ?? "";
    let testId = "";
    let attemptId = "";
    let section = "";
    let questionId = "";
    let responseText = "";
    let selectedOptions: unknown = undefined;
    let recordingDurationMs = 0;
    let requiredTimeMs = 0;
    let audioRecordingData: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      testId = String(form.get("testId") ?? "");
      attemptId = String(form.get("attemptId") ?? "");
      section = String(form.get("section") ?? "").toUpperCase();
      questionId = String(form.get("questionId") ?? "");
      responseText = String(form.get("responseText") ?? form.get("transcript") ?? "");
      const rawSel = form.get("selectedOptions");
      if (typeof rawSel === "string" && rawSel.length > 0) {
        selectedOptions = JSON.parse(rawSel);
      }
      recordingDurationMs = Number(form.get("recordingDurationMs") ?? 0);
      requiredTimeMs = Number(form.get("requiredTimeMs") ?? 0);
      const audio = form.get("audio");
      if (audio instanceof File && audio.size > 0 && audio.size < 3 * 1024 * 1024) {
        const bytes = Buffer.from(await audio.arrayBuffer());
        audioRecordingData = `data:${audio.type || "audio/webm"};base64,${bytes.toString("base64")}`;
      }
    } else {
      const body = await req.json();
      testId = String(body.testId ?? "");
      attemptId = String(body.attemptId ?? "");
      section = String(body.section ?? "").toUpperCase();
      questionId = String(body.questionId ?? "");
      responseText = String(body.responseText ?? body.transcript ?? "");
      selectedOptions = body.selectedOptions;
      recordingDurationMs = Number(body.recordingDurationMs ?? 0);
      requiredTimeMs = Number(body.requiredTimeMs ?? 0);
      if (typeof body.audioRecording === "string") {
        audioRecordingData = body.audioRecording;
      }
    }

    if (!testId || !questionId) {
      return NextResponse.json(
        { error: "testId and questionId are required." },
        { status: 400 }
      );
    }

    const [test, question] = await Promise.all([
      prisma.test.findUnique({ where: { id: testId } }),
      prisma.question.findUnique({ where: { id: questionId } }),
    ]);

    if (!test || !question) {
      return NextResponse.json(
        { error: "Test or question not found." },
        { status: 404 }
      );
    }

    const scope =
      test.type === "MOCK" ? "FULL" : section || question.section;

    let attempt = attemptId
      ? await prisma.testAttempt.findFirst({
          where: { id: attemptId, userId: user.id },
        })
      : null;

    if (!attempt) {
      attempt = await prisma.testAttempt.findFirst({
        where: {
          userId: user.id,
          testId: test.id,
          status: "IN_PROGRESS",
          sectionScope: scope,
        },
        orderBy: { startedAt: "desc" },
      });
    }

    if (!attempt) {
      attempt = await prisma.testAttempt.create({
        data: {
          userId: user.id,
          testId: test.id,
          sectionScope: scope,
          status: "IN_PROGRESS",
        },
      });
    }

    const evaluation = evaluateQuestionResponse({
      category: question.category,
      section: question.section,
      passage: question.passage,
      audioScript: question.audioScript,
      sampleAnswer: question.sampleAnswer,
      options: question.options,
      correctAnswer: question.correctAnswer,
      responseText,
      selectedOptions,
      recordingDurationMs,
      requiredTimeMs,
    });

    await prisma.questionAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId: question.id,
        },
      },
      update: {
        responseText: responseText || null,
        selectedOptions: (selectedOptions as object) ?? undefined,
        ...(audioRecordingData ? { audioRecording: audioRecordingData } : {}),
        score: evaluation.score,
        isCorrect: evaluation.isCorrect,
        feedback: evaluation.feedback,
        subskills: evaluation.subskills as object,
      },
      create: {
        attemptId: attempt.id,
        questionId: question.id,
        responseText: responseText || null,
        selectedOptions: (selectedOptions as object) ?? undefined,
        audioRecording: audioRecordingData,
        score: evaluation.score,
        isCorrect: evaluation.isCorrect,
        feedback: evaluation.feedback,
        subskills: evaluation.subskills as object,
      },
    });

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      score: evaluation,
    });
  } catch (err) {
    console.error("Scoring POST error:", err);
    return NextResponse.json(
      { error: "Failed to score question." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const attemptId = String(body.attemptId ?? "");
    if (!attemptId) {
      return NextResponse.json(
        { error: "attemptId is required." },
        { status: 400 }
      );
    }

    const attempt = await prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: user.id },
      include: {
        answers: {
          include: { question: { select: { section: true } } },
        },
      },
    });

    if (!attempt) {
      return NextResponse.json(
        { error: "Attempt not found." },
        { status: 404 }
      );
    }

    const grouped: Record<string, number[]> = {
      SPEAKING: [],
      WRITING: [],
      READING: [],
      LISTENING: [],
    };
    for (const ans of attempt.answers) {
      grouped[ans.question.section]?.push(ans.score);
    }

    const speakingScore = calculatePteSectionScore(grouped.SPEAKING);
    const writingScore = calculatePteSectionScore(grouped.WRITING);
    const readingScore = calculatePteSectionScore(grouped.READING);
    const listeningScore = calculatePteSectionScore(grouped.LISTENING);
    const overallScore = calculatePteOverall({
      speaking: speakingScore,
      writing: writingScore,
      reading: readingScore,
      listening: listeningScore,
    });

    const attemptedCount = attempt.answers.length;
    const correctCount = attempt.answers.filter((a) => a.isCorrect).length;
    const accuracyPct =
      attemptedCount > 0
        ? Math.round(
            attempt.answers.reduce((sum, a) => sum + (a.score / 90) * 100, 0) /
              attemptedCount
          )
        : 0;

    const updated = await prisma.testAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "COMPLETED",
        speakingScore,
        writingScore,
        readingScore,
        listeningScore,
        overallScore,
        accuracyPct,
        correctCount,
        attemptedCount,
        completedAt: new Date(),
      },
    });

    // Update streak count on completion
    await prisma.user.update({
      where: { id: user.id },
      data: { streakDays: { increment: 1 } },
    });

    return NextResponse.json({
      success: true,
      attempt: updated,
    });
  } catch (err) {
    console.error("Scoring PUT error:", err);
    return NextResponse.json(
      { error: "Failed to finalize test attempt." },
      { status: 500 }
    );
  }
}
