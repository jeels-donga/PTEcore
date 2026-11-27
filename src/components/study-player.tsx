"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, BookOpen, CheckCircle2, Sparkles } from "lucide-react";
import {
  QuestionRenderer,
  type QuestionDTO,
  type QuestionAnswerState,
} from "@/components/question-renderer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EvalOutput {
  score: {
    score: number;
    maxScore: number;
    feedback: string;
    details?: Record<string, unknown>;
  };
  sampleAnswer?: string | null;
  correctAnswer?: unknown;
  audioScript?: string | null;
}

export function StudyPlayer({
  moduleName,
  submoduleTitle,
  questions,
}: {
  moduleName: string;
  submoduleTitle: string;
  questions: QuestionDTO[];
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answer, setAnswer] = useState<QuestionAnswerState>({
    responseText: "",
    selectedOptions: [],
    recordingDurationMs: 0,
  });
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<EvalOutput | null>(null);
  const [grammarText, setGrammarText] = useState<string | null>(null);
  const [dictWord, setDictWord] = useState<{
    word: string;
    phonetic: string;
    partOfSpeech: string;
    meaning: string;
  } | null>(null);

  const currentQ = questions[currentIdx];

  const handleSelectQuestion = (idx: number) => {
    setCurrentIdx(idx);
    setAnswer({ responseText: "", selectedOptions: [], recordingDurationMs: 0 });
    setEvalResult(null);
    setGrammarText(null);
  };

  const handleRedo = () => {
    setAnswer({ responseText: "", selectedOptions: [], recordingDurationMs: 0 });
    setEvalResult(null);
    setGrammarText(null);
  };

  const handleSubmitAndCheck = async () => {
    if (!currentQ) return;
    setEvaluating(true);
    try {
      const res = await fetch("/api/important-questions/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: currentQ.id,
          responseText: answer.responseText,
          selectedOptions: answer.selectedOptions,
          recordingDurationMs: answer.recordingDurationMs,
          requiredTimeMs: (currentQ.answerTimeSec ?? 40) * 1000,
        }),
      });
      const data = await res.json();
      if (res.ok) setEvalResult(data);
    } finally {
      setEvaluating(false);
    }
  };

  const handleCheckGrammar = async () => {
    if (!answer.responseText.trim()) return;
    const res = await fetch("/api/grammar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: answer.responseText }),
    });
    const data = await res.json();
    if (res.ok) {
      setGrammarText(
        data.matches?.length
          ? data.matches.map((m: { message: string }) => `• ${m.message}`).join("\n")
          : data.summary
      );
    }
  };

  const handleLookupWord = async (word: string) => {
    const clean = word.replace(/[^a-zA-Z'-]/g, "");
    if (!clean) return;
    const res = await fetch(
      `/api/vocabulary?lookup=${encodeURIComponent(clean)}`
    );
    const data = await res.json();
    if (res.ok && data.entry) {
      setDictWord(data.entry);
    }
  };

  if (!currentQ) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] p-6">
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <p className="text-base font-semibold text-[#181b3a]">
            No questions available in this category yet.
          </p>
          <Link
            href="/important-questions"
            className="mt-4 inline-block rounded-xl bg-[#6366f1] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Back to Important Practice
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-28 pt-8 px-4 sm:px-8">
      <div className="mx-auto max-w-[1093px] overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm">
        {/* Indigo Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#6366f1] px-6 py-3.5 text-white">
          <div className="text-sm font-extrabold tracking-wide uppercase">
            {moduleName.toUpperCase()} : {submoduleTitle.toUpperCase()}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-bold uppercase tracking-wider">
              SELECT QUESTION: {currentIdx + 1}
            </span>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1">
              <Star className="h-3.5 w-3.5 fill-[#fbbf24] text-[#fbbf24]" />
              <span className="text-xs font-bold">ITEM CODE:</span>
              <select
                value={currentIdx}
                onChange={(e) => handleSelectQuestion(Number(e.target.value))}
                className="bg-transparent text-xs font-bold text-white outline-none [&>option]:text-[#181b3a]"
              >
                {questions.map((q, idx) => (
                  <option key={q.id} value={idx}>
                    {q.itemCode || `#item-${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Question Sub-Title */}
        <div className="border-b border-[#f1f5f9] px-6 py-5 sm:px-8">
          <h1 className="text-xl font-extrabold text-[#181b3a]">
            {currentQ.title} (Item Code: {currentQ.itemCode || `#q-${currentIdx + 1}`})
          </h1>
        </div>

        {/* Question Body */}
        <div className="p-6 sm:p-8">
          <QuestionRenderer
            key={currentQ.id}
            question={currentQ}
            value={answer}
            onChange={setAnswer}
            onWordClick={handleLookupWord}
            allowReplayAudio={true}
          />

          {/* Evaluation Result Drawer */}
          {evalResult && (
            <div className="mt-6 rounded-2xl border border-[#c7d2fe] bg-[#f5f7ff] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-6 w-6 text-[#6366f1]" />
                  <div>
                    <div className="text-lg font-extrabold text-[#181b3a]">
                      Score: {evalResult.score.score} / {evalResult.score.maxScore}
                    </div>
                    <p className="text-sm text-[#475569]">
                      {evalResult.score.feedback}
                    </p>
                  </div>
                </div>

                {answer.responseText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={handleCheckGrammar}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#4f46e5] shadow-xs hover:bg-slate-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Check Grammar &amp; Spelling
                  </button>
                )}
              </div>

              {grammarText && (
                <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-white p-4 text-xs text-[#334155] border border-[#e2e8f0]">
                  {grammarText}
                </pre>
              )}

              {(evalResult.sampleAnswer ||
                evalResult.correctAnswer ||
                evalResult.audioScript) && (
                <div className="mt-4 rounded-xl bg-white p-4 text-sm text-[#1e293b] border border-[#e2e8f0]">
                  <div className="mb-1 text-xs font-bold uppercase text-[#6366f1]">
                    Sample / Reference Answer
                  </div>
                  <p className="whitespace-pre-line">
                    {evalResult.sampleAnswer ||
                      (Array.isArray(evalResult.correctAnswer)
                        ? evalResult.correctAnswer.join(", ")
                        : String(evalResult.correctAnswer ?? "")) ||
                      evalResult.audioScript}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] sm:px-8">
        <div className="mx-auto flex max-w-[1093px] flex-wrap items-center justify-between gap-3">
          <Link
            href={`/important-questions/${encodeURIComponent(moduleName)}`}
            className="rounded-lg bg-[#6366f1] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4f46e5]"
          >
            Exit Practice
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRedo}
              className="cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-bold text-[#334155] hover:bg-slate-50"
            >
              RE-DO
            </button>
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => handleSelectQuestion(currentIdx - 1)}
              className="cursor-pointer rounded-lg bg-[#cbd5e1] px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-70 enabled:bg-[#64748b] enabled:hover:bg-[#475569]"
            >
              PREVIOUS
            </button>
            <button
              type="button"
              disabled={evaluating}
              onClick={handleSubmitAndCheck}
              className="cursor-pointer rounded-lg bg-[#10b981] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#059669] disabled:opacity-60"
            >
              {evaluating ? "CHECKING..." : "SUBMIT & CHECK"}
            </button>
            <button
              type="button"
              disabled={currentIdx >= questions.length - 1}
              onClick={() => handleSelectQuestion(currentIdx + 1)}
              className="cursor-pointer rounded-lg bg-[#0ea5e9] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0284c7] disabled:opacity-50"
            >
              NEXT
            </button>
          </div>
        </div>
      </div>

      {/* Dictionary Modal */}
      <Dialog open={Boolean(dictWord)} onOpenChange={() => setDictWord(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-extrabold text-[#181b3a]">
              <BookOpen className="h-5 w-5 text-[#6366f1]" />
              <span>{dictWord?.word}</span>
              {dictWord?.phonetic && (
                <span className="text-sm font-normal text-[#64748b]">
                  {dictWord.phonetic}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          {dictWord && (
            <div className="space-y-3 text-sm text-[#334155]">
              <span className="inline-block rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-semibold text-[#4f46e5]">
                {dictWord.partOfSpeech}
              </span>
              <p>{dictWord.meaning}</p>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/vocabulary", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(dictWord),
                  });
                  setDictWord(null);
                }}
                className="mt-2 w-full cursor-pointer rounded-xl bg-[#6366f1] py-2.5 text-xs font-bold text-white hover:bg-[#4f46e5]"
              >
                Add to Vocab List
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
