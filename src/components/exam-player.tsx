"use client";

import React, { useEffect, useState, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  Save,
  Lightbulb,
  BookOpen,
  Mic,
  PenLine,
  Headphones,
  ArrowRight,
  Check,
  Play,
  RotateCcw,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import {
  QuestionRenderer,
  type QuestionDTO,
  type QuestionAnswerState,
} from "@/components/question-renderer";
import { SECTION_ORDER } from "@/lib/pte-catalog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ExamPlayerProps {
  testId: string;
  testTitle: string;
  testType: "PRACTICE" | "MOCK";
  section: string;
  questions: QuestionDTO[];
}

function SectionBadgeIcon({ section }: { section: string }) {
  const s = section.toLowerCase();
  if (s === "speaking") return <Mic className="h-6 w-6 text-[#ef4444]" />;
  if (s === "writing") return <PenLine className="h-6 w-6 text-[#3b82f6]" />;
  if (s === "listening") return <Headphones className="h-6 w-6 text-[#10b981]" />;
  return <BookOpen className="h-6 w-6 text-[#f59e0b]" />;
}

const emptySubscribe = () => () => {};

export function ExamPlayer({
  testId,
  testTitle,
  testType,
  section,
  questions,
}: ExamPlayerProps) {
  const router = useRouter();
  const storageKey = `test_progress_${testId}_${section.toLowerCase()}`;

  const [phase, setPhase] = useState<"intro" | "active">("intro");
  const hasSavedDraft = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return Boolean(localStorage.getItem(storageKey));
      } catch {
        return false;
      }
    },
    () => false
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [attemptId, setAttemptId] = useState<string>("");
  const [answersMap, setAnswersMap] = useState<Record<string, QuestionAnswerState>>({});
  const [submitting, setSubmitting] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [dictWord, setDictWord] = useState<{
    word: string;
    phonetic: string;
    partOfSpeech: string;
    meaning: string;
  } | null>(null);

  // Active elapsed timer
  useEffect(() => {
    if (phase !== "active") return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const currentQ = questions[currentIdx];
  const currentAnswer: QuestionAnswerState = currentQ
    ? answersMap[currentQ.id] ?? {
        responseText: "",
        selectedOptions: [],
        recordingDurationMs: 0,
      }
    : { responseText: "", selectedOptions: [], recordingDurationMs: 0 };

  const breakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      counts.set(q.category, (counts.get(q.category) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [questions]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const persistDraft = (nextIdx: number, nextMap: Record<string, QuestionAnswerState>, aid: string) => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          currentIdx: nextIdx,
          answersMap: nextMap,
          attemptId: aid,
          elapsedSec,
        })
      );
    } catch {}
  };

  const startFresh = () => {
    try {
      localStorage.removeItem(storageKey);
    } catch {}
    setCurrentIdx(0);
    setElapsedSec(0);
    setAnswersMap({});
    setAttemptId("");
    setPhase("active");
  };

  const resumeDraft = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setCurrentIdx(parsed.currentIdx ?? 0);
        setAnswersMap(parsed.answersMap ?? {});
        setAttemptId(parsed.attemptId ?? "");
        setElapsedSec(parsed.elapsedSec ?? 0);
      }
    } catch {}
    setPhase("active");
  };

  const handleAnswerChange = (next: QuestionAnswerState) => {
    if (!currentQ) return;
    const updated = { ...answersMap, [currentQ.id]: next };
    setAnswersMap(updated);
    persistDraft(currentIdx, updated, attemptId);
  };

  const saveQuestionToServer = async (q: QuestionDTO, ans: QuestionAnswerState): Promise<string> => {
    const res = await fetch("/api/scoring", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        testId,
        attemptId,
        section: section.toUpperCase(),
        questionId: q.id,
        responseText: ans.responseText,
        selectedOptions: ans.selectedOptions,
        recordingDurationMs: ans.recordingDurationMs,
        requiredTimeMs: (q.answerTimeSec ?? 40) * 1000,
      }),
    });
    const data = await res.json();
    if (res.ok && data.attemptId) {
      setAttemptId(data.attemptId);
      return data.attemptId;
    }
    return attemptId;
  };

  const handleSaveAndNext = async () => {
    if (!currentQ) return;
    setSubmitting(true);
    try {
      const aid = await saveQuestionToServer(currentQ, currentAnswer);

      if (currentIdx < questions.length - 1) {
        const nextIdx = currentIdx + 1;
        setCurrentIdx(nextIdx);
        persistDraft(nextIdx, answersMap, aid);
        return;
      }

      // Section completed
      try {
        localStorage.removeItem(storageKey);
      } catch {}

      if (testType === "MOCK") {
        const idx = SECTION_ORDER.indexOf(
          section.toLowerCase() as (typeof SECTION_ORDER)[number]
        );
        if (idx >= 0 && idx < SECTION_ORDER.length - 1) {
          const nextSec = SECTION_ORDER[idx + 1];
          router.push(`/test/${testId}/${nextSec}?onboarded=true`);
          return;
        }
      }

      // Finalize attempt
      if (aid) {
        await fetch("/api/scoring", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId: aid }),
        });
        router.push(`/test/${testId}/results?attempt=${aid}`);
      } else {
        router.push(`/test/${testId}/results`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAndExit = async () => {
    if (currentQ) {
      await saveQuestionToServer(currentQ, currentAnswer).catch(() => {});
    }
    persistDraft(currentIdx, answersMap, attemptId);
    router.push(testType === "MOCK" ? "/mock-tests" : "/practice-tests");
  };

  const handleLookupWord = async (word: string) => {
    const clean = word.replace(/[^a-zA-Z'-]/g, "");
    if (!clean) return;
    const res = await fetch(
      `/api/vocabulary?lookup=${encodeURIComponent(clean)}`
    );
    const data = await res.json();
    if (res.ok && data.entry) setDictWord(data.entry);
  };

  const capitalizedSection =
    section.charAt(0).toUpperCase() + section.slice(1).toLowerCase();

  // =========================================================================
  // INTRO SCREEN
  // =========================================================================
  if (phase === "intro") {
    return (
      <div className="min-h-screen bg-[#f8fafc] px-6 py-8 sm:px-12">
        <div className="mx-auto max-w-[1060px]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#64748b]">
              <Link
                href={testType === "MOCK" ? "/mock-tests" : "/practice-tests"}
                className="hover:text-[#181b3a]"
              >
                {testType === "MOCK" ? "Mock Tests" : "Practice Tests"}
              </Link>
              <span>›</span>
              <span>{testTitle}</span>
              <span>›</span>
              <span className="text-[#6366f1]">{capitalizedSection} Section</span>
            </div>

            <button
              type="button"
              onClick={() => setTipsOpen(true)}
              className="cursor-pointer rounded-xl border border-[#e2e8f0] bg-white px-4 py-2 text-xs font-semibold text-[#334155] shadow-xs hover:bg-slate-50"
            >
              Section Instructions
            </button>
          </div>

          {/* Hero Section Card */}
          <div className="mt-6 rounded-3xl bg-white p-8 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#fef3c7]">
                <SectionBadgeIcon section={section} />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-[#0f172a]">
                  {capitalizedSection} Section
                </h1>
                <p className="mt-1.5 text-sm text-[#475569]">
                  This section contains{" "}
                  <strong className="text-[#6366f1]">
                    {questions.length} questions
                  </strong>
                  . Read each prompt carefully before answering.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-[#f8fafc] p-4">
                    <div className="text-xs font-semibold text-[#94a3b8]">
                      Questions
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#181b3a]">
                      {questions.length}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#f8fafc] p-4">
                    <div className="text-xs font-semibold text-[#94a3b8]">
                      Estimated Time
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#181b3a]">
                      15–30 min
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#f8fafc] p-4">
                    <div className="text-xs font-semibold text-[#94a3b8]">
                      Skills Assessed
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#181b3a]">
                      {capitalizedSection}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section Breakdown */}
            <div className="mt-8 border-t border-[#f1f5f9] pt-6">
              <h2 className="mb-3 text-xs font-bold tracking-wider text-[#94a3b8] uppercase">
                Section Breakdown
              </h2>
              <div className="flex flex-wrap gap-3">
                {breakdown.map(([catName, count]) => (
                  <div
                    key={catName}
                    className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-xs font-semibold text-[#334155]"
                  >
                    {catName}{" "}
                    <span className="ml-1 font-extrabold text-[#6366f1]">
                      ({count})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {hasSavedDraft && (
              <button
                type="button"
                onClick={resumeDraft}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[#6366f1] bg-white px-8 py-4 text-sm font-bold text-[#6366f1] shadow-sm hover:bg-[#eef2ff]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Resume Test</span>
              </button>
            )}
            <button
              type="button"
              onClick={startFresh}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#6366f1] px-8 py-4 text-sm font-bold text-white shadow-md hover:bg-[#4f46e5]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {hasSavedDraft
                  ? "Start Fresh"
                  : `Begin ${capitalizedSection} Section`}
              </span>
            </button>
          </div>
        </div>

        <Dialog open={tipsOpen} onOpenChange={setTipsOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{capitalizedSection} Section Tips</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-[#475569]">
              Keep track of your elapsed timer in the top navigation bar. Click
              any word in standard reading or writing passages for quick
              vocabulary definitions. Your answers save automatically to the
              database as you progress.
            </p>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE EXAM SCREEN
  // =========================================================================
  const isLastInSection = currentIdx >= questions.length - 1;

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16">
      {/* Top White Nav (60px) */}
      <header className="flex h-[60px] items-center justify-between border-b border-[#e2e8f0] bg-white px-4 sm:px-6">
        <BrandLogo compact />

        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#334155]">
          <Clock className="h-4 w-4 text-[#64748b]" />
          <span>{formatTimer(elapsedSec)}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveAndExit}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-2 text-xs font-bold text-[#334155] hover:bg-slate-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save &amp; Exit</span>
          </button>

          <select
            value={currentIdx}
            onChange={(e) => setCurrentIdx(Number(e.target.value))}
            aria-label="Jump to question"
            className="h-9 rounded-xl border border-[#e2e8f0] bg-white px-3 text-xs font-bold text-[#181b3a] outline-none"
          >
            {questions.map((_, i) => (
              <option key={i} value={i}>
                {i + 1} / {questions.length}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Dark Sub-bar (47px, #0f172a) */}
      <div className="flex min-h-[47px] flex-wrap items-center justify-between gap-2 bg-[#0f172a] px-4 py-2 text-xs font-bold text-white sm:px-6 sm:text-sm">
        <span>{testTitle}</span>
        <div className="flex items-center gap-2">
          <span>{currentQ?.category}</span>
          <span className="text-slate-400">•</span>
          <span className="text-slate-300">
            {capitalizedSection} Question {currentIdx + 1}
          </span>
        </div>
      </div>

      {/* Instruction Row (1000px max-width) */}
      <div className="mx-auto flex max-w-[1000px] items-start justify-between gap-4 px-4 pt-6 sm:px-6">
        <div>
          <div className="text-[11px] font-extrabold tracking-wider text-[#6366f1] uppercase">
            INSTRUCTION
          </div>
          <p className="mt-1 text-sm font-medium text-[#475569]">
            Complete the task below and click Save &amp; Next to record your score.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTipsOpen(true)}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-4 py-1.5 text-xs font-bold text-[#6366f1] shadow-xs hover:bg-[#eef2ff]"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span>Tips</span>
        </button>
      </div>

      {/* Main White Question Card (1200px max-width) */}
      <div className="mx-auto mt-5 max-w-[1200px] px-4 sm:px-6">
        <div className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-10">
          {currentQ ? (
            <QuestionRenderer
              key={currentQ.id}
              question={currentQ}
              value={currentAnswer}
              onChange={handleAnswerChange}
              onWordClick={handleLookupWord}
              allowReplayAudio={testType !== "MOCK"}
            />
          ) : (
            <p className="text-center text-sm text-[#64748b]">
              No questions found in this section.
            </p>
          )}

          <div className="mt-8 flex justify-end border-t border-[#f1f5f9] pt-6">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSaveAndNext}
              className="inline-flex h-[45px] cursor-pointer items-center gap-2 rounded-xl bg-[#6366f1] px-7 text-sm font-bold text-white shadow-sm transition hover:bg-[#4f46e5] disabled:opacity-60"
            >
              {submitting ? (
                <span>Scoring...</span>
              ) : isLastInSection ? (
                <>
                  <span>
                    {testType === "MOCK" && section.toLowerCase() !== "listening"
                      ? "Next Section"
                      : "Submit Section"}
                  </span>
                  <Check className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>Save &amp; Next</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tips Modal */}
      <Dialog open={tipsOpen} onOpenChange={setTipsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{currentQ?.category} Tips</DialogTitle>
          </DialogHeader>
          <p className="text-sm leading-relaxed text-[#475569]">
            Focus on accuracy, pacing, and keywords. In Re-order Paragraphs, find
            the independent topic sentence first. In Writing tasks, respect the
            PTE Core word range (`25–50` words for Summarize Written Text, `80–120`
            words for Write An Email).
          </p>
        </DialogContent>
      </Dialog>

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
