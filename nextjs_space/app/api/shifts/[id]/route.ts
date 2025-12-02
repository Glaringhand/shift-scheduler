
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateShiftHours } from "@/lib/utils";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'MANAGER')) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      date,
      startTime,
      endTime,
      breakMinutes,
      employeeId,
      positionId,
      notes,
      color,
      status,
      templateName
    } = body;

    // For managers, verify the shift belongs to their location
    if (session.user.role === 'MANAGER') {
      const existingShift = await prisma.shift.findUnique({
        where: { id: params.id },
        select: { locationId: true }
      });

      if (!existingShift || existingShift.locationId !== session.user.locationId) {
        return NextResponse.json({ error: "You can only edit shifts in your location" }, { status: 403 });
      }
    }

    // Calculate total hours
    const totalHours = calculateShiftHours(startTime, endTime, breakMinutes);

    const shift = await prisma.shift.update({
      where: { id: params.id },
      data: {
        date: date ? new Date(date) : undefined,
        startTime,
        endTime,
        breakMinutes,
        employeeId,
        positionId,
        notes,
        color,
        totalHours,
        status: status ? status.toUpperCase() : undefined,
        templateName: templateName !== undefined ? templateName : undefined,
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        position: {
          select: {
            id: true,
            name: true,
            color: true,
          }
        },
      },
    });

    return NextResponse.json({ shift });
  } catch (error) {
    console.error("Error updating shift:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'MANAGER')) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // For managers, verify the shift belongs to their location
    if (session.user.role === 'MANAGER') {
      const existingShift = await prisma.shift.findUnique({
        where: { id: params.id },
        select: { locationId: true }
      });

      if (!existingShift || existingShift.locationId !== session.user.locationId) {
        return NextResponse.json({ error: "You can only delete shifts in your location" }, { status: 403 });
      }
    }

    await prisma.shift.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ message: "Shift deleted successfully" });
  } catch (error) {
    console.error("Error deleting shift:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
