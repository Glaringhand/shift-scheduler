
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateShiftHours } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const weekStart = searchParams.get('weekStart');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const employeeId = searchParams.get('employeeId');
    const locationId = searchParams.get('locationId');

    // Try to get session - if no valid session, treat as public request
    const session = await getServerSession(authOptions);

    let whereConditions: any = {};

    // If there's a valid authenticated session, apply role-based filtering
    if (session?.user) {
      // For employees, show published shifts at their location
      // If employeeId is explicitly provided, filter by that employee
      // Otherwise, show all employees at their location (for coworker view)
      if (session.user.role === 'EMPLOYEE') {
        // If employee is viewing their own schedule, show all shifts (including DRAFT)
        // Otherwise (viewing coworkers), only show PUBLISHED
        if (employeeId && employeeId === session.user.id) {
          // No status filter = show all (DRAFT and PUBLISHED)
        } else {
          whereConditions.status = 'PUBLISHED';
        }

        if (session.user.locationId) {
          whereConditions.locationId = session.user.locationId;
        }
        // Only filter by employeeId if explicitly provided
        if (employeeId) {
          whereConditions.employeeId = employeeId;
        }
      }

      // Managers can see their location(s)
      if (session.user.role === 'MANAGER') {
        if (locationId) {
          // TODO: Verify manager has access to this location
          whereConditions.locationId = locationId;
        } else if (session.user.locationId) {
          whereConditions.locationId = session.user.locationId;
        }
        // Managers can filter by specific employee
        if (employeeId) {
          whereConditions.employeeId = employeeId;
        }
      }

      // Admin can filter by employee or location
      if (session.user.role === 'ADMIN') {
        if (employeeId) {
          whereConditions.employeeId = employeeId;
        }
        if (locationId) {
          whereConditions.locationId = locationId;
        }
      }
    } else {
      // No valid session - public request, only show published shifts
      whereConditions.status = 'PUBLISHED';
      if (locationId) {
        whereConditions.locationId = locationId;
      }
    }

    // Filter by date range - support both weekStart and startDate/endDate params
    if (weekStart) {
      const start = new Date(weekStart);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);

      whereConditions.date = {
        gte: start,
        lte: end,
      };
    } else if (startDate && endDate) {
      whereConditions.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    const shifts = await prisma.shift.findMany({
      where: {
        ...whereConditions,
        // Only show shifts for active employees
        employee: {
          isActive: true
        }
      },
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
        locationId: true,
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            employeeNumber: true,
            isActive: true,
            location: {
              select: {
                id: true,
                name: true,
              }
            },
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
        location: {
          select: {
            id: true,
            name: true,
          }
        },
      },
      orderBy: [
        { date: 'asc' },
        { startTime: 'asc' },
      ],
    });

    return NextResponse.json(shifts);
  } catch (error) {
    console.error("Error fetching shifts:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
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
      breakMinutes = 0,
      employeeId,
      positionId,
      locationId,
      notes = null,
      color,
      status = 'DRAFT',
      templateName = null
    } = body;

    if (!date || !startTime || !endTime || !employeeId || !positionId || !locationId) {
      return NextResponse.json({
        error: "Date, start time, end time, employee, position, and location are required"
      }, { status: 400 });
    }

    // For managers, verify they have access to this location
    if (session.user.role === 'MANAGER') {
      // TODO: Add verification that manager has access to this location
      // For now, check if it's their primary location
      if (session.user.locationId && session.user.locationId !== locationId) {
        return NextResponse.json({ error: "Unauthorized for this location" }, { status: 403 });
      }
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
        locationId,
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
