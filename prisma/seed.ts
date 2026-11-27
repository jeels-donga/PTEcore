import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, SkillSection, TestType, AttemptStatus, NotificationType } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { IMPORTANT_SUBMODULES, TEST_THEMES } from "../src/lib/pte-catalog";

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ??
    "postgres://postgres:postgres@localhost:51214/template1?sslmode=disable",
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

interface QuestionTemplate {
  section: SkillSection;
  category: string;
  title: string;
  prompt?: string;
  passage?: string;
  audioScript?: string;
  imageUrl?: string;
  options?: unknown;
  correctAnswer?: unknown;
  sampleAnswer?: string;
  prepTimeSec?: number;
  answerTimeSec?: number;
}

const QUESTION_TEMPLATES: QuestionTemplate[] = [
  // SPEAKING (5 PTE Core types)
  {
    section: "SPEAKING",
    category: "Read Aloud",
    title: "Read Aloud — Community Libraries",
    passage:
      "Public libraries serve as vibrant hubs for lifelong learning, providing residents of every age with equitable access to digital tools, quiet study spaces, and local workshops.",
    prepTimeSec: 35,
    answerTimeSec: 40,
  },
  {
    section: "SPEAKING",
    category: "Read Aloud",
    title: "Read Aloud — Urban Green Corridors",
    passage:
      "City planners increasingly integrate shaded pedestrian walkways and native gardens into commercial districts to lower summer street temperatures and promote daily walking.",
    prepTimeSec: 35,
    answerTimeSec: 40,
  },
  {
    section: "SPEAKING",
    category: "Repeat Sentence",
    title: "Repeat Sentence — Project Deadline",
    audioScript:
      "Please submit your updated travel expense receipts before Friday afternoon.",
    prepTimeSec: 3,
    answerTimeSec: 15,
  },
  {
    section: "SPEAKING",
    category: "Repeat Sentence",
    title: "Repeat Sentence — Transit Schedule",
    audioScript:
      "Express buses to the downtown terminal depart every fifteen minutes during peak hours.",
    prepTimeSec: 3,
    answerTimeSec: 15,
  },
  {
    section: "SPEAKING",
    category: "Describe Image",
    title: "Describe Image — Renewable Energy Mix",
    imageUrl: "/assets/charts/chart-1.svg",
    sampleAnswer:
      "The bar chart compares monthly solar and wind power generation across four quarters. Solar output peaks in the third quarter at eighty gigawatt hours, while wind generation remains steady throughout the year.",
    prepTimeSec: 25,
    answerTimeSec: 40,
  },
  {
    section: "SPEAKING",
    category: "Describe Image",
    title: "Describe Image — Commuter Mode Share",
    imageUrl: "/assets/charts/chart-2.svg",
    sampleAnswer:
      "This chart illustrates daily commuter choices across rail, bus, cycling, and driving. Rail transit accounts for the highest share at forty-two percent, whereas cycling represents twelve percent.",
    prepTimeSec: 25,
    answerTimeSec: 40,
  },
  {
    section: "SPEAKING",
    category: "Responding To Situation",
    title: "Responding To Situation — Rescheduling Workshop",
    prompt:
      "You registered for a Saturday morning photography workshop at a community studio, but an urgent family commitment came up. Call the studio coordinator to explain the situation politely and ask if you can transfer your seat to next month's session.",
    audioScript:
      "You registered for a Saturday morning photography workshop at a community studio, but an urgent family commitment came up. Call the studio coordinator to explain politely and ask to move your seat to next month.",
    sampleAnswer:
      "Hello, this is Aarav calling about Saturday's photography workshop. Unfortunately, an urgent family matter has come up and I won't be able to attend. Could I please transfer my registration to next month's session instead?",
    prepTimeSec: 20,
    answerTimeSec: 40,
  },
  {
    section: "SPEAKING",
    category: "Answer Short Question",
    title: "Answer Short Question — Weather Instrument",
    audioScript:
      "What instrument is commonly used to measure atmospheric temperature?",
    sampleAnswer: "Thermometer",
    prepTimeSec: 3,
    answerTimeSec: 6,
  },

  // WRITING (2 PTE Core types: Summarize Written Text + Write An Email)
  {
    section: "WRITING",
    category: "Summarize Written Text",
    title: "Summarize Written Text — Remote Collaboration",
    passage:
      "Distributed teams rely heavily on structured asynchronous communication to maintain productivity across time zones. Rather than scheduling frequent live video calls that fragment deep focus time, successful organizations document project decisions in shared written briefs, clarify ownership milestones early, and reserve synchronous meetings for complex problem-solving and team rapport.",
    sampleAnswer:
      "Distributed teams sustain high productivity across time zones by relying on clear asynchronous written documentation for routine updates and reserving live meetings for complex collaboration.",
    answerTimeSec: 600,
  },
  {
    section: "WRITING",
    category: "Write An Email",
    title: "Write An Email — Neighborhood Clean-Up Event",
    prompt:
      "Your neighborhood association is organizing a Saturday morning park clean-up and tree-planting event next month. Write an email to your neighbors inviting them to participate. You should write between 80 and 120 words. Include the following three themes:\n• Event date, meeting point, and schedule\n• Tools and refreshments provided by the committee\n• How to RSVP and bring family or friends",
    sampleAnswer:
      "Dear Neighbors,\n\nI am writing to invite you to our annual Riverview Park Clean-Up and Tree-Planting Day on Saturday, May 16, from 9:00 a.m. to 12:30 p.m. We will gather near the north pavilion entrance before splitting into small groups.\n\nThe association will provide reusable gloves, litter grabbers, saplings, and complimentary bottled water and pastries for all volunteers. Please wear sturdy shoes and weather-appropriate clothing.\n\nTo help us plan supplies, kindly reply to this email by May 10 with the number of attendees. Friends and family members of all ages are warmly welcome.\n\nBest regards,\nAarav Patel",
    answerTimeSec: 540,
  },

  // READING (5 PTE Core types)
  {
    section: "READING",
    category: "Reading & Writing: Fill In The Blanks",
    title: "R&W FIB — Documentary Filmmaking",
    passage:
      "Even films inspired by {{0}} events reshape timelines to sharpen dramatic tension, streamline minor {{1}}, and maintain audience engagement. Unlike prose fiction, cinema relies on {{2}} cues such as lighting, framing, and sound design, yet both mediums share the fundamental {{3}} of storytelling.",
    options: [
      ["historical", "fictional", "random", "future"],
      ["characters", "furniture", "contracts", "seasons"],
      ["sensory", "financial", "legal", "agricultural"],
      ["architecture", "pollution", "warranty", "currency"],
    ],
    correctAnswer: ["historical", "characters", "sensory", "architecture"],
  },
  {
    section: "READING",
    category: "Multiple Choice-Choose Multiple Answer",
    title: "Reading MCQ Multiple — Urban Microclimates",
    prompt:
      "Which of the following benefits of urban tree canopies are directly mentioned in the passage?",
    passage:
      "Expanding tree canopies along dense city avenues lowers street-level temperatures by up to four degrees Celsius through shade and evapotranspiration. In addition to cooling paved surfaces, mature street trees capture airborne particulates, slow heavy stormwater runoff before it overwhelms drains, and encourage residents to walk to nearby shops.",
    options: [
      "Reducing street-level summer temperatures through shade and moisture release",
      "Eliminating the need for underground transit tunnels",
      "Intercepting heavy rainwater before it floods drainage systems",
      "Filtering suspended dust particles from urban air",
      "Doubling residential property tax revenue within one year",
    ],
    correctAnswer: [
      "Reducing street-level summer temperatures through shade and moisture release",
      "Intercepting heavy rainwater before it floods drainage systems",
      "Filtering suspended dust particles from urban air",
    ],
  },
  {
    section: "READING",
    category: "Re-order Paragraphs",
    title: "Re-order Paragraphs — Bilingual Cognition",
    options: [
      {
        id: "p1",
        text: "Research demonstrates that when bilingual speakers use one language, their second language remains subtly active in the brain.",
      },
      {
        id: "p2",
        text: "Constantly managing two active linguistic systems trains executive attention networks responsible for filtering distractions.",
      },
      {
        id: "p3",
        text: "As a result, bilingual individuals often perform strongly on tasks requiring rapid switching between competing rules.",
      },
      {
        id: "p4",
        text: "However, this mental juggling can occasionally create a brief hesitation when retrieving less frequent vocabulary words.",
      },
    ],
    correctAnswer: ["p1", "p2", "p3", "p4"],
  },
  {
    section: "READING",
    category: "Reading: Fill In The Blanks",
    title: "Reading FIB — Language Processing Trade-offs",
    passage:
      "Recent studies suggest that bilingual individuals may {{0}} subtle trade-offs in everyday vocabulary processing. While they gain the flexibility to {{1}} smoothly between languages, managing dual lexicons can introduce a minor delay in word retrieval compared with monolingual peers. This balance highlights the adaptable {{2}} of human cognition and its remarkable {{3}} under demand.",
    options: [
      "experience",
      "switch",
      "nature",
      "resilience",
      "apologies",
      "furniture",
      "perfection",
      "equipment",
    ],
    correctAnswer: ["experience", "switch", "nature", "resilience"],
  },
  {
    section: "READING",
    category: "Multiple Choice-Choose Single Answer",
    title: "Reading MCQ Single — Cold Storage Logistics",
    prompt: "What is the primary purpose of temperature-logged shipping containers?",
    passage:
      "Modern perishable freight depends on connected sensor tags tucked inside refrigerated containers. Rather than checking cargo only upon arrival at port, logistics coordinators monitor continuous thermal curves in real time and intervene immediately if a cooling unit drifts outside safe thresholds.",
    options: [
      "To enable continuous monitoring and rapid corrective action during transit",
      "To replace refrigerated trucks with open rail cars",
      "To increase customs inspection fees at maritime ports",
      "To extend warehouse lease durations automatically",
    ],
    correctAnswer: [
      "To enable continuous monitoring and rapid corrective action during transit",
    ],
  },

  // LISTENING (7 PTE Core types)
  {
    section: "LISTENING",
    category: "Summarize Spoken Item",
    title: "Summarize Spoken Item — Micro-Transit Shuttles",
    audioScript:
      "Many mid-sized cities are testing electric neighborhood shuttles that connect suburban housing blocks directly to regional rail stations. Because fixed bus routes struggle on narrow streets, on-demand vans adjust stops dynamically via mobile booking, reducing solo car commutes during morning rush hour.",
    sampleAnswer:
      "Electric on-demand neighborhood shuttles link suburban streets to rail stations dynamically, reducing single-occupant morning car commutes where large buses cannot operate efficiently.",
    answerTimeSec: 480,
  },
  {
    section: "LISTENING",
    category: "Multiple Choice-Choose Multiple Answer",
    title: "Listening MCQ Multiple — Night Sky Conservation",
    prompt: "Which two strategies does the speaker recommend to reduce light pollution?",
    audioScript:
      "Astronomers emphasize that cutting unnecessary glare does not mean turning cities dark. Shielding outdoor streetlamps so light shines strictly downward and switching to warmer amber LED bulbs preserve night visibility while keeping sidewalks safe for pedestrians.",
    options: [
      "Installing downward-shielded fixtures on outdoor streetlamps",
      "Switching from harsh blue-white lamps to warmer amber LEDs",
      "Turning off all hospital emergency lighting after midnight",
      "Building taller concrete walls around suburban highways",
    ],
    correctAnswer: [
      "Installing downward-shielded fixtures on outdoor streetlamps",
      "Switching from harsh blue-white lamps to warmer amber LEDs",
    ],
  },
  {
    section: "LISTENING",
    category: "Fill In The Blanks",
    title: "Listening FIB — Museum Conservation",
    passage:
      "Before restoring a fragile canvas, museum conservators photograph the surface under {{0}} light to uncover hidden sketches and prior repairs. Every cleaning solution is then tested on a tiny {{1}} edge to ensure original {{2}} remain intact for future {{3}}.",
    audioScript:
      "Before restoring a fragile canvas, museum conservators photograph the surface under ultraviolet light to uncover hidden sketches and prior repairs. Every cleaning solution is then tested on a tiny border edge to ensure original pigments remain intact for future generations.",
    correctAnswer: ["ultraviolet", "border", "pigments", "generations"],
  },
  {
    section: "LISTENING",
    category: "Multiple Choice-Choose Single Answer",
    title: "Listening MCQ Single — Acoustic Architecture",
    prompt: "Why did the concert hall engineers install adjustable ceiling panels?",
    audioScript:
      "A chamber quartet requires crisp clarity, whereas a full symphony needs lush reverberation. By raising or lowering motorized wooden canopy panels above the stage, technicians tune the room's decay time in under ten minutes between performances.",
    options: [
      "To tailor reverberation time for ensembles of different sizes",
      "To block daylight from entering the backstage dressing rooms",
      "To circulate cold air directly beneath the orchestra chairs",
      "To project stage lighting onto the balcony railings",
    ],
    correctAnswer: [
      "To tailor reverberation time for ensembles of different sizes",
    ],
  },
  {
    section: "LISTENING",
    category: "Select Missing Word Item",
    title: "Listening Select Missing Word — Soil Sensors",
    prompt: "Select the word or phrase that best completes the speaker's final sentence.",
    audioScript:
      "Instead of watering an entire orchard on a fixed calendar schedule, growers bury wireless moisture probes beside tree roots. Whenever soil hydration drops below the target curve, the irrigation valve opens automatically until the roots receive just enough [BEEP].",
    options: ["water", "sunlight", "machinery", "packaging"],
    correctAnswer: ["water"],
  },
  {
    section: "LISTENING",
    category: "Highlight Incorrect Words",
    title: "Listening HIW — Micro-Robotics Delivery",
    // Display transcript contains 3 intentional mismatches at indices 10, 22, 31
    passage:
      "Scientists hope to build nanoscale robots to deliver medicine to specific organs in our bodies. However supplying energy to these micro-devices so they can complete delicate tasks remains a major hurdle in modern engineering.",
    audioScript:
      "Scientists hope to build nanoscale robots to deliver medicine to specific sites in our bodies. However supplying energy to these micro-devices so they can complete critical tasks remains a major hurdle in medical engineering.",
    // Words differing: index 11 ("organs" vs "sites"), 23 ("delicate" vs "critical"), 30 ("modern" vs "medical")
    correctAnswer: [11, 23, 30],
  },
  {
    section: "LISTENING",
    category: "Write From Dictation",
    title: "Listening WFD — Campus Orientation",
    audioScript: "The library orientation session starts promptly at ten tomorrow morning.",
    sampleAnswer: "The library orientation session starts promptly at ten tomorrow morning.",
  },
];

async function main() {
  console.log("Seeding CorePrep X PostgreSQL database...");

  // Clean slate idempotency
  await prisma.questionAnswer.deleteMany();
  await prisma.testAttempt.deleteMany();
  await prisma.question.deleteMany();
  await prisma.test.deleteMany();
  await prisma.predictionFile.deleteMany();
  await prisma.leaderboardEntry.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.studentReview.deleteMany();
  await prisma.vocabItem.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("Student@123", 10);
  const user = await prisma.user.create({
    data: {
      name: "Aarav Patel",
      email: "student@coreprepx.com",
      passwordHash,
      role: "STUDENT",
      accessExpires: new Date("2026-12-24T04:17:00Z"),
      streakDays: 3,
    },
  });

  // Create 23 Practice Tests + 15 Mock Tests
  const practiceTests = [];
  for (let i = 1; i <= 23; i++) {
    const theme = TEST_THEMES[(i - 1) % TEST_THEMES.length];
    const iconIdx = ((i - 1) % 6) + 1;
    const test = await prisma.test.create({
      data: {
        slug: `practice-test-${i}`,
        title: `Practice Test ${i}`,
        type: TestType.PRACTICE,
        theme,
        iconPath: `/assets/icons/card-${iconIdx}.svg`,
        durationMin: 90,
        description:
          "Targeted PTE Core practice exam with instant AI-style section scoring and question review.",
        sortOrder: i,
      },
    });
    practiceTests.push(test);
  }

  const mockTests = [];
  for (let i = 1; i <= 15; i++) {
    const theme = TEST_THEMES[(i - 1) % TEST_THEMES.length];
    const iconIdx = ((i - 1) % 6) + 1;
    const test = await prisma.test.create({
      data: {
        slug: `mock-test-${i}`,
        title: `Mock Test ${i}`,
        type: TestType.MOCK,
        theme,
        iconPath: `/assets/icons/card-${iconIdx}.svg`,
        durationMin: 120,
        description:
          "Full-length PTE Core exam simulation. Includes Speaking, Writing, Reading, and Listening. Timed under strict exam conditions.",
        sortOrder: 100 + i,
      },
    });
    mockTests.push(test);
  }

  // Attach full question suites to every test
  const allTests = [...practiceTests, ...mockTests];
  const testQuestionsMap = new Map<string, { id: string; section: SkillSection; category: string }[]>();

  for (let tIdx = 0; tIdx < allTests.length; tIdx++) {
    const t = allTests[tIdx];
    const createdForTest: { id: string; section: SkillSection; category: string }[] = [];
    for (let qIdx = 0; qIdx < QUESTION_TEMPLATES.length; qIdx++) {
      const tpl = QUESTION_TEMPLATES[qIdx];
      // Rotate template order slightly per test so tests feel varied while keeping all 19 types
      const q = await prisma.question.create({
        data: {
          testId: t.id,
          section: tpl.section,
          category: tpl.category,
          itemCode: `#${t.slug}-q${qIdx + 1}`,
          title: `${tpl.title} (Set ${tIdx + 1})`,
          prompt: tpl.prompt ?? null,
          passage: tpl.passage ?? null,
          audioScript: tpl.audioScript ?? null,
          imageUrl: tpl.imageUrl ?? null,
          options: (tpl.options as object) ?? undefined,
          correctAnswer: (tpl.correctAnswer as object) ?? undefined,
          sampleAnswer: tpl.sampleAnswer ?? null,
          prepTimeSec: tpl.prepTimeSec ?? null,
          answerTimeSec: tpl.answerTimeSec ?? null,
          isImportantBank: false,
          orderIndex: qIdx + 1,
        },
      });
      createdForTest.push({ id: q.id, section: q.section, category: q.category });
    }
    testQuestionsMap.set(t.id, createdForTest);
  }

  // Seed Important Questions Bank across all 19 submodules (4 questions per submodule)
  for (const sub of IMPORTANT_SUBMODULES) {
    const matchingTemplates = QUESTION_TEMPLATES.filter(
      (tpl) => tpl.category.toLowerCase() === sub.category.toLowerCase()
    );
    const baseTemplates =
      matchingTemplates.length > 0 ? matchingTemplates : [QUESTION_TEMPLATES[0]];

    for (let idx = 1; idx <= 5; idx++) {
      const tpl = baseTemplates[(idx - 1) % baseTemplates.length];
      await prisma.question.create({
        data: {
          testId: null,
          section: sub.module.toUpperCase() as SkillSection,
          category: sub.category,
          itemCode: `#imp-${sub.module.toLowerCase()}-${idx}`,
          title: `${sub.title} - ${idx}`,
          prompt: tpl.prompt ?? null,
          passage: tpl.passage ?? null,
          audioScript: tpl.audioScript ?? null,
          imageUrl: tpl.imageUrl ?? null,
          options: (tpl.options as object) ?? undefined,
          correctAnswer: (tpl.correctAnswer as object) ?? undefined,
          sampleAnswer: tpl.sampleAnswer ?? null,
          prepTimeSec: tpl.prepTimeSec ?? null,
          answerTimeSec: tpl.answerTimeSec ?? null,
          isImportantBank: true,
          submoduleSlug: sub.slug,
          orderIndex: idx,
        },
      });
    }
  }

  // Seed 31 Completed Attempts + 2 In-Progress Attempts matching PTECoreX score dynamics
  const historicalPlans: {
    testIndex: number;
    isMock: boolean;
    sectionScope: string;
    speaking: number;
    writing: number;
    reading: number;
    listening: number;
    daysAgo: number;
  }[] = [
    { testIndex: 0, isMock: false, sectionScope: "SPEAKING", speaking: 54, writing: 10, reading: 10, listening: 10, daysAgo: 28 },
    { testIndex: 1, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 74, listening: 10, daysAgo: 26 },
    { testIndex: 2, isMock: false, sectionScope: "WRITING", speaking: 10, writing: 62, reading: 10, listening: 10, daysAgo: 25 },
    { testIndex: 3, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 82, listening: 10, daysAgo: 24 },
    { testIndex: 4, isMock: false, sectionScope: "LISTENING", speaking: 10, writing: 10, reading: 10, listening: 66, daysAgo: 23 },
    { testIndex: 5, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 78, listening: 10, daysAgo: 22 },
    { testIndex: 6, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 90, listening: 10, daysAgo: 21 },
    { testIndex: 7, isMock: false, sectionScope: "SPEAKING", speaking: 68, writing: 10, reading: 10, listening: 10, daysAgo: 20 },
    { testIndex: 8, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 72, listening: 10, daysAgo: 19 },
    { testIndex: 9, isMock: false, sectionScope: "LISTENING", speaking: 10, writing: 10, reading: 10, listening: 70, daysAgo: 18 },
    { testIndex: 10, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 86, listening: 10, daysAgo: 17 },
    { testIndex: 11, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 90, listening: 10, daysAgo: 16 },
    { testIndex: 12, isMock: false, sectionScope: "WRITING", speaking: 10, writing: 58, reading: 10, listening: 10, daysAgo: 15 },
    { testIndex: 13, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 68, listening: 10, daysAgo: 14 },
    { testIndex: 14, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 74, listening: 10, daysAgo: 13 },
    { testIndex: 15, isMock: false, sectionScope: "LISTENING", speaking: 10, writing: 10, reading: 10, listening: 64, daysAgo: 12 },
    { testIndex: 16, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 80, listening: 10, daysAgo: 11 },
    { testIndex: 17, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 90, listening: 10, daysAgo: 10 },
    { testIndex: 18, isMock: false, sectionScope: "SPEAKING", speaking: 62, writing: 10, reading: 10, listening: 10, daysAgo: 9 },
    { testIndex: 19, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 76, listening: 10, daysAgo: 8 },
    { testIndex: 0, isMock: false, sectionScope: "WRITING", speaking: 10, writing: 66, reading: 10, listening: 10, daysAgo: 7 },
    // Latest 10 completed (includes last 7 for chart + top 5 recent activity)
    { testIndex: 0, isMock: false, sectionScope: "LISTENING", speaking: 10, writing: 10, reading: 10, listening: 74, daysAgo: 6 },
    { testIndex: 0, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 70, listening: 10, daysAgo: 5 },
    { testIndex: 1, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 74, listening: 10, daysAgo: 4 },
    { testIndex: 19, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 64, listening: 10, daysAgo: 4 },
    { testIndex: 20, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 66, listening: 10, daysAgo: 3 },
    { testIndex: 21, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 68, listening: 10, daysAgo: 2 },
    { testIndex: 22, isMock: false, sectionScope: "READING", speaking: 10, writing: 10, reading: 55, listening: 10, daysAgo: 2 },
    { testIndex: 0, isMock: true, sectionScope: "SPEAKING", speaking: 74, writing: 10, reading: 10, listening: 10, daysAgo: 1 },
    { testIndex: 0, isMock: false, sectionScope: "SPEAKING", speaking: 48, writing: 10, reading: 10, listening: 10, daysAgo: 0 },
    { testIndex: 1, isMock: true, sectionScope: "FULL", speaking: 72, writing: 68, reading: 78, listening: 70, daysAgo: 0 },
  ];

  const now = Date.now();
  for (const plan of historicalPlans) {
    const targetTest = plan.isMock
      ? mockTests[plan.testIndex]
      : practiceTests[plan.testIndex];
    const overall = Math.round(
      (plan.speaking + plan.writing + plan.reading + plan.listening) / 4
    );
    const completedAt = new Date(now - plan.daysAgo * 86400_000 - 3600_000);
    const startedAt = new Date(completedAt.getTime() - 1200_000);

    const testQs = testQuestionsMap.get(targetTest.id) ?? [];
    const matchingQs =
      plan.sectionScope === "FULL"
        ? testQs
        : testQs.filter((q) => q.section === plan.sectionScope);

    const attempt = await prisma.testAttempt.create({
      data: {
        userId: user.id,
        testId: targetTest.id,
        sectionScope: plan.sectionScope,
        status: AttemptStatus.COMPLETED,
        overallScore: overall,
        speakingScore: plan.speaking,
        writingScore: plan.writing,
        readingScore: plan.reading,
        listeningScore: plan.listening,
        accuracyPct: Math.round((overall / 90) * 100),
        correctCount: Math.max(1, Math.round(matchingQs.length * 0.65)),
        attemptedCount: matchingQs.length,
        startedAt,
        completedAt,
      },
    });

    // Populate QuestionAnswers for Practice Test 1 & Mock Test 1 & Mock Test 2 so /test/[id]/results is deeply interactive immediately
    if (plan.testIndex <= 1) {
      for (let i = 0; i < matchingQs.length; i++) {
        const q = matchingQs[i];
        const baseScore =
          q.section === "SPEAKING"
            ? plan.speaking
            : q.section === "WRITING"
              ? plan.writing
              : q.section === "READING"
                ? plan.reading
                : plan.listening;
        const itemScore = Math.max(15, Math.min(90, baseScore + (i % 2 === 0 ? 6 : -8)));
        await prisma.questionAnswer.create({
          data: {
            attemptId: attempt.id,
            questionId: q.id,
            responseText:
              q.section === "WRITING"
                ? "Distributed teams rely on clear asynchronous written briefs across time zones while reserving live meetings for complex collaboration."
                : q.section === "SPEAKING"
                  ? "Public libraries serve as vibrant hubs for lifelong learning and community access."
                  : null,
            score: itemScore,
            isCorrect: itemScore >= 50,
            feedback:
              itemScore >= 50
                ? "Good accuracy and task completion aligned with PTE Core scoring criteria."
                : "Needs stronger keyword accuracy and tighter alignment with the prompt.",
            subskills:
              q.section === "SPEAKING"
                ? { content: itemScore, pronunciation: itemScore - 4, fluency: itemScore + 3 }
                : { accuracy: itemScore },
          },
        });
      }
    }
  }

  // 2 In-Progress Attempts
  for (let k = 0; k < 2; k++) {
    await prisma.testAttempt.create({
      data: {
        userId: user.id,
        testId: practiceTests[2 + k].id,
        sectionScope: "READING",
        status: AttemptStatus.IN_PROGRESS,
        overallScore: 10,
        speakingScore: 10,
        writingScore: 10,
        readingScore: 10,
        listeningScore: 10,
        attemptedCount: 3,
      },
    });
  }

  // 8 Prediction Files
  const predictions = [
    { title: "Summarize Spoken Text Pack", category: "Listening", fileSize: 92410, isNew: true },
    { title: "12 High-Frequency Emails", category: "Writing", fileSize: 114280, isNew: true },
    { title: "Describe Images Core Visuals", category: "Speaking", fileSize: 284500, isNew: false },
    { title: "Answer Short Questions Bank", category: "Speaking", fileSize: 84120, isNew: false },
    { title: "Repeat Sentences Audio Guide", category: "Speaking", fileSize: 103450, isNew: false },
    { title: "Listening Fill In The Blanks", category: "Listening", fileSize: 96320, isNew: false },
    { title: "Responding To Situations", category: "Speaking", fileSize: 88900, isNew: false },
    { title: "Write From Dictation Master List", category: "Listening", fileSize: 121400, isNew: true },
  ];
  for (const p of predictions) {
    await prisma.predictionFile.create({
      data: {
        title: p.title,
        category: p.category,
        filePath: `/api/predictions/download?title=${encodeURIComponent(p.title)}`,
        fileSize: p.fileSize,
        isNew: p.isNew,
      },
    });
  }

  // 30 Leaderboard Entries (Original achievers)
  const achievers = [
    ["Rohan Mehta", 90, 88, 89, 90, 90],
    ["Ananya Iyer", 89, 87, 90, 89, 90],
    ["Kabir Malhotra", 89, 90, 88, 89, 88],
    ["Neha Kulkarni", 88, 86, 89, 88, 89],
    ["Vikram Joshi", 87, 85, 88, 87, 88],
    ["Meera Nair", 87, 88, 86, 87, 87],
    ["Devansh Shah", 86, 84, 87, 86, 87],
    ["Priya Deshmukh", 86, 85, 86, 88, 85],
    ["Siddharth Verma", 85, 84, 85, 86, 85],
    ["Ishita Bansal", 85, 83, 86, 85, 86],
    ["Karanvir Gill", 84, 82, 85, 84, 85],
    ["Tanvi Chawla", 84, 84, 83, 85, 84],
    ["Arjun Rao", 83, 82, 84, 83, 83],
    ["Shruti Menon", 83, 81, 84, 82, 85],
    ["Manav Kapoor", 82, 80, 83, 82, 83],
    ["Ritu Saxena", 82, 81, 82, 83, 82],
    ["Nikhil Trivedi", 81, 80, 81, 82, 81],
    ["Pooja Bhatia", 81, 79, 82, 81, 82],
    ["Harsh Vardhan", 80, 79, 80, 81, 80],
    ["Sneha Reddy", 80, 78, 81, 80, 81],
    ["Yashwant Kulkarni", 79, 78, 80, 79, 79],
    ["Divya Sharma", 79, 77, 80, 79, 80],
    ["Pranav Kulkarni", 78, 77, 79, 78, 78],
    ["Komal Arora", 78, 76, 79, 78, 79],
    ["Raghav Gupta", 77, 75, 78, 77, 78],
    ["Aditi Sinha", 77, 76, 77, 78, 77],
    ["Saurabh Mishra", 76, 75, 77, 76, 76],
    ["Nandini Bose", 76, 74, 77, 76, 77],
    ["Varun Chatterjee", 75, 74, 76, 75, 75],
    ["Kavya Krishnan", 75, 73, 76, 75, 76],
  ] as const;

  for (let i = 0; i < achievers.length; i++) {
    const [name, overall, l, r, s, w] = achievers[i];
    await prisma.leaderboardEntry.create({
      data: {
        rank: i + 1,
        studentName: name,
        overallScore: overall,
        listeningScore: l,
        readingScore: r,
        speakingScore: s,
        writingScore: w,
      },
    });
  }

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        title: "New Prediction File Uploaded",
        message: "Summarize Spoken Text Pack (2026 Core Edition) is now available for download.",
        type: NotificationType.PREDICTION,
        isRead: false,
      },
      {
        userId: user.id,
        title: "Write From Dictation Updated",
        message: "15 new high-frequency dictation items were added to Important Questions.",
        type: NotificationType.INFO,
        isRead: false,
      },
      {
        userId: user.id,
        title: "Mock Exam Tip",
        message: "Complete all four sections of Mock Test 2 in one sitting for an accurate 90-scale band score.",
        type: NotificationType.WARNING,
        isRead: true,
      },
    ],
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
