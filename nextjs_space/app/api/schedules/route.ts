
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPayPeriodInfo, PAY_PERIOD_LENGTH_DAYS } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'MANAGER')) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { weekStart, locationId, action } = body; // action: 'publish' or 'unpublish'

    if (!weekStart || !locationId || !action) {
      return NextResponse.json({
        error: "Week start date, location, and action are required"
      }, { status: 400 });
    }

    // For managers, verify they have access to this location
    if (session.user.role === 'MANAGER') {
      if (session.user.locationId && session.user.locationId !== locationId) {
        return NextResponse.json({ error: "Unauthorized for this location" }, { status: 403 });
      }
    }

    const startDate = new Date(weekStart);

    if (action === 'publish') {
      // Get the full pay period range (14 days, Sunday to Saturday)
      const { periodStartDate, periodEndDate } = getPayPeriodInfo(startDate);

      // Update all shifts for this PAY PERIOD and location to published
      await prisma.shift.updateMany({
        where: {
          locationId,
          date: {
            gte: periodStartDate,
            lte: periodEndDate,
          },
          status: 'DRAFT',
        },
        data: { status: 'PUBLISHED' },
      });

      // Calculate both week start dates for the pay period
      const firstWeekStart = new Date(periodStartDate);
      const secondWeekStart = new Date(periodStartDate);
      secondWeekStart.setDate(secondWeekStart.getDate() + 7);

      // Upsert schedule records for BOTH weeks in the pay period
      const schedule1 = await prisma.schedule.upsert({
        where: { 
          weekStart_locationId: {
            weekStart: firstWeekStart,
            locationId
          }
        },
        update: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedBy: session.user.id,
        },
        create: {
          weekStart: firstWeekStart,
          locationId,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedBy: session.user.id,
        },
      });

      const schedule2 = await prisma.schedule.upsert({
        where: { 
          weekStart_locationId: {
            weekStart: secondWeekStart,
            locationId
          }
        },
        update: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedBy: session.user.id,
        },
        create: {
          weekStart: secondWeekStart,
          locationId,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedBy: session.user.id,
        },
      });

      return NextResponse.json({ 
        message: "Schedule published successfully for entire pay period",
        schedules: [schedule1, schedule2]
      });

    } else if (action === 'unpublish') {
      // Get the full pay period range (14 days, Sunday to Saturday)
      const { periodStartDate, periodEndDate } = getPayPeriodInfo(startDate);

      // Update all shifts for this PAY PERIOD and location to draft
      await prisma.shift.updateMany({
        where: {
          locationId,
          date: {
            gte: periodStartDate,
            lte: periodEndDate,
          },
          status: 'PUBLISHED',
        },
        data: { status: 'DRAFT' },
      });

      // Calculate both week start dates for the pay period
      const firstWeekStart = new Date(periodStartDate);
      const secondWeekStart = new Date(periodStartDate);
      secondWeekStart.setDate(secondWeekStart.getDate() + 7);

      // Update schedule records for BOTH weeks in the pay period
      const schedule1 = await prisma.schedule.upsert({
        where: { 
          weekStart_locationId: {
            weekStart: firstWeekStart,
            locationId
          }
        },
        update: {
          status: 'DRAFT',
          publishedAt: null,
          publishedBy: null,
        },
        create: {
          weekStart: firstWeekStart,
          locationId,
          status: 'DRAFT',
        },
      });

      const schedule2 = await prisma.schedule.upsert({
        where: { 
          weekStart_locationId: {
            weekStart: secondWeekStart,
            locationId
          }
        },
        update: {
          status: 'DRAFT',
          publishedAt: null,
          publishedBy: null,
        },
        create: {
          weekStart: secondWeekStart,
          locationId,
          status: 'DRAFT',
        },
      });

      return NextResponse.json({ 
        message: "Schedule unpublished successfully for entire pay period",
        schedules: [schedule1, schedule2]
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  } catch (error) {
    console.error("Error managing schedule:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const weekStart = searchParams.get('weekStart');
    const locationId = searchParams.get('locationId');

    // Check if this is a public request (for public schedule view)
    const isPublicRequest = !request.headers.get('cookie')?.includes('next-auth');

    // If not public, require session
    if (!isPublicRequest) {
      const session = await getServerSession(authOptions);
      if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    // If weekStart and locationId are provided, return specific schedule
    if (weekStart && locationId) {
      const schedule = await prisma.schedule.findUnique({
        where: { 
          weekStart_locationId: {
            weekStart: new Date(weekStart),
            locationId
          }
        },
        include: {
          location: {
            select: {
              id: true,
              name: true,
            }
          }
        }
      });

      return NextResponse.json( schedule ? [schedule] : [] );
    }

    // Otherwise, return all schedules (with optional filters)
    const whereConditions: any = {};
    
    if (weekStart) {
      whereConditions.weekStart = new Date(weekStart);
    }
    
    if (locationId) {
      whereConditions.locationId = locationId;
    }

    const schedules = await prisma.schedule.findMany({
      where: whereConditions,
      include: {
        location: {
          select: {
            id: true,
            name: true,
          }
        }
      },
      orderBy: [
        { weekStart: 'desc' },
        { location: { name: 'asc' } }
      ]
    });

    return NextResponse.json(schedules);
  } catch (error) {
    console.error("Error fetching schedule:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
