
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

    // For managers, verify they have access to this location (unless "all" - managers probably shouldn't publish ALL unless they own all, but let's restrict 'all' to Admin for safety or check access)
    if (session.user.role === 'MANAGER') {
      if (locationId === 'all') {
        // Simplify: Managers cannot publish "all" global locations unless we check permissions. 
        // For now, allow "all" only if they really mean "all locations I manage".
        // But to prevent complexity, let's restriction 'all' to ADMIN for now.
        return NextResponse.json({ error: "Bulk publish available for Admins only" }, { status: 403 });
      }
      if (session.user.locationId && session.user.locationId !== locationId) {
        return NextResponse.json({ error: "Unauthorized for this location" }, { status: 403 });
      }
    }

    const startDate = new Date(weekStart);
    // Get the full pay period range (14 days, Sunday to Saturday)
    const { periodStartDate, periodEndDate } = getPayPeriodInfo(startDate);

    // Determine target locations
    let targetLocationIds: string[] = [];
    if (locationId === 'all') {
      const allLocations = await prisma.location.findMany({ select: { id: true } });
      targetLocationIds = allLocations.map(l => l.id);
    } else {
      targetLocationIds = [locationId];
    }

    if (action === 'publish') {
      // Update shifts for ALL target locations
      await prisma.shift.updateMany({
        where: {
          locationId: { in: targetLocationIds },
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

      // Create/Update Schedule records for EACH location
      // Using Promise.all for parallel execution
      await Promise.all(targetLocationIds.flatMap(locId => [
        prisma.schedule.upsert({
          where: {
            weekStart_locationId: { weekStart: firstWeekStart, locationId: locId }
          },
          update: { status: 'PUBLISHED', publishedAt: new Date(), publishedBy: session.user.id },
          create: { weekStart: firstWeekStart, locationId: locId, status: 'PUBLISHED', publishedAt: new Date(), publishedBy: session.user.id },
        }),
        prisma.schedule.upsert({
          where: {
            weekStart_locationId: { weekStart: secondWeekStart, locationId: locId }
          },
          update: { status: 'PUBLISHED', publishedAt: new Date(), publishedBy: session.user.id },
          create: { weekStart: secondWeekStart, locationId: locId, status: 'PUBLISHED', publishedAt: new Date(), publishedBy: session.user.id },
        })
      ]));

      return NextResponse.json({
        message: locationId === 'all'
          ? "Schedule published for ALL locations"
          : "Schedule published successfully for entire pay period"
      });

    } else if (action === 'unpublish') {
      // Update shifts
      await prisma.shift.updateMany({
        where: {
          locationId: { in: targetLocationIds },
          date: {
            gte: periodStartDate,
            lte: periodEndDate,
          },
          status: 'PUBLISHED',
        },
        data: { status: 'DRAFT' },
      });

      // Update Schedule records
      const firstWeekStart = new Date(periodStartDate);
      const secondWeekStart = new Date(periodStartDate);
      secondWeekStart.setDate(secondWeekStart.getDate() + 7);

      await Promise.all(targetLocationIds.flatMap(locId => [
        prisma.schedule.upsert({
          where: {
            weekStart_locationId: { weekStart: firstWeekStart, locationId: locId }
          },
          update: { status: 'DRAFT', publishedAt: null, publishedBy: null },
          create: { weekStart: firstWeekStart, locationId: locId, status: 'DRAFT' },
        }),
        prisma.schedule.upsert({
          where: {
            weekStart_locationId: { weekStart: secondWeekStart, locationId: locId }
          },
          update: { status: 'DRAFT', publishedAt: null, publishedBy: null },
          create: { weekStart: secondWeekStart, locationId: locId, status: 'DRAFT' },
        })
      ]));


      return NextResponse.json({
        message: locationId === 'all'
          ? "Schedule unpublished for ALL locations"
          : "Schedule unpublished successfully for entire pay period"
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

      return NextResponse.json(schedule ? [schedule] : []);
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
