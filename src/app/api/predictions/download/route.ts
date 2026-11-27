import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

function buildMinimalPdf(title: string, lines: string[]): Buffer {
  const escapePdfText = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  const streamOps = [
    "BT",
    "/F1 18 Tf",
    "54 740 Td",
    `(${escapePdfText(title)}) Tj`,
    "/F1 11 Tf",
    "0 -28 Td",
    ...lines.flatMap((line) => [`(${escapePdfText(line)}) Tj`, "0 -18 Td"]),
    "ET",
  ].join("\n");

  const objects: string[] = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(streamOps, "utf8")} >> stream\n${streamOps}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj + "\n";
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const title = url.searchParams.get("title") || "CorePrep X Study Material";
  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const pdfBuffer = buildMinimalPdf(`CorePrep X - ${title}`, [
    "Official PTE Core Preparation Study Pack",
    "Generated dynamically for authorized student download.",
    "",
    "Key Exam Focus Areas:",
    "1. Speaking: Read Aloud, Repeat Sentence, Describe Image, Responding To Situation, Short Answer",
    "2. Writing: Summarize Written Text (25-50 words), Write An Email (80-120 words)",
    "3. Reading: R&W Fill in the Blanks, Re-order Paragraphs, Reading FIB, MCQ",
    "4. Listening: Summarize Spoken Item (20-30 words), Highlight Incorrect Words, Write From Dictation",
    "",
    "Practice Tips:",
    "- Maintain natural pacing and clear pronunciation without long hesitations.",
    "- Keep Summarize Written Text strictly within one single complete sentence.",
    "- Include all three prompt themes in Write An Email with greeting and closing.",
    "- Double-check spelling and grammar in Write From Dictation and Listening FIB.",
  ]);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
