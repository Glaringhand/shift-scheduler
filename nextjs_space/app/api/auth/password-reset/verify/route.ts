
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json({ error: "Token is required" }, { status: 400 });
    }

    // Find user with this token
    const user = await prisma.user.findUnique({
      where: { passwordResetToken: token },
      select: {
        id: true,
        email: true,
        name: true,
        passwordResetExpires: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
    }

    // Check if token has expired
    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      return NextResponse.json({ error: "Token has expired" }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      user: {
        email: user.email,
        name: user.name,
      },
    });

  } catch (error) {
    console.error("Error verifying reset token:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
