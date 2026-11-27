import { prisma } from "@/lib/prisma";
import { SafeUser } from "@/lib/auth";

export interface DashboardPayload {
  user: SafeUser;
  totalTests: number;
  activeMocks: number;
  attemptsCount: number;
  attemptsDeltaPct: number;
  bestScore: number;
  bestScoreDeltaPct: number;
  overallProgress: {
    label: string;
    score: number;
    testTitle: string;
    dateLabel: string;
  }[];
  skillsRadar: {
    skill: string;
    score: number;
    fullMark: number;
  }[];
  recentActivity: {
    id: string;
    attemptId: string;
    testId: string;
    section: string;
    testTitle: string;
    percentage: number;
    score: number;
    completedAt: string;
  }[];
  leaderboardTop5: {
    id: string;
    rank: number;
    studentName: string;
    shortName: string;
    overallScore: number;
    badgeImageUrl: string | null;
  }[];
  unreadNotifications: number;
}

export async function getDashboardData(user: SafeUser): Promise<DashboardPayload> {
  const [practiceCount, mockCount, completedAttempts, top5, unreadCount] =
    await Promise.all([
      prisma.test.count({ where: { type: "PRACTICE", isActive: true } }),
      prisma.test.count({ where: { type: "MOCK", isActive: true } }),
      prisma.testAttempt.findMany({
        where: { userId: user.id, status: "COMPLETED" },
        include: { test: { select: { id: true, title: true, type: true } } },
        orderBy: { completedAt: "desc" },
      }),
      prisma.leaderboardEntry.findMany({
        orderBy: { rank: "asc" },
        take: 5,
      }),
      prisma.notification.count({
        where: {
          isRead: false,
          OR: [{ userId: user.id }, { userId: null }],
        },
      }),
    ]);

  const attemptsCount = completedAttempts.length;
  const bestScore =
    attemptsCount > 0
      ? Math.max(...completedAttempts.map((a) => a.overallScore))
      : 0;

  // Observed delta formula: newest 10 completed vs earlier completed
  let attemptsDeltaPct = 0;
  let bestScoreDeltaPct = 0;
  if (attemptsCount > 10) {
    const newest10 = completedAttempts.slice(0, 10);
    const earlier = completedAttempts.slice(10);
    const avgNew =
      newest10.reduce((sum, a) => sum + a.overallScore, 0) / newest10.length;
    const avgOld =
      earlier.reduce((sum, a) => sum + a.overallScore, 0) / earlier.length;
    if (avgOld > 0) {
      attemptsDeltaPct = Math.round(((avgNew - avgOld) / avgOld) * 100);
    }
    const maxNew = Math.max(...newest10.map((a) => a.overallScore));
    const maxOld = Math.max(...earlier.map((a) => a.overallScore));
    if (maxOld > 0) {
      bestScoreDeltaPct = Math.round(((maxNew - maxOld) / maxOld) * 100);
    }
  }

  // Last 7 completed attempts ordered chronologically for Overall Score Progress
  const last7Chrono = completedAttempts.slice(0, 7).reverse();
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const overallProgress = last7Chrono.map((a) => {
    const dt = a.completedAt ?? a.startedAt;
    return {
      label: weekdays[dt.getDay()],
      score: a.overallScore,
      testTitle: a.test.title,
      dateLabel: dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
    };
  });

  // Mean skill scores across completed attempts (exact radar mapping out of 90)
  const divisor = Math.max(1, attemptsCount);
  const avgSpeaking =
    attemptsCount === 0
      ? 10
      : Math.round(
          completedAttempts.reduce((s, a) => s + a.speakingScore, 0) / divisor
        );
  const avgWriting =
    attemptsCount === 0
      ? 10
      : Math.round(
          completedAttempts.reduce((s, a) => s + a.writingScore, 0) / divisor
        );
  const avgReading =
    attemptsCount === 0
      ? 10
      : Math.round(
          completedAttempts.reduce((s, a) => s + a.readingScore, 0) / divisor
        );
  const avgListening =
    attemptsCount === 0
      ? 10
      : Math.round(
          completedAttempts.reduce((s, a) => s + a.listeningScore, 0) / divisor
        );

  const skillsRadar = [
    { skill: "Speaking", score: avgSpeaking, fullMark: 90 },
    { skill: "Writing", score: avgWriting, fullMark: 90 },
    { skill: "Reading", score: avgReading, fullMark: 90 },
    { skill: "Listening", score: avgListening, fullMark: 90 },
  ];

  const sectionLabelMap: Record<string, string> = {
    SPEAKING: "Speaking",
    WRITING: "Writing",
    READING: "Reading",
    LISTENING: "Listening",
    FULL: "Full Mock",
  };

  const recentActivity = completedAttempts.slice(0, 5).map((a) => ({
    id: a.id,
    attemptId: a.id,
    testId: a.testId,
    section: sectionLabelMap[a.sectionScope] ?? "Practice",
    testTitle: a.test.title,
    percentage: Math.round((a.overallScore / 90) * 100),
    score: a.overallScore,
    completedAt: (a.completedAt ?? a.startedAt).toISOString(),
  }));

  const leaderboardTop5 = top5.map((entry) => ({
    id: entry.id,
    rank: entry.rank,
    studentName: entry.studentName,
    shortName: entry.studentName.split(/\s+/)[0],
    overallScore: entry.overallScore,
    badgeImageUrl: entry.badgeImageUrl,
  }));

  return {
    user,
    totalTests: practiceCount,
    activeMocks: mockCount,
    attemptsCount,
    attemptsDeltaPct,
    bestScore,
    bestScoreDeltaPct,
    overallProgress,
    skillsRadar,
    recentActivity,
    leaderboardTop5,
    unreadNotifications: unreadCount,
  };
}
