export interface WordDiffToken {
  word: string;
  status: "matched" | "missing" | "extra";
}

export interface EvaluationResult {
  score: number;
  isCorrect: boolean;
  feedback: string;
  subskills: Record<string, unknown>;
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function computeWordDiff(
  reference: string,
  actual: string
): { tokens: WordDiffToken[]; matchRatio: number; matchedCount: number; refCount: number } {
  const refWords = normalizeWords(reference);
  const actWords = normalizeWords(actual);
  const n = refWords.length;
  const m = actWords.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array(m + 1).fill(0)
  );
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (refWords[i - 1] === actWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const tokens: WordDiffToken[] = [];
  let i = n;
  let j = m;
  let matchedCount = 0;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && refWords[i - 1] === actWords[j - 1]) {
      tokens.push({ word: refWords[i - 1], status: "matched" });
      matchedCount++;
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      tokens.push({ word: actWords[j - 1], status: "extra" });
      j--;
    } else {
      tokens.push({ word: refWords[i - 1], status: "missing" });
      i--;
    }
  }
  tokens.reverse();

  const refCount = Math.max(1, refWords.length);
  return {
    tokens,
    matchRatio: matchedCount / refCount,
    matchedCount,
    refCount: refWords.length,
  };
}

export function evaluateQuestionResponse(params: {
  category: string;
  section: string;
  passage?: string | null;
  audioScript?: string | null;
  sampleAnswer?: string | null;
  options?: unknown;
  correctAnswer?: unknown;
  responseText?: string | null;
  selectedOptions?: unknown;
  recordingDurationMs?: number;
  requiredTimeMs?: number;
}): EvaluationResult {
  const cat = params.category.toLowerCase();
  const response = (params.responseText ?? "").trim();

  // SPEAKING TYPES
  if (params.section === "SPEAKING") {
    const reference =
      params.passage || params.audioScript || params.sampleAnswer || "";
    const durationSec = Math.max(0, (params.recordingDurationMs ?? 0) / 1000);

    if (response.length > 0 && reference.length > 0) {
      const diff = computeWordDiff(reference, response);
      const content = Math.round(diff.matchRatio * 90);
      const fluency = durationSec >= 4 ? Math.min(90, 58 + Math.round(diff.matchRatio * 32)) : 52;
      const pronunciation = Math.min(90, Math.round(content * 0.65 + fluency * 0.35));
      const score = Math.max(
        10,
        Math.min(90, Math.round(content * 0.45 + pronunciation * 0.3 + fluency * 0.25))
      );
      return {
        score,
        isCorrect: score >= 50,
        feedback:
          score >= 70
            ? "Clear delivery with strong keyword accuracy and natural pacing."
            : score >= 50
              ? "Good effort. Focus on pronouncing every target word clearly without long pauses."
              : "Low word match detected. Speak clearly at a steady pace and cover the core content.",
        subskills: {
          content,
          pronunciation,
          fluency,
          wordDiff: diff.tokens,
        },
      };
    }

    // Audio-only submission fallback (when Web Speech transcript isn't available)
    if (durationSec >= 1.5) {
      const ratio = params.requiredTimeMs
        ? Math.min(1, (params.recordingDurationMs ?? 0) / Math.max(4000, params.requiredTimeMs * 0.45))
        : 0.72;
      const content = Math.round(48 + ratio * 30);
      const pronunciation = Math.round(52 + ratio * 26);
      const fluency = Math.round(50 + ratio * 28);
      const score = Math.round((content + pronunciation + fluency) / 3);
      return {
        score,
        isCorrect: score >= 50,
        feedback:
          "Audio response captured successfully. Keep steady pacing and clear enunciation.",
        subskills: { content, pronunciation, fluency },
      };
    }

    return {
      score: 10,
      isCorrect: false,
      feedback: "No spoken response was detected. Ensure your microphone is active and speak clearly.",
      subskills: { content: 10, pronunciation: 10, fluency: 10 },
    };
  }

  // WRITING TYPES
  if (params.section === "WRITING") {
    const words = response.split(/\s+/).filter(Boolean);
    const wordCount = words.length;

    if (cat.includes("summarize")) {
      const refWords = new Set(normalizeWords(params.passage || params.sampleAnswer || ""));
      const resWords = normalizeWords(response);
      const uniqueHits = new Set(resWords.filter((w) => w.length > 4 && refWords.has(w))).size;
      const inRange = wordCount >= 25 && wordCount <= 50;
      const sentenceCount = response.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
      const singleSentenceBonus = sentenceCount === 1 && /[.]$/.test(response) ? 20 : 6;
      const lengthScore = inRange ? 30 : wordCount >= 15 && wordCount <= 65 ? 18 : 6;
      const contentScore = Math.min(40, uniqueHits * 5);
      const score = wordCount === 0 ? 10 : Math.min(90, Math.max(15, lengthScore + singleSentenceBonus + contentScore));
      return {
        score,
        isCorrect: score >= 50,
        feedback: inRange
          ? sentenceCount === 1
            ? "Great single-sentence summary within the 25–50 word PTE Core target."
            : "Good summary length. Ensure you combine key points into one single sentence."
          : `Word count is ${wordCount}. Aim for 25–50 words in a single complete sentence.`,
        subskills: {
          wordCount,
          targetRange: "25–50 words",
          form: sentenceCount === 1 ? "Pass" : "Needs single sentence",
          content: Math.min(90, contentScore * 2.2),
          grammar: score,
        },
      };
    }

    // Write An Email (PTE Core: 80-120 words)
    const inRange = wordCount >= 80 && wordCount <= 120;
    const hasGreeting = /^(dear|hi|hello|to)/i.test(response);
    const hasClosing = /(regards|sincerely|best|thank|warm)/i.test(response);
    const refHits = params.sampleAnswer
      ? normalizeWords(response).filter((w) => w.length > 4 && normalizeWords(params.sampleAnswer!).includes(w)).length
      : Math.min(10, Math.floor(wordCount / 10));

    const lengthPts = inRange ? 35 : wordCount >= 55 && wordCount <= 145 ? 22 : wordCount > 0 ? 10 : 0;
    const structurePts = (hasGreeting ? 12 : 0) + (hasClosing ? 13 : 0);
    const contentPts = Math.min(30, refHits * 3);
    const score = wordCount === 0 ? 10 : Math.min(90, Math.max(15, lengthPts + structurePts + contentPts));

    return {
      score,
      isCorrect: score >= 50,
      feedback: inRange
        ? "Well-structured email response covering the prompt within the 80–120 word window."
        : `Word count is ${wordCount}. Target 80–120 words and include a clear greeting, all 3 prompt themes, and a sign-off.`,
      subskills: {
        wordCount,
        targetRange: "80–120 words",
        structure: hasGreeting && hasClosing ? "Complete" : "Add greeting/closing",
        content: Math.min(90, contentPts * 3),
      },
    };
  }

  // READING TYPES
  if (params.section === "READING") {
    // Re-order Paragraphs (adjacent pairs)
    if (cat.includes("re-order") || cat.includes("reorder")) {
      const correctOrder = Array.isArray(params.correctAnswer)
        ? (params.correctAnswer as string[])
        : [];
      const userOrder = Array.isArray(params.selectedOptions)
        ? (params.selectedOptions as string[])
        : [];
      if (correctOrder.length < 2) {
        return { score: 0, isCorrect: false, feedback: "No answer key found.", subskills: {} };
      }
      const correctPairs = new Set<string>();
      for (let i = 0; i < correctOrder.length - 1; i++) {
        correctPairs.add(`${correctOrder[i]}->${correctOrder[i + 1]}`);
      }
      let matchedPairs = 0;
      for (let i = 0; i < userOrder.length - 1; i++) {
        if (correctPairs.has(`${userOrder[i]}->${userOrder[i + 1]}`)) {
          matchedPairs++;
        }
      }
      const maxPairs = correctOrder.length - 1;
      const score = Math.round((matchedPairs / maxPairs) * 90);
      return {
        score,
        isCorrect: score >= 50,
        feedback: `Matched ${matchedPairs} of ${maxPairs} adjacent paragraph pairs.`,
        subskills: { matchedPairs, maxPairs },
      };
    }

    // Reading & Writing FIB or Reading FIB (blanks map/array)
    if (cat.includes("fill in the blanks")) {
      const expected = Array.isArray(params.correctAnswer)
        ? (params.correctAnswer as string[])
        : [];
      const selected = Array.isArray(params.selectedOptions)
        ? (params.selectedOptions as string[])
        : [];
      let correct = 0;
      expected.forEach((ans, idx) => {
        if (
          (selected[idx] ?? "").trim().toLowerCase() ===
          ans.trim().toLowerCase()
        ) {
          correct++;
        }
      });
      const total = Math.max(1, expected.length);
      const score = Math.round((correct / total) * 90);
      return {
        score,
        isCorrect: score >= 50,
        feedback: `${correct} of ${total} blanks filled correctly.`,
        subskills: { correctBlanks: correct, totalBlanks: total },
      };
    }

    // Multiple Choice Multiple Answers (partial credit with negative marking)
    if (cat.includes("multiple answer")) {
      const expected = new Set(
        Array.isArray(params.correctAnswer)
          ? (params.correctAnswer as string[])
          : []
      );
      const selected = Array.isArray(params.selectedOptions)
        ? (params.selectedOptions as string[])
        : [];
      let net = 0;
      for (const opt of selected) {
        if (expected.has(opt)) net++;
        else net--;
      }
      net = Math.max(0, net);
      const score = Math.round((net / Math.max(1, expected.size)) * 90);
      return {
        score,
        isCorrect: score >= 50,
        feedback: `Selected ${selected.filter((o) => expected.has(o)).length} of ${expected.size} correct answers.`,
        subskills: { netPoints: net, totalCorrect: expected.size },
      };
    }

    // MCQ Single Answer
    const expectedSingle = Array.isArray(params.correctAnswer)
      ? String(params.correctAnswer[0] ?? "")
      : String(params.correctAnswer ?? "");
    const selectedSingle = Array.isArray(params.selectedOptions)
      ? String(params.selectedOptions[0] ?? "")
      : String(params.selectedOptions ?? "");
    const isHit =
      expectedSingle.length > 0 &&
      selectedSingle.trim() === expectedSingle.trim();
    return {
      score: isHit ? 90 : 0,
      isCorrect: isHit,
      feedback: isHit
        ? "Correct choice selected."
        : "Incorrect choice. Review the key evidence in the passage.",
      subskills: { selected: selectedSingle, expected: expectedSingle },
    };
  }

  // LISTENING TYPES
  if (cat.includes("summarize spoken")) {
    const words = response.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const refWords = new Set(normalizeWords(params.audioScript || params.sampleAnswer || ""));
    const hits = new Set(normalizeWords(response).filter((w) => w.length > 4 && refWords.has(w))).size;
    const inRange = wordCount >= 20 && wordCount <= 30;
    const score =
      wordCount === 0
        ? 10
        : Math.min(90, Math.max(15, (inRange ? 35 : 18) + Math.min(55, hits * 8)));
    return {
      score,
      isCorrect: score >= 50,
      feedback: inRange
        ? "Summary fits the 20–30 word PTE Core Listening specification."
        : `Word count is ${wordCount}. PTE Core Summarize Spoken Item targets 20–30 words.`,
      subskills: { wordCount, targetRange: "20–30 words", keyConceptHits: hits },
    };
  }

  if (cat.includes("write from dictation")) {
    const target = params.audioScript || params.sampleAnswer || "";
    const diff = computeWordDiff(target, response);
    const score = Math.round(diff.matchRatio * 90);
    return {
      score,
      isCorrect: score >= 50,
      feedback: `Matched ${diff.matchedCount} of ${diff.refCount} dictated words.`,
      subskills: {
        matchedWords: diff.matchedCount,
        totalWords: diff.refCount,
        wordDiff: diff.tokens,
      },
    };
  }

  if (cat.includes("highlight incorrect")) {
    const expected = new Set(
      Array.isArray(params.correctAnswer)
        ? (params.correctAnswer as number[]).map(String)
        : []
    );
    const selected = Array.isArray(params.selectedOptions)
      ? (params.selectedOptions as (string | number)[]).map(String)
      : [];
    let net = 0;
    for (const idx of selected) {
      if (expected.has(idx)) net++;
      else net--;
    }
    net = Math.max(0, net);
    const score = Math.round((net / Math.max(1, expected.size)) * 90);
    return {
      score,
      isCorrect: score >= 50,
      feedback: `Highlighted ${selected.filter((s) => expected.has(s)).length} of ${expected.size} mismatched words.`,
      subskills: { netPoints: net, totalTargets: expected.size },
    };
  }

  if (cat.includes("fill in the blanks")) {
    const expected = Array.isArray(params.correctAnswer)
      ? (params.correctAnswer as string[])
      : [];
    const selected = Array.isArray(params.selectedOptions)
      ? (params.selectedOptions as string[])
      : [];
    let correct = 0;
    expected.forEach((ans, idx) => {
      if ((selected[idx] ?? "").trim().toLowerCase() === ans.trim().toLowerCase()) {
        correct++;
      }
    });
    const score = Math.round((correct / Math.max(1, expected.length)) * 90);
    return {
      score,
      isCorrect: score >= 50,
      feedback: `Typed ${correct} of ${expected.length} missing words accurately.`,
      subskills: { correctBlanks: correct, totalBlanks: expected.length },
    };
  }

  if (cat.includes("multiple answer")) {
    const expected = new Set(
      Array.isArray(params.correctAnswer)
        ? (params.correctAnswer as string[])
        : []
    );
    const selected = Array.isArray(params.selectedOptions)
      ? (params.selectedOptions as string[])
      : [];
    let net = 0;
    for (const opt of selected) {
      if (expected.has(opt)) net++;
      else net--;
    }
    net = Math.max(0, net);
    const score = Math.round((net / Math.max(1, expected.size)) * 90);
    return {
      score,
      isCorrect: score >= 50,
      feedback: `Selected ${selected.filter((o) => expected.has(o)).length} of ${expected.size} correct answers.`,
      subskills: { netPoints: net, totalCorrect: expected.size },
    };
  }

  // Listening MCQ Single / Select Missing Word
  const expectedSingle = Array.isArray(params.correctAnswer)
    ? String(params.correctAnswer[0] ?? "")
    : String(params.correctAnswer ?? "");
  const selectedSingle = Array.isArray(params.selectedOptions)
    ? String(params.selectedOptions[0] ?? "")
    : String(params.selectedOptions ?? "");
  const isHit =
    expectedSingle.length > 0 &&
    selectedSingle.trim() === expectedSingle.trim();
  return {
    score: isHit ? 90 : 0,
    isCorrect: isHit,
    feedback: isHit ? "Correct option selected." : "Incorrect option selected.",
    subskills: { selected: selectedSingle, expected: expectedSingle },
  };
}

export function calculatePteSectionScore(questionScores: number[]): number {
  if (questionScores.length === 0) return 10;
  const avg =
    questionScores.reduce((acc, s) => acc + s, 0) / questionScores.length;
  return Math.max(10, Math.min(90, Math.round(avg)));
}

export function calculatePteOverall(scores: {
  speaking: number;
  writing: number;
  reading: number;
  listening: number;
}): number {
  return Math.round(
    (scores.speaking + scores.writing + scores.reading + scores.listening) / 4
  );
}
