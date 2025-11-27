
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const employeeId = searchParams.get('employeeId');
    const locationId = searchParams.get('locationId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let whereConditions: any = {};

    // For employees, only show their own requests
    if (session.user.role === 'EMPLOYEE') {
      whereConditions.employeeId = session.user.id;
    } else if (session.user.role === 'MANAGER' || session.user.role === 'ADMIN') {
      // Managers and admins can filter by employeeId
      if (employeeId) {
        whereConditions.employeeId = employeeId;
      }
      
      // Filter by location if specified
      if (locationId && locationId !== 'all') {
        whereConditions.employee = {
          locationId: locationId
        };
      }
    }

    if (status) {
      whereConditions.status = status.toUpperCase();
    }

    // Filter by date range if specified
    if (startDate || endDate) {
      whereConditions.AND = [];
      if (startDate) {
        whereConditions.AND.push({
          endDate: {
            gte: new Date(startDate)
          }
        });
      }
      if (endDate) {
        whereConditions.AND.push({
          startDate: {
            lte: new Date(endDate)
          }
        });
      }
    }

    const timeOffRequests = await prisma.timeOffRequest.findMany({
      where: whereConditions,
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ timeOffRequests });
  } catch (error) {
    console.error("Error fetching time-off requests:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { startDate, endDate, reason } = body;

    if (!startDate || !endDate) {
      return NextResponse.json({
        error: "Start date and end date are required"
      }, { status: 400 });
    }

    const request_obj = await prisma.timeOffRequest.create({
      data: {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason: reason || null,
        employeeId: session.user.id,
        status: 'PENDING',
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

    return NextResponse.json({ timeOffRequest: request_obj });
  } catch (error) {
    console.error("Error creating time-off request:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
