
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    // Allow both ADMIN and MANAGER (Team Lead) to approve/deny requests
    if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'MANAGER')) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { status, adminNotes } = body;

    if (!status || !['APPROVED', 'DENIED'].includes(status.toUpperCase())) {
      return NextResponse.json({
        error: "Status must be either APPROVED or DENIED"
      }, { status: 400 });
    }

    const timeOffRequest = await prisma.timeOffRequest.update({
      where: { id: params.id },
      data: {
        status: status.toUpperCase(),
        adminNotes: adminNotes || null,
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
      },
    });

    return NextResponse.json({ timeOffRequest });
  } catch (error) {
    console.error("Error updating time-off request:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
