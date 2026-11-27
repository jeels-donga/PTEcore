import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const text = String(body.text ?? "").trim();
    if (!text) {
      return NextResponse.json({ success: true, matches: [] });
    }

    const matches: { message: string; shortMessage: string; snippet: string }[] = [];

    if (/^[a-z]/.test(text)) {
      matches.push({
        message: "Start your response with a capital letter.",
        shortMessage: "Capitalization",
        snippet: text.slice(0, 24),
      });
    }
    if (!/[.!?]$/.test(text)) {
      matches.push({
        message: "End your response with proper terminal punctuation (period, exclamation, or question mark).",
        shortMessage: "Punctuation",
        snippet: text.slice(-24),
      });
    }
    if (/\s{2,}/.test(text)) {
      matches.push({
        message: "Multiple consecutive spaces detected.",
        shortMessage: "Spacing",
        snippet: "  ",
      });
    }
    if (/\bteh\b/i.test(text)) {
      matches.push({
        message: 'Possible typo: "teh" should likely be "the".',
        shortMessage: "Spelling",
        snippet: "teh",
      });
    }
    if (/\brecieve\b/i.test(text)) {
      matches.push({
        message: 'Spelling check: "recieve" should be "receive".',
        shortMessage: "Spelling",
        snippet: "recieve",
      });
    }
    if (/\bi\b/.test(text)) {
      matches.push({
        message: 'Capitalize the pronoun "I".',
        shortMessage: "Capitalization",
        snippet: " i ",
      });
    }

    return NextResponse.json({
      success: true,
      matches,
      summary:
        matches.length === 0
          ? "No obvious grammar, capitalization, or punctuation issues found."
          : `Found ${matches.length} writing suggestion(s).`,
    });
  } catch {
    return NextResponse.json(
      { error: "Grammar check failed." },
      { status: 500 }
    );
  }
}
