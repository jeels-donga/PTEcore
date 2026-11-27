import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const BUILTIN_DICTIONARY: Record<string, { phonetic: string; partOfSpeech: string; meaning: string; example: string }> = {
  bilingual: {
    phonetic: "/baɪˈlɪŋɡwəl/",
    partOfSpeech: "adjective",
    meaning: "Able to speak and understand two languages fluently.",
    example: "Bilingual speakers actively switch between two linguistic systems.",
  },
  cognition: {
    phonetic: "/kɒɡˈnɪʃən/",
    partOfSpeech: "noun",
    meaning: "The mental action or process of acquiring knowledge and understanding through thought and experience.",
    example: "Managing multiple tasks demonstrates the flexibility of human cognition.",
  },
  resilience: {
    phonetic: "/rɪˈzɪliəns/",
    partOfSpeech: "noun",
    meaning: "The capacity to withstand or recover quickly from difficulties.",
    example: "Urban forests strengthen a neighborhood's climate resilience.",
  },
  equitable: {
    phonetic: "/ˈekwɪtəbl/",
    partOfSpeech: "adjective",
    meaning: "Fair and impartial across all groups.",
    example: "Public libraries provide equitable access to digital tools.",
  },
  asynchronous: {
    phonetic: "/eɪˈsɪŋkrənəs/",
    partOfSpeech: "adjective",
    meaning: "Not occurring or operating at the exact same time.",
    example: "Distributed teams rely on structured asynchronous communication.",
  },
};

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const lookup = url.searchParams.get("lookup")?.trim().toLowerCase().replace(/[^a-z'-]/g, "");

  if (lookup) {
    const local = BUILTIN_DICTIONARY[lookup];
    if (local) {
      return NextResponse.json({
        success: true,
        entry: { word: lookup, ...local },
      });
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lookup)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        const first = Array.isArray(data) ? data[0] : null;
        const meaningObj = first?.meanings?.[0];
        const defObj = meaningObj?.definitions?.[0];
        if (defObj?.definition) {
          return NextResponse.json({
            success: true,
            entry: {
              word: first.word ?? lookup,
              phonetic: first.phonetic ?? "",
              partOfSpeech: meaningObj?.partOfSpeech ?? "word",
              meaning: defObj.definition,
              example: defObj.example ?? "",
            },
          });
        }
      }
    } catch {
      // Fallback below
    }

    return NextResponse.json({
      success: true,
      entry: {
        word: lookup,
        phonetic: "",
        partOfSpeech: "vocabulary",
        meaning: `Academic/PTE Core passage term "${lookup}". Review surrounding sentence context for exact usage.`,
        example: "",
      },
    });
  }

  const items = await prisma.vocabItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ success: true, items });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const word = String(body.word ?? "").trim();
    const phonetic = String(body.phonetic ?? "").trim() || null;
    const meaning = String(body.meaning ?? "").trim();
    if (!word || !meaning) {
      return NextResponse.json(
        { error: "Word and meaning are required." },
        { status: 400 }
      );
    }

    const item = await prisma.vocabItem.create({
      data: {
        userId: user.id,
        word,
        phonetic,
        meaning,
      },
    });
    return NextResponse.json({ success: true, item });
  } catch (err) {
    console.error("Vocab POST error:", err);
    return NextResponse.json(
      { error: "Failed to save vocabulary word." },
      { status: 500 }
    );
  }
}
