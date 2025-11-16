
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

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, email, phone, positionId, isActive } = body;

    const employee = await prisma.user.update({
      where: { id: params.id, role: 'EMPLOYEE' },
      data: {
        name,
        email,
        phone,
        positionId,
        isActive,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        positionId: true,
        position: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        isActive: true,
        updatedAt: true,
      }
    });

    return NextResponse.json({ employee });
  } catch (error) {
    console.error("Error updating employee:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Soft delete by deactivating instead of hard delete to preserve shift history
    await prisma.user.update({
      where: { id: params.id, role: 'EMPLOYEE' },
      data: { isActive: false }
    });

    return NextResponse.json({ message: "Employee deactivated successfully" });
  } catch (error) {
    console.error("Error deactivating employee:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
