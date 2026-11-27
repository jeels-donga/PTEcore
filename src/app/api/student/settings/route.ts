import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const contentType = req.headers.get("content-type") ?? "";
    let name = "";
    let currentPassword = "";
    let newPassword = "";
    let avatarDataUrl: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      name = String(formData.get("name") ?? "").trim();
      currentPassword = String(formData.get("currentPassword") ?? "");
      newPassword = String(formData.get("newPassword") ?? "");
      const file = formData.get("avatar");
      if (file instanceof File && file.size > 0) {
        if (file.size > 2 * 1024 * 1024) {
          return NextResponse.json(
            { error: "Avatar image must be under 2MB." },
            { status: 400 }
          );
        }
        const bytes = Buffer.from(await file.arrayBuffer());
        avatarDataUrl = `data:${file.type || "image/png"};base64,${bytes.toString("base64")}`;
      }
    } else {
      const body = await req.json();
      name = String(body.name ?? "").trim();
      currentPassword = String(body.currentPassword ?? "");
      newPassword = String(body.newPassword ?? "");
      avatarDataUrl =
        typeof body.avatarUrl === "string" ? body.avatarUrl : undefined;
    }

    if (!name) {
      return NextResponse.json(
        { error: "Full name cannot be empty." },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
    });
    if (!dbUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    let updatedPasswordHash = dbUser.passwordHash;
    if (newPassword.trim().length > 0) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to set a new password." },
          { status: 400 }
        );
      }
      const match = await bcrypt.compare(currentPassword, dbUser.passwordHash);
      if (!match) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      updatedPasswordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        name,
        passwordHash: updatedPasswordHash,
        ...(avatarDataUrl ? { avatarUrl: avatarDataUrl } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
      },
    });

    return NextResponse.json({
      success: true,
      user: updated,
      avatar: updated.avatarUrl,
    });
  } catch (err) {
    console.error("Settings update error:", err);
    return NextResponse.json(
      { error: "Failed to update settings." },
      { status: 500 }
    );
  }
}
