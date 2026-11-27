"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Maximize2, Play, Mic, Square, Volume2 } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { playToneBeep } from "@/components/question-renderer";

interface OnboardingProps {
  testId: string;
  testTitle: string;
  testType: "PRACTICE" | "MOCK";
  targetSection: string;
}

export function OnboardingClient({
  testId,
  testTitle,
  testType,
  targetSection,
}: OnboardingProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isPlayingHeadset, setIsPlayingHeadset] = useState(false);

  // Mic check
  const [micRecording, setMicRecording] = useState(false);
  const [micPlaybackUrl, setMicPlaybackUrl] = useState<string | null>(null);
  const micRecorderRef = useRef<MediaRecorder | null>(null);

  // Personal intro (25s prep + 30s recording)
  const [introPhase, setIntroPhase] = useState<"prep" | "recording" | "done">("prep");
  const [introTimer, setIntroTimer] = useState(25);

  useEffect(() => {
    if (step !== 3 || introPhase === "done") return;
    const t = setTimeout(() => {
      if (introTimer <= 1) {
        if (introPhase === "prep") {
          playToneBeep(880, 180);
          setIntroPhase("recording");
          setIntroTimer(30);
        } else {
          setIntroPhase("done");
          setIntroTimer(0);
        }
      } else {
        setIntroTimer((n) => n - 1);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [step, introPhase, introTimer]);

  const handleHeadsetPlay = () => {
    setIsPlayingHeadset(true);
    playToneBeep(523.25, 300);
    setTimeout(() => playToneBeep(659.25, 300), 350);
    setTimeout(() => playToneBeep(783.99, 350), 700);
    setTimeout(() => setIsPlayingHeadset(false), 1200);
  };

  const startMicCheck = async () => {
    setMicRecording(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setMicPlaybackUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
      };
      micRecorderRef.current = mr;
      mr.start();
    } catch {
      // Simulate clean check if headless/no mic
    }
  };

  const stopMicCheck = () => {
    setMicRecording(false);
    try {
      micRecorderRef.current?.stop();
    } catch {}
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const stepLabels: Record<1 | 2 | 3, string> = {
    1: "Headset Check",
    2: "Microphone Check",
    3: "Personal Introduction",
  };

  const handleNext = () => {
    if (step < 3) {
      setStep((s) => (s + 1) as 1 | 2 | 3);
      return;
    }
    const destSection = testType === "MOCK" ? "speaking" : targetSection;
    router.push(`/test/${testId}/${destSection}?onboarded=true`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white pb-24">
      {/* Top Bar */}
      <header className="flex h-[60px] items-center justify-between border-b border-[#e2e8f0] bg-white px-6">
        <BrandLogo compact />
        <div className="flex items-center gap-4 text-sm font-semibold text-[#475569]">
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            className="cursor-pointer rounded-lg p-1.5 hover:bg-slate-100"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <span>{step} of 3</span>
        </div>
      </header>

      {/* Indigo Sub-Banner */}
      <div className="flex h-[46px] items-center justify-between bg-[#6366f1] px-6 text-sm font-bold text-white">
        <span>{testTitle}</span>
        <span>{stepLabels[step]}</span>
      </div>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[820px] flex-1 px-6 py-12">
        {step === 1 && (
          <div>
            <h1 className="text-3xl font-extrabold text-[#0f172a]">
              Headset Check
            </h1>
            <p className="mt-3 text-base text-[#334155]">
              This is an opportunity to check that your headset is working
              correctly.
            </p>
            <ol className="mt-6 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[#334155]">
              <li>
                Put your headset on and adjust it so that it fits comfortably
                over your ears.
              </li>
              <li>
                When you are ready, click on the <strong>[Play]</strong> button.
                You will hear a short audio chime.
              </li>
              <li>
                Ensure your volume is set at a comfortable level before proceeding.
              </li>
            </ol>

            <div className="mt-8 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Volume2 className="h-5 w-5 text-[#6366f1]" />
                  <span className="text-sm font-semibold text-[#1e293b]">
                    Status: {isPlayingHeadset ? "Playing..." : "Ready"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleHeadsetPlay}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6366f1] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4f46e5]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h1 className="text-3xl font-extrabold text-[#0f172a]">
              Microphone Check
            </h1>
            <p className="mt-3 text-base text-[#334155]">
              This is an opportunity to check that your microphone is working
              correctly.
            </p>
            <ol className="mt-6 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[#334155]">
              <li>
                Position the microphone slightly below your chin rather than
                directly in front of your mouth.
              </li>
              <li>
                Click <strong>[Record]</strong> and read: &ldquo;Testing, testing,
                one, two, three.&rdquo;
              </li>
              <li>
                Click <strong>[Stop]</strong> and play back your clip to verify
                clarity.
              </li>
            </ol>

            <div className="mt-8 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
              <div className="flex flex-wrap items-center gap-3">
                {!micRecording ? (
                  <button
                    type="button"
                    onClick={startMicCheck}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6366f1] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4f46e5]"
                  >
                    <Mic className="h-4 w-4" />
                    <span>Record</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopMicCheck}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ef4444] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#dc2626]"
                  >
                    <Square className="h-4 w-4 fill-current" />
                    <span>Stop</span>
                  </button>
                )}

                <span className="text-sm font-medium text-[#475569]">
                  {micRecording
                    ? "Recording sample audio..."
                    : micPlaybackUrl
                      ? "Sample captured — ready to playback"
                      : "Click Record to test your microphone"}
                </span>
              </div>

              {micPlaybackUrl && (
                <audio controls src={micPlaybackUrl} className="mt-4 w-full" />
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h1 className="text-3xl font-extrabold text-[#0f172a]">
              Personal Introduction
            </h1>
            <p className="mt-3 text-base text-[#334155]">
              Read the prompt below. You have 25 seconds to prepare and 30 seconds
              to record a brief personal introduction (unscored warm-up).
            </p>
            <div className="mt-6 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6 text-sm leading-relaxed text-[#334155]">
              Please tell us your name, your background or profession, and why you
              are taking the PTE Core examination.
            </div>

            <div className="mt-6 flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#6366f1] text-lg font-extrabold text-[#181b3a]">
                {introPhase === "done" ? "✓" : introTimer}
              </div>
              <div className="text-sm font-semibold text-[#475569]">
                {introPhase === "prep" && `Preparation time: ${introTimer}s`}
                {introPhase === "recording" &&
                  `Recording introduction: ${introTimer}s`}
                {introPhase === "done" && "Personal introduction complete."}
              </div>
              {introPhase !== "done" && (
                <button
                  type="button"
                  onClick={() => setIntroPhase("done")}
                  className="ml-auto cursor-pointer text-xs font-bold text-[#6366f1] hover:underline"
                >
                  Skip Warm-up
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Fixed Bottom Footer */}
      <footer className="fixed right-0 bottom-0 left-0 flex items-center justify-between border-t border-[#e2e8f0] bg-white px-6 py-4">
        <Link
          href={testType === "MOCK" ? "/mock-tests" : "/practice-tests"}
          className="rounded-xl bg-[#6366f1] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#4f46e5]"
        >
          Save and Exit
        </Link>

        <button
          type="button"
          onClick={handleNext}
          className="cursor-pointer rounded-xl bg-[#6366f1] px-8 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#4f46e5]"
        >
          {step < 3 ? "Next" : "Continue to Test"}
        </button>
      </footer>
    </div>
  );
}
