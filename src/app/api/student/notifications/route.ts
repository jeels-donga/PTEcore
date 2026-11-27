import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const notifications = await prisma.notification.findMany({
    where: {
      OR: [{ userId: user.id }, { userId: null }],
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({
    success: true,
    notifications: notifications.map((n) => ({
      id: n.id,
      user_id: n.userId,
      title: n.title,
      message: n.message,
      type: n.type.toLowerCase(),
      is_read: n.isRead ? 1 : 0,
      created_at: n.createdAt.toISOString(),
    })),
  });
}

export async function PATCH() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.notification.updateMany({
    where: {
      isRead: false,
      OR: [{ userId: user.id }, { userId: null }],
    },
    data: { isRead: true },
  });

  return NextResponse.json({ success: true });
}
