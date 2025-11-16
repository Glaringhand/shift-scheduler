
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateShiftHours } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const weekStart = searchParams.get('weekStart');
    const employeeId = searchParams.get('employeeId');

    let whereConditions: any = {};

    // For employees, only show their own published shifts
    if (session.user.role === 'EMPLOYEE') {
      whereConditions.employeeId = session.user.id;
      whereConditions.status = 'PUBLISHED';
    }

    // Admin can filter by employee
    if (session.user.role === 'ADMIN' && employeeId) {
      whereConditions.employeeId = employeeId;
    }

    // Filter by week if specified
    if (weekStart) {
      const startDate = new Date(weekStart);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);
      
      whereConditions.date = {
        gte: startDate,
        lte: endDate,
      };
    }

    const shifts = await prisma.shift.findMany({
      where: whereConditions,
      select: {
        id: true,
        date: true,
        startTime: true,
        endTime: true,
        breakMinutes: true,
        totalHours: true,
        color: true,
        notes: true,
        status: true,
        templateName: true,
        employeeId: true,
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: {
              select: {
                id: true,
                name: true,
                color: true,
              }
            }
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
      orderBy: [
        { date: 'asc' },
        { startTime: 'asc' },
      ],
    });

    return NextResponse.json({ shifts });
  } catch (error) {
    console.error("Error fetching shifts:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      date,
      startTime,
      endTime,
      breakMinutes = 0,
      employeeId,
      positionId,
      notes = null,
      color,
      status = 'DRAFT',
      templateName = null
    } = body;

    if (!date || !startTime || !endTime || !employeeId || !positionId) {
      return NextResponse.json({
        error: "Date, start time, end time, employee, and position are required"
      }, { status: 400 });
    }

    // Calculate total hours
    const totalHours = calculateShiftHours(startTime, endTime, breakMinutes);

    const shift = await prisma.shift.create({
      data: {
        date: new Date(date),
        startTime,
        endTime,
        breakMinutes,
        employeeId,
        positionId,
        notes,
        color: color || '#3B82F6',
        totalHours,
        status: status.toUpperCase(),
        createdById: session.user.id,
        templateName,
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
    console.error("Error creating shift:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
