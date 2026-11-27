"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Mic,
  Square,
  Play,
  RotateCcw,
  Volume2,
  Scissors,
  Copy,
  ClipboardPaste,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Check,
} from "lucide-react";
import { getQuestionInstruction } from "@/lib/pte-catalog";

export interface QuestionDTO {
  id: string;
  section: string;
  category: string;
  itemCode: string | null;
  title: string;
  prompt: string | null;
  passage: string | null;
  audioScript: string | null;
  imageUrl: string | null;
  options: unknown;
  correctAnswer: unknown;
  sampleAnswer: string | null;
  prepTimeSec: number | null;
  answerTimeSec: number | null;
  orderIndex: number;
}

export interface QuestionAnswerState {
  responseText: string;
  selectedOptions: unknown;
  recordingDurationMs: number;
}

interface QuestionRendererProps {
  question: QuestionDTO;
  value: QuestionAnswerState;
  onChange: (next: QuestionAnswerState) => void;
  onWordClick?: (word: string) => void;
  allowReplayAudio?: boolean;
  onAudioFinished?: () => void;
  onRecordingStateChange?: (recordingOrDone: boolean) => void;
}

export function playToneBeep(freq = 880, durationMs = 240) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + durationMs / 1000
    );
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // AudioContext blocked or unavailable
  }
}

export function QuestionRenderer({
  question,
  value,
  onChange,
  onWordClick,
  allowReplayAudio = true,
  onAudioFinished,
  onRecordingStateChange,
}: QuestionRendererProps) {
  const cat = question.category.toLowerCase();
  const section = question.section.toUpperCase();
  const instruction = getQuestionInstruction(section, question.category);

  // Speaking Prep + Recording State
  const prepDefault = question.prepTimeSec ?? 25;
  const answerDefault = question.answerTimeSec ?? 40;
  const [prepLeft, setPrepLeft] = useState(prepDefault);
  const [recordLeft, setRecordLeft] = useState(answerDefault);
  const [micPhase, setMicPhase] = useState<
    "prep" | "recording" | "completed"
  >("prep");
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  const recordStartRef = useRef<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // Listening / Prompt Audio Player State
  const [audioPhase, setAudioPhase] = useState<
    "idle" | "countdown" | "playing" | "completed"
  >("idle");
  const [audioCountdown, setAudioCountdown] = useState(3);
  const [audioProgress, setAudioProgress] = useState(0);
  const audioIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Writing / Dictation textarea ref
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Re-order selection state
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);

  // Reading FIB selected bank word click-to-fill support
  const [activeBlankIdx, setActiveBlankIdx] = useState<number>(0);

  // Cleanup media/speech on unmount (parent passes key={question.id})
  useEffect(() => {
    onRecordingStateChange?.(section !== "SPEAKING");
    const audioInterval = audioIntervalRef;
    const mediaRec = mediaRecorderRef;
    const rec = recognitionRef;

    return () => {
      if (audioInterval.current) clearInterval(audioInterval.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      mediaRec.current?.stop();
      rec.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopRecording = useCallback(() => {
    const elapsed = Math.max(2000, Date.now() - recordStartRef.current);
    setMicPhase("completed");
    onRecordingStateChange?.(true);
    try {
      mediaRecorderRef.current?.stop();
    } catch {}
    try {
      recognitionRef.current?.stop();
    } catch {}
    onChange({
      ...value,
      recordingDurationMs: elapsed,
    });
  }, [onChange, onRecordingStateChange, value]);

  const startRecording = useCallback(async () => {
    playToneBeep(880, 180);
    setMicPhase("recording");
    onRecordingStateChange?.(true);
    recordStartRef.current = Date.now();
    chunksRef.current = [];

    // Try real MediaRecorder if permission granted / device exists
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        mediaRecorderRef.current = mr;
        mr.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        mr.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          setRecordedBlobUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((tr) => tr.stop());
        };
        mr.start();
      }
    } catch {
      // Fallback cleanly when microphone hardware/permission is absent
    }

    // Try Web SpeechRecognition for live transcript
    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (e: {
            results: ArrayLike<ArrayLike<{ transcript: string }>>;
          }) => void;
          start: () => void;
          stop: () => void;
        };
        webkitSpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (e: {
            results: ArrayLike<ArrayLike<{ transcript: string }>>;
          }) => void;
          start: () => void;
          stop: () => void;
        };
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";
        rec.onresult = (e) => {
          let txt = "";
          for (let i = 0; i < e.results.length; i++) {
            txt += e.results[i][0].transcript + " ";
          }
          onChange({
            ...value,
            responseText: txt.trim(),
            recordingDurationMs: Date.now() - recordStartRef.current,
          });
        };
        rec.start();
        recognitionRef.current = rec;
      }
    } catch {
      // SpeechRecognition unsupported
    }
  }, [onChange, onRecordingStateChange, value]);

  // Speaking Prep Countdown
  useEffect(() => {
    if (section !== "SPEAKING" || micPhase !== "prep") return;
    const t = setTimeout(() => {
      if (prepLeft <= 1) {
        setPrepLeft(0);
        void startRecording();
      } else {
        setPrepLeft((p) => p - 1);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [section, micPhase, prepLeft, startRecording]);

  // Speaking Recording Countdown
  useEffect(() => {
    if (section !== "SPEAKING" || micPhase !== "recording") return;
    const t = setTimeout(() => {
      if (recordLeft <= 1) {
        setRecordLeft(0);
        stopRecording();
      } else {
        setRecordLeft((r) => r - 1);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [section, micPhase, recordLeft, stopRecording]);

  // Audio playback helper for Listening & Speaking Audio prompts
  const triggerAudioPlayback = () => {
    if (audioPhase === "playing") return;
    if (!allowReplayAudio && audioPhase === "completed") return;

    setAudioPhase("countdown");
    setAudioCountdown(3);
    setAudioProgress(0);

    let c = 3;
    const countdownTimer = setInterval(() => {
      c -= 1;
      setAudioCountdown(c);
      if (c <= 0) {
        clearInterval(countdownTimer);
        beginSpeechOrSimulatedPlayback();
      }
    }, 650);
  };

  const beginSpeechOrSimulatedPlayback = () => {
    const script =
      question.audioScript ||
      question.prompt ||
      "Sample audio recording playing.";
    setAudioPhase("playing");
    setAudioProgress(5);

    const estimatedMs = Math.max(3500, Math.min(18000, script.length * 65));
    const startTs = Date.now();

    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
    audioIntervalRef.current = setInterval(() => {
      const pct = Math.min(98, Math.round(((Date.now() - startTs) / estimatedMs) * 100));
      setAudioProgress(pct);
    }, 150);

    const finish = () => {
      if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
      setAudioProgress(100);
      setAudioPhase("completed");
      onAudioFinished?.();
    };

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          script.replace("[BEEP]", "...")
        );
        utter.rate = 0.96;
        utter.onend = () => {
          if (script.includes("[BEEP]")) playToneBeep(660, 260);
          finish();
        };
        utter.onerror = () => finish();
        window.speechSynthesis.speak(utter);
        // Safety timeout in headless browsers where onend may not fire
        setTimeout(() => {
          setAudioPhase((cur) => {
            if (cur === "playing") {
              finish();
            }
            return cur;
          });
        }, estimatedMs + 1500);
        return;
      } catch {
        // fallback below
      }
    }

    setTimeout(finish, estimatedMs);
  };

  // Word-clickable passage renderer
  const renderInteractivePassage = (text: string) => {
    return text.split(/(\s+)/).map((tok, i) => {
      if (/^\s+$/.test(tok) || !onWordClick) {
        return <React.Fragment key={i}>{tok}</React.Fragment>;
      }
      return (
        <span
          key={i}
          onClick={() => onWordClick(tok)}
          title="Click for dictionary definition"
          className="cursor-pointer rounded px-0.5 transition hover:bg-[#eef2ff] hover:text-[#4f46e5]"
        >
          {tok}
        </span>
      );
    });
  };

  // Writing helpers
  const wordCount = value.responseText
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const handleClipboardOp = async (op: "cut" | "copy" | "paste") => {
    const el = textareaRef.current;
    if (!el) return;
    if (op === "copy") {
      const sel = value.responseText.slice(el.selectionStart, el.selectionEnd) || value.responseText;
      await navigator.clipboard?.writeText(sel).catch(() => {});
    } else if (op === "cut") {
      const s = el.selectionStart;
      const e = el.selectionEnd;
      const sel = value.responseText.slice(s, e);
      if (sel) {
        await navigator.clipboard?.writeText(sel).catch(() => {});
        const next =
          value.responseText.slice(0, s) + value.responseText.slice(e);
        onChange({ ...value, responseText: next });
      }
    } else if (op === "paste") {
      const clip = await navigator.clipboard?.readText().catch(() => "");
      if (clip) {
        const s = el.selectionStart;
        const e = el.selectionEnd;
        const next =
          value.responseText.slice(0, s) + clip + value.responseText.slice(e);
        onChange({ ...value, responseText: next });
      }
    }
  };

  // Audio player card shared across Listening & Audio-prompt Speaking
  const renderAudioBox = (label = "Listen to Audio Prompt") => (
    <div className="my-5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef2ff] text-[#6366f1]">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#181b3a]">{label}</div>
            <div className="text-xs text-[#64748b]">
              {audioPhase === "idle" && "Click Play Audio to start listening"}
              {audioPhase === "countdown" &&
                `Beginning in ${audioCountdown} seconds...`}
              {audioPhase === "playing" && "Playing..."}
              {audioPhase === "completed" && "Completed"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {audioPhase === "idle" && (
            <button
              type="button"
              onClick={triggerAudioPlayback}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6366f1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4f46e5]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play Audio</span>
            </button>
          )}
          {audioPhase === "completed" && allowReplayAudio && (
            <button
              type="button"
              onClick={triggerAudioPlayback}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#e2e8f0] px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:bg-[#cbd5e1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
        <div
          className="h-full rounded-full bg-[#3b82f6] transition-all duration-150"
          style={{ width: `${audioProgress}%` }}
        />
      </div>
    </div>
  );

  // =========================================================================
  // SPEAKING
  // =========================================================================
  if (section === "SPEAKING") {
    const hasAudioPrompt =
      cat.includes("repeat") ||
      cat.includes("situation") ||
      cat.includes("short question");

    return (
      <div>
        <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
          {instruction}
        </p>

        {hasAudioPrompt && renderAudioBox(question.category)}

        {cat.includes("describe image") && question.imageUrl && (
          <div className="my-5 flex justify-center rounded-2xl border border-[#e2e8f0] bg-white p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={question.imageUrl}
              alt={question.title}
              className="max-h-[340px] w-full max-w-[550px] rounded-xl object-contain"
            />
          </div>
        )}

        {/* Recording Widget */}
        <div className="my-6 flex flex-wrap items-center justify-center gap-5">
          {micPhase === "prep" && (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f1f5f9] px-5 py-3 text-sm font-semibold text-[#1e293b] hover:bg-[#e2e8f0]"
            >
              <Mic className="h-4 w-4 text-[#6366f1]" />
              <span>Start Recording</span>
            </button>
          )}

          {micPhase === "recording" && (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ef4444] px-5 py-3 text-sm font-semibold text-white hover:bg-[#dc2626]"
            >
              <Square className="h-4 w-4 fill-current" />
              <span>Stop Recording</span>
            </button>
          )}

          {micPhase === "completed" && (
            <button
              type="button"
              onClick={() => {
                setMicPhase("prep");
                setPrepLeft(question.prepTimeSec ?? 25);
                setRecordLeft(question.answerTimeSec ?? 40);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#cbd5e1] bg-white px-5 py-3 text-sm font-semibold text-[#334155] hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Re-record</span>
            </button>
          )}

          <div
            className={`flex h-14 w-14 items-center justify-center rounded-full border-4 text-lg font-extrabold ${
              micPhase === "recording"
                ? "border-[#ef4444] text-[#ef4444]"
                : micPhase === "completed"
                  ? "border-[#10b981] text-[#10b981]"
                  : "border-[#64748b] text-[#1e293b]"
            }`}
          >
            {micPhase === "prep"
              ? prepLeft
              : micPhase === "recording"
                ? recordLeft
                : "✓"}
          </div>

          <span className="text-sm font-medium text-[#334155]">
            {micPhase === "prep" && `Recording in ${prepLeft} seconds`}
            {micPhase === "recording" && `Recording... ${recordLeft}s remaining`}
            {micPhase === "completed" && "Recording captured"}
          </span>
        </div>

        {recordedBlobUrl && (
          <div className="mb-4 flex justify-center">
            <audio controls src={recordedBlobUrl} className="h-10 w-full max-w-md" />
          </div>
        )}

        {(question.passage || question.prompt) && (
          <div className="rounded-2xl border border-[#e2e8f0] bg-[#fcfcfd] p-6 text-[16px] leading-relaxed text-[#1e293b]">
            {renderInteractivePassage(question.passage || question.prompt || "")}
          </div>
        )}

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-[#64748b]">
            Spoken Response Transcript (auto-captured or type manually to test scoring)
          </label>
          <textarea
            rows={2}
            value={value.responseText}
            onChange={(e) =>
              onChange({
                ...value,
                responseText: e.target.value,
                recordingDurationMs: Math.max(value.recordingDurationMs, 5000),
              })
            }
            placeholder="Your speech transcript will appear here when recording, or type spoken text..."
            className="w-full rounded-xl border border-[#e2e8f0] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#6366f1]"
          />
        </div>
      </div>
    );
  }

  // =========================================================================
  // WRITING (Summarize Written Text & Write An Email)
  // =========================================================================
  if (section === "WRITING") {
    const isSWT = cat.includes("summarize");
    return (
      <div>
        <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
          {instruction}
        </p>

        <div className="mt-5 rounded-2xl border border-[#e2e8f0] bg-white p-6 text-[15px] leading-relaxed whitespace-pre-line text-[#1e293b]">
          {renderInteractivePassage(question.passage || question.prompt || "")}
        </div>

        <div className="mt-5">
          <textarea
            ref={textareaRef}
            rows={isSWT ? 5 : 8}
            value={value.responseText}
            onChange={(e) =>
              onChange({ ...value, responseText: e.target.value })
            }
            placeholder="Type your response here..."
            className="w-full rounded-xl border border-[#cbd5e1] bg-white p-4 text-[15px] leading-relaxed text-[#1e293b] outline-none focus:border-[#6366f1]"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleClipboardOp("cut")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50"
              >
                <Scissors className="h-3.5 w-3.5" /> Cut
              </button>
              <button
                type="button"
                onClick={() => handleClipboardOp("copy")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
              <button
                type="button"
                onClick={() => handleClipboardOp("paste")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50"
              >
                <ClipboardPaste className="h-3.5 w-3.5" /> Paste
              </button>
            </div>

            <div className="text-sm font-bold text-[#475569]">
              Word Count:{" "}
              <span className="text-[#0284c7]">{wordCount}</span>
              <span className="ml-2 text-xs font-medium text-[#94a3b8]">
                ({isSWT ? "Target: 25–50 words" : "Target: 80–120 words"})
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // READING
  // =========================================================================
  if (section === "READING") {
    // 1. Reading & Writing Fill In The Blanks (inline <select> dropdowns)
    if (cat.includes("reading & writing")) {
      const blanksOptions = Array.isArray(question.options)
        ? (question.options as string[][])
        : [];
      const selectedArr = Array.isArray(value.selectedOptions)
        ? (value.selectedOptions as string[])
        : [];
      const parts = (question.passage || "").split(/(\{\{\d+\}\})/g);

      return (
        <div>
          <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
            {instruction}
          </p>
          <div className="mt-5 rounded-2xl border-2 border-dashed border-[#cbd5e1] bg-white p-6 sm:p-8">
            <div className="mb-3 text-xs font-bold tracking-wider text-[#6366f1] uppercase">
              PASSAGE
            </div>
            <div className="text-[16px] leading-[2.2] text-[#1e293b]">
              {parts.map((part, idx) => {
                const match = part.match(/^\{\{(\d+)\}\}$/);
                if (!match) {
                  return <React.Fragment key={idx}>{renderInteractivePassage(part)}</React.Fragment>;
                }
                const blankIndex = Number(match[1]);
                const choices = blanksOptions[blankIndex] ?? [];
                return (
                  <select
                    key={idx}
                    value={selectedArr[blankIndex] ?? ""}
                    onChange={(e) => {
                      const next = [...selectedArr];
                      next[blankIndex] = e.target.value;
                      onChange({ ...value, selectedOptions: next });
                    }}
                    className="mx-1.5 inline-block rounded-lg border border-[#cbd5e1] bg-white px-3 py-1 text-sm font-semibold text-[#181b3a] shadow-xs outline-none focus:border-[#6366f1]"
                  >
                    <option value="">Select...</option>
                    {choices.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 2. Re-order Paragraphs
    if (cat.includes("re-order") || cat.includes("reorder")) {
      const items = Array.isArray(question.options)
        ? (question.options as { id: string; text: string }[])
        : [];
      const targetIds = Array.isArray(value.selectedOptions)
        ? (value.selectedOptions as string[])
        : [];
      const sourceItems = items.filter((it) => !targetIds.includes(it.id));
      const targetItems = targetIds
        .map((id) => items.find((it) => it.id === id))
        .filter((x): x is { id: string; text: string } => Boolean(x));

      const moveToTarget = (id: string) => {
        if (!targetIds.includes(id)) {
          onChange({ ...value, selectedOptions: [...targetIds, id] });
          setSelectedSourceId(null);
        }
      };

      const moveToSource = (id: string) => {
        onChange({
          ...value,
          selectedOptions: targetIds.filter((x) => x !== id),
        });
        setSelectedTargetId(null);
      };

      const moveTargetStep = (dir: -1 | 1) => {
        if (!selectedTargetId) return;
        const idx = targetIds.indexOf(selectedTargetId);
        const swapIdx = idx + dir;
        if (idx < 0 || swapIdx < 0 || swapIdx >= targetIds.length) return;
        const copy = [...targetIds];
        [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
        onChange({ ...value, selectedOptions: copy });
      };

      return (
        <div>
          <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
            {instruction}
          </p>
          <div className="mt-6 grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
            {/* Source Panel */}
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-xs">
              <div className="flex items-center justify-between bg-[#0284c7] px-5 py-3 text-white">
                <span className="text-sm font-bold">
                  Source ({sourceItems.length})
                </span>
                <span className="text-xs opacity-90">Click or Drag</span>
              </div>
              <div className="min-h-[280px] space-y-3 p-4">
                {sourceItems.map((it) => (
                  <div
                    key={it.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", it.id)}
                    onClick={() => setSelectedSourceId(it.id)}
                    onDoubleClick={() => moveToTarget(it.id)}
                    className={`cursor-pointer rounded-xl border p-4 text-sm leading-relaxed transition ${
                      selectedSourceId === it.id
                        ? "border-[#6366f1] bg-[#eef2ff]"
                        : "border-[#e2e8f0] bg-white hover:border-[#94a3b8]"
                    }`}
                  >
                    {it.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Center Arrow Controls */}
            <div className="flex flex-row justify-center gap-2 lg:flex-col">
              <button
                type="button"
                onClick={() => selectedSourceId && moveToTarget(selectedSourceId)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#cbd5e1] bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]"
                title="Move to Target"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => selectedTargetId && moveToSource(selectedTargetId)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#cbd5e1] bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]"
                title="Move back to Source"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => moveTargetStep(-1)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#cbd5e1] bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]"
                title="Move Up"
              >
                <ChevronUp className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => moveTargetStep(1)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#cbd5e1] bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]"
                title="Move Down"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>

            {/* Target Panel */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id) moveToTarget(id);
              }}
              className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-xs"
            >
              <div className="flex items-center justify-between bg-[#0284c7] px-5 py-3 text-white">
                <span className="text-sm font-bold">
                  Target ({targetItems.length} / {items.length})
                </span>
                <span className="text-xs opacity-90">Drop or Use Buttons</span>
              </div>
              <div className="min-h-[280px] space-y-3 p-4">
                {Array.from({ length: items.length }).map((_, slotIdx) => {
                  const placed = targetItems[slotIdx];
                  if (!placed) {
                    return (
                      <div
                        key={slotIdx}
                        className="flex h-14 items-center justify-center rounded-xl border-2 border-dashed border-[#cbd5e1] text-xs font-semibold text-[#94a3b8]"
                      >
                        Place {slotIdx + 1}
                      </div>
                    );
                  }
                  return (
                    <div
                      key={placed.id}
                      onClick={() => setSelectedTargetId(placed.id)}
                      onDoubleClick={() => moveToSource(placed.id)}
                      className={`cursor-pointer rounded-xl border p-4 text-sm leading-relaxed transition ${
                        selectedTargetId === placed.id
                          ? "border-[#6366f1] bg-[#eef2ff]"
                          : "border-[#bae6fd] bg-[#f0f9ff]"
                      }`}
                    >
                      {placed.text}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 3. Reading: Fill In The Blanks (Drag/Click Word Bank)
    if (cat.includes("fill in the blanks")) {
      const bank = Array.isArray(question.options)
        ? (question.options as string[])
        : [];
      const selectedArr = Array.isArray(value.selectedOptions)
        ? (value.selectedOptions as string[])
        : [];
      const parts = (question.passage || "").split(/(\{\{\d+\}\})/g);
      const usedSet = new Set(selectedArr.filter(Boolean));

      const placeWord = (word: string, blankIdx: number) => {
        const next = [...selectedArr];
        next[blankIdx] = word;
        onChange({ ...value, selectedOptions: next });
        setActiveBlankIdx(blankIdx + 1);
      };

      return (
        <div>
          <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
            {instruction}
          </p>

          <div className="mt-5 rounded-2xl border-2 border-dashed border-[#cbd5e1] bg-white p-6 sm:p-8">
            <div className="mb-3 text-xs font-bold tracking-wider text-[#6366f1] uppercase">
              PASSAGE
            </div>
            <div className="text-[16px] leading-[2.2] text-[#1e293b]">
              {parts.map((part, idx) => {
                const match = part.match(/^\{\{(\d+)\}\}$/);
                if (!match) {
                  return <React.Fragment key={idx}>{renderInteractivePassage(part)}</React.Fragment>;
                }
                const blankIndex = Number(match[1]);
                const val = selectedArr[blankIndex] ?? "";
                return (
                  <button
                    key={idx}
                    type="button"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const w = e.dataTransfer.getData("text/plain");
                      if (w) placeWord(w, blankIndex);
                    }}
                    onClick={() => {
                      if (val) {
                        const next = [...selectedArr];
                        next[blankIndex] = "";
                        onChange({ ...value, selectedOptions: next });
                      }
                      setActiveBlankIdx(blankIndex);
                    }}
                    className={`mx-1.5 inline-flex min-w-[100px] cursor-pointer items-center justify-center rounded-lg border-2 px-3 py-0.5 text-sm font-semibold transition ${
                      val
                        ? "border-[#6366f1] bg-[#eef2ff] text-[#4338ca]"
                        : activeBlankIdx === blankIndex
                          ? "border-[#6366f1] border-dashed bg-[#f8fafc] text-[#6366f1]"
                          : "border-[#cbd5e1] border-dashed bg-[#f8fafc] text-transparent"
                    }`}
                  >
                    {val || "blank"}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
              {bank.map((word) => {
                const isUsed = usedSet.has(word);
                return (
                  <button
                    key={word}
                    type="button"
                    draggable={!isUsed}
                    disabled={isUsed}
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", word)}
                    onClick={() => {
                      const nextIdx = parts
                        .filter((p) => /^\{\{\d+\}\}$/.test(p))
                        .findIndex((_, i) => !selectedArr[i]);
                      placeWord(
                        word,
                        nextIdx >= 0 ? nextIdx : activeBlankIdx
                      );
                    }}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                      isUsed
                        ? "cursor-not-allowed border-[#e2e8f0] bg-slate-100 text-[#cbd5e1]"
                        : "cursor-grab border-[#cbd5e1] bg-white text-[#1e293b] shadow-xs hover:border-[#6366f1]"
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 4. Reading MCQ (Multiple & Single) — 2-column split
    const isMulti = cat.includes("multiple answer");
    const choices = Array.isArray(question.options)
      ? (question.options as string[])
      : [];
    const selectedArr = Array.isArray(value.selectedOptions)
      ? (value.selectedOptions as string[])
      : [];

    const toggleChoice = (opt: string) => {
      if (isMulti) {
        const next = selectedArr.includes(opt)
          ? selectedArr.filter((x) => x !== opt)
          : [...selectedArr, opt];
        onChange({ ...value, selectedOptions: next });
      } else {
        onChange({ ...value, selectedOptions: [opt] });
      }
    };

    return (
      <div>
        <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
          {instruction}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="border-b border-[#e2e8f0] pb-6 lg:border-r lg:border-b-0 lg:pr-8 lg:pb-0">
            <div className="mb-3 text-xs font-bold tracking-wider text-[#6366f1] uppercase">
              READING PASSAGE
            </div>
            <p className="text-[15px] leading-relaxed text-[#1e293b]">
              {renderInteractivePassage(question.passage || "")}
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-base font-bold text-[#0f172a]">
              {question.prompt}
            </h4>
            <div className="space-y-3">
              {choices.map((opt) => {
                const checked = selectedArr.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleChoice(opt)}
                    className={`flex w-full cursor-pointer items-center gap-3.5 rounded-xl border-2 px-4 py-3.5 text-left text-sm font-medium transition ${
                      checked
                        ? "border-[#6366f1] bg-[#eef2ff] text-[#181b3a]"
                        : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#94a3b8]"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 ${
                        isMulti ? "rounded-md" : "rounded-full"
                      } ${
                        checked
                          ? "border-[#6366f1] bg-[#6366f1] text-white"
                          : "border-[#94a3b8] bg-white"
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LISTENING (All 7 PTE Core Question Types)
  // =========================================================================
  // 1. Summarize Spoken Item & Write From Dictation
  if (cat.includes("summarize spoken") || cat.includes("write from dictation")) {
    const isSst = cat.includes("summarize spoken");
    return (
      <div>
        <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
          {instruction}
        </p>
        {renderAudioBox(question.category)}

        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#1e293b]">
            {isSst
              ? "Write your summary below (20–30 words):"
              : "Listen to the recording and type the sentence you hear:"}
          </label>
          <textarea
            ref={textareaRef}
            rows={isSst ? 5 : 4}
            value={value.responseText}
            onChange={(e) =>
              onChange({ ...value, responseText: e.target.value })
            }
            placeholder="Type your answer here..."
            className="w-full rounded-xl border border-[#cbd5e1] bg-white p-4 text-sm text-[#1e293b] outline-none focus:border-[#6366f1]"
          />
          {isSst && (
            <div className="mt-2 flex items-center justify-between text-xs font-semibold text-[#64748b]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleClipboardOp("cut")}
                  className="rounded border px-2.5 py-1 hover:bg-slate-50"
                >
                  Cut
                </button>
                <button
                  type="button"
                  onClick={() => handleClipboardOp("copy")}
                  className="rounded border px-2.5 py-1 hover:bg-slate-50"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => handleClipboardOp("paste")}
                  className="rounded border px-2.5 py-1 hover:bg-slate-50"
                >
                  Paste
                </button>
              </div>
              <span>
                Word Count:{" "}
                <strong
                  className={
                    wordCount > 30 ? "text-[#ef4444]" : "text-[#0284c7]"
                  }
                >
                  {wordCount}
                </strong>{" "}
                / 30 max
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Listening Fill In The Blanks (inline <input> blanks)
  if (cat.includes("fill in the blanks")) {
    const selectedArr = Array.isArray(value.selectedOptions)
      ? (value.selectedOptions as string[])
      : [];
    const parts = (question.passage || "").split(/(\{\{\d+\}\})/g);

    return (
      <div>
        <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
          {instruction}
        </p>
        {renderAudioBox("Listening Transcript Audio")}

        <div className="mt-5 rounded-2xl border border-[#e2e8f0] bg-white p-6 text-[16px] leading-[2.3] text-[#1e293b]">
          {parts.map((part, idx) => {
            const match = part.match(/^\{\{(\d+)\}\}$/);
            if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
            const blankIdx = Number(match[1]);
            return (
              <input
                key={idx}
                type="text"
                value={selectedArr[blankIdx] ?? ""}
                onChange={(e) => {
                  const next = [...selectedArr];
                  next[blankIdx] = e.target.value;
                  onChange({ ...value, selectedOptions: next });
                }}
                placeholder="..."
                className="mx-1.5 inline-block w-[120px] border-b-2 border-[#6366f1] bg-[#f8fafc] px-2 py-0.5 text-center text-sm font-semibold text-[#181b3a] outline-none focus:bg-[#eef2ff]"
              />
            );
          })}
        </div>
      </div>
    );
  }

  // 3. Highlight Incorrect Words (clickable word tokens)
  if (cat.includes("highlight incorrect")) {
    const selectedIndices = new Set(
      Array.isArray(value.selectedOptions)
        ? (value.selectedOptions as number[])
        : []
    );
    const words = (question.passage || "").split(/\s+/).filter(Boolean);

    const toggleWordIdx = (idx: number) => {
      const next = new Set(selectedIndices);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      onChange({ ...value, selectedOptions: Array.from(next) });
    };

    return (
      <div>
        <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
          {instruction}
        </p>
        {renderAudioBox("Highlight Incorrect Words Audio")}

        <div className="mt-5 rounded-2xl border border-[#e2e8f0] bg-white p-6 text-[16px] leading-[2.2] text-[#1e293b]">
          {words.map((w, idx) => {
            const isHighlighted = selectedIndices.has(idx);
            return (
              <React.Fragment key={idx}>
                <span
                  onClick={() => toggleWordIdx(idx)}
                  className={`inline-block cursor-pointer rounded-md px-1.5 py-0.5 transition ${
                    isHighlighted
                      ? "bg-[#fef08a] font-bold text-[#854d0e] ring-2 ring-[#eab308]"
                      : "hover:bg-[#f1f5f9]"
                  }`}
                >
                  {w}
                </span>{" "}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. Listening MCQ (Single, Multiple, Select Missing Word)
  const isMulti = cat.includes("multiple answer");
  const choices = Array.isArray(question.options)
    ? (question.options as string[])
    : [];
  const selectedArr = Array.isArray(value.selectedOptions)
    ? (value.selectedOptions as string[])
    : [];

  const toggleChoice = (opt: string) => {
    if (isMulti) {
      const next = selectedArr.includes(opt)
        ? selectedArr.filter((x) => x !== opt)
        : [...selectedArr, opt];
      onChange({ ...value, selectedOptions: next });
    } else {
      onChange({ ...value, selectedOptions: [opt] });
    }
  };

  return (
    <div>
      <p className="text-[15px] font-bold leading-relaxed text-[#0f172a]">
        {instruction}
      </p>
      {renderAudioBox(question.category)}

      {question.prompt && (
        <h4 className="mt-4 mb-4 text-base font-bold text-[#0f172a]">
          {question.prompt}
        </h4>
      )}

      <div className="space-y-3">
        {choices.map((opt) => {
          const checked = selectedArr.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggleChoice(opt)}
              className={`flex w-full cursor-pointer items-center gap-3.5 rounded-xl border-2 px-4 py-3.5 text-left text-sm font-medium transition ${
                checked
                  ? "border-[#6366f1] bg-[#eef2ff] text-[#181b3a]"
                  : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#94a3b8]"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 ${
                  isMulti ? "rounded-md" : "rounded-full"
                } ${
                  checked
                    ? "border-[#6366f1] bg-[#6366f1] text-white"
                    : "border-[#94a3b8] bg-white"
                }`}
              >
                {checked && <Check className="h-3.5 w-3.5" />}
              </span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
