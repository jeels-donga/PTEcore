import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Provide name, valid email, and password (6+ characters)." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const expires = new Date();
    expires.setDate(expires.getDate() + 180);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        accessExpires: expires,
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Welcome to CorePrep X",
        message: "Start with Practice Test 1 or Important Questions to benchmark your PTE Core score.",
        type: "INFO",
        isRead: false,
      },
    });

    await setSessionCookie(user.id);
    return NextResponse.json({
      success: true,
      redirect: "/dashboard",
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Registration failed." },
      { status: 500 }
    );
  }
}
