"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Target,
  Mic,
  PenLine,
  BookOpen,
  Headphones,
  Sparkles,
  Rocket,
} from "lucide-react";

export interface QuestionResultItem {
  questionId: string;
  orderIndex: number;
  section: string;
  category: string;
  title: string;
  sampleAnswer: string | null;
  answer: {
    responseText: string | null;
    audioRecording: string | null;
    score: number;
    isCorrect: boolean;
    feedback: string | null;
    subskills: Record<string, unknown> | null;
  } | null;
}

interface TestResultsClientProps {
  testTitle: string;
  testType: "PRACTICE" | "MOCK";
  overallPct: number;
  correctCount: number;
  totalQuestions: number;
  attemptedCount: number;
  items: QuestionResultItem[];
}

export function TestResultsClient({
  testTitle,
  testType,
  overallPct,
  correctCount,
  totalQuestions,
  attemptedCount,
  items,
}: TestResultsClientProps) {
  const [selectedQIdBySection, setSelectedQIdBySection] = useState<
    Record<string, string | null>
  >({});
  const [grammarFeedback, setGrammarFeedback] = useState<Record<string, string>>(
    {}
  );

  const sections = ["SPEAKING", "WRITING", "READING", "LISTENING"] as const;

  const sectionLabel: Record<string, string> = {
    SPEAKING: "Speaking Section",
    WRITING: "Writing Section",
    READING: "Reading Section",
    LISTENING: "Listening Section",
  };

  const renderSectionIcon = (sec: string) => {
    if (sec === "SPEAKING") return <Mic className="h-5 w-5 text-[#6366f1]" />;
    if (sec === "WRITING") return <PenLine className="h-5 w-5 text-[#64748b]" />;
    if (sec === "READING") return <BookOpen className="h-5 w-5 text-[#f59e0b]" />;
    return <Headphones className="h-5 w-5 text-[#10b981]" />;
  };

  const handleCheckGrammar = async (qid: string, text: string) => {
    const res = await fetch("/api/grammar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (res.ok) {
      const msg = data.matches?.length
        ? data.matches.map((m: { message: string }) => `• ${m.message}`).join("\n")
        : data.summary;
      setGrammarFeedback((prev) => ({ ...prev, [qid]: msg }));
    }
  };

  // SVG Donut ring geometry
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, overallPct)) / 100) * circumference;

  const incorrectCount = Math.max(0, attemptedCount - correctCount);
  const unattemptedCount = Math.max(0, totalQuestions - attemptedCount);

  return (
    <div className="min-h-screen bg-[#f1f5f9]/70 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-[1000px] space-y-6">
        {/* Hero Card */}
        <section className="rounded-3xl bg-white p-8 text-center shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-14">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] px-4 py-1.5 text-xs font-bold text-[#6366f1]">
            <CheckCircle2 className="h-4 w-4" />
            <span>Test Completed!</span>
          </div>

          <h1 className="mt-4 text-3xl font-black text-[#0f172a] sm:text-4xl">
            {testTitle} Results
          </h1>
          <p className="mt-2 text-sm text-[#64748b]">
            Great start! Keep practicing to achieve your goal.
          </p>

          <div className="mt-10 grid grid-cols-1 items-center gap-6 sm:grid-cols-3">
            {/* Correct Answers Card */}
            <div className="flex flex-col items-center rounded-2xl border border-[#f1f5f9] bg-white p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef2ff] text-[#6366f1]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div className="mt-4 text-3xl font-black text-[#0f172a]">
                {correctCount}{" "}
                <span className="text-base font-semibold text-[#64748b]">
                  / {totalQuestions}
                </span>
              </div>
              <div className="mt-1 text-xs font-medium text-[#64748b]">
                Correct Answers
              </div>
            </div>

            {/* Donut Score Ring */}
            <div className="flex flex-col items-center justify-center">
              <div className="relative flex h-[190px] w-[190px] items-center justify-center">
                <svg className="-rotate-90" width="190" height="190">
                  <circle
                    cx="95"
                    cy="95"
                    r={radius}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="16"
                  />
                  <circle
                    cx="95"
                    cy="95"
                    r={radius}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-black text-[#6366f1]">
                    {overallPct}%
                  </span>
                  <span className="text-xs font-medium text-[#64748b]">
                    Overall Score
                  </span>
                </div>
              </div>
            </div>

            {/* Questions Attempted Card */}
            <div className="flex flex-col items-center rounded-2xl border border-[#f1f5f9] bg-white p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff7ed] text-[#f97316]">
                <Target className="h-5 w-5" />
              </div>
              <div className="mt-4 text-3xl font-black text-[#0f172a]">
                {attemptedCount}
              </div>
              <div className="mt-1 text-xs font-medium text-[#64748b]">
                Questions Attempted
              </div>
            </div>
          </div>

          <div className="mt-8 inline-flex items-center gap-2 text-xs font-semibold text-[#475569]">
            <Rocket className="h-4 w-4 text-[#6366f1]" />
            <span>Keep practicing! You&apos;re on the right track.</span>
          </div>
        </section>

        {/* Section-by-Section Pills + Expandable Question Detail */}
        {sections.map((sec) => {
          const secItems = items.filter((it) => it.section === sec);
          if (secItems.length === 0) return null;

          const activeQId = selectedQIdBySection[sec] ?? null;
          const activeItem =
            secItems.find((i) => i.questionId === activeQId) ?? null;

          return (
            <section
              key={sec}
              className="rounded-3xl bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef2ff]">
                    {renderSectionIcon(sec)}
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0f172a]">
                      {sectionLabel[sec]}
                    </h2>
                    <p className="text-xs text-[#64748b]">
                      Question-by-Question Results
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-full border border-[#e2e8f0] px-4 py-1.5 text-xs font-semibold text-[#334155]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
                    Correct
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                    Incorrect
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#cbd5e1]" />
                    Unattempted
                  </span>
                </div>
              </div>

              {/* Numbered Circular Pills */}
              <div className="mt-6 flex flex-wrap gap-3">
                {secItems.map((it, idx) => {
                  const isSelected = activeQId === it.questionId;
                  const statusClass = !it.answer
                    ? "bg-[#f1f5f9] text-[#64748b]"
                    : it.answer.isCorrect
                      ? "bg-[#dcfce7] text-[#15803d]"
                      : "bg-[#fee2e2] text-[#b91c1c]";

                  return (
                    <button
                      key={it.questionId}
                      type="button"
                      onClick={() =>
                        setSelectedQIdBySection((prev) => ({
                          ...prev,
                          [sec]: isSelected ? null : it.questionId,
                        }))
                      }
                      className={`flex h-[46px] w-[46px] cursor-pointer items-center justify-center rounded-full text-sm font-extrabold transition ${statusClass} ${
                        isSelected ? "ring-2 ring-[#6366f1] ring-offset-2" : ""
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Inline Question Detail Panel */}
              {activeItem && (
                <div className="mt-6 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-extrabold text-[#0f172a]">
                        {activeItem.category}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#64748b]">
                        {activeItem.title}
                      </p>
                    </div>
                    <span className="rounded-xl bg-white px-3.5 py-1.5 text-sm font-extrabold text-[#6366f1] shadow-xs">
                      Score: {activeItem.answer?.score ?? 0} / 90
                    </span>
                  </div>

                  {activeItem.answer ? (
                    <div className="mt-4 space-y-4">
                      <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 text-sm text-[#334155]">
                        {activeItem.answer.feedback || "Evaluated."}
                      </div>

                      {activeItem.answer.audioRecording && (
                        <audio
                          controls
                          src={activeItem.answer.audioRecording}
                          className="w-full"
                        />
                      )}

                      {activeItem.answer.responseText && (
                        <div className="rounded-xl border border-[#e2e8f0] bg-white p-4">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="text-[11px] font-bold tracking-wider text-[#64748b] uppercase">
                              Your Response
                            </span>
                            {sec === "WRITING" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCheckGrammar(
                                    activeItem.questionId,
                                    activeItem.answer!.responseText!
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#eef2ff] px-3 py-1 text-xs font-bold text-[#4f46e5] hover:bg-[#e0e7ff]"
                              >
                                <Sparkles className="h-3 w-3" />
                                Check Grammar &amp; Spelling
                              </button>
                            )}
                          </div>
                          <p className="text-sm text-[#1e293b]">
                            {activeItem.answer.responseText}
                          </p>
                          {grammarFeedback[activeItem.questionId] && (
                            <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-[#f8fafc] p-3 text-xs text-[#334155]">
                              {grammarFeedback[activeItem.questionId]}
                            </pre>
                          )}
                        </div>
                      )}

                      {activeItem.sampleAnswer && (
                        <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 text-sm text-[#334155]">
                          <div className="mb-1 text-[11px] font-bold tracking-wider text-[#10b981] uppercase">
                            Sample Reference Answer
                          </div>
                          <p className="whitespace-pre-line">
                            {activeItem.sampleAnswer}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-[#64748b]">
                      This question was not attempted in this session.
                    </p>
                  )}
                </div>
              )}
            </section>
          );
        })}

        {/* 4-column Performance Summary */}
        <section className="rounded-3xl bg-white p-6 shadow-xs sm:p-8">
          <h2 className="mb-4 text-base font-extrabold text-[#0f172a]">
            Performance Summary
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl bg-[#f8fafc] p-4 text-center">
              <div className="text-2xl font-black text-[#6366f1]">
                {overallPct}%
              </div>
              <div className="mt-1 text-xs font-medium text-[#64748b]">
                Overall Score %
              </div>
            </div>
            <div className="rounded-2xl bg-[#ecfdf5] p-4 text-center">
              <div className="text-2xl font-black text-[#15803d]">
                {correctCount}
              </div>
              <div className="mt-1 text-xs font-medium text-[#166534]">
                Correct
              </div>
            </div>
            <div className="rounded-2xl bg-[#fef2f2] p-4 text-center">
              <div className="text-2xl font-black text-[#b91c1c]">
                {incorrectCount}
              </div>
              <div className="mt-1 text-xs font-medium text-[#991b1b]">
                Incorrect
              </div>
            </div>
            <div className="rounded-2xl bg-[#f8fafc] p-4 text-center">
              <div className="text-2xl font-black text-[#475569]">
                {unattemptedCount}
              </div>
              <div className="mt-1 text-xs font-medium text-[#64748b]">
                Unattempted
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={testType === "MOCK" ? "/mock-tests" : "/practice-tests"}
              className="rounded-xl border border-[#cbd5e1] bg-white px-6 py-3 text-sm font-bold text-[#334155] hover:bg-slate-50"
            >
              Back to Tests
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl bg-[#6366f1] px-6 py-3 text-sm font-bold text-white hover:bg-[#4f46e5]"
            >
              View Dashboard
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
