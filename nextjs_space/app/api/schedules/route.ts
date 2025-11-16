
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { weekStart, action } = body; // action: 'publish' or 'unpublish'

    if (!weekStart || !action) {
      return NextResponse.json({
        error: "Week start date and action are required"
      }, { status: 400 });
    }

    const startDate = new Date(weekStart);

    if (action === 'publish') {
      // Update all shifts for this week to published
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);

      await prisma.shift.updateMany({
        where: {
          date: {
            gte: startDate,
            lte: endDate,
          },
          status: 'DRAFT',
        },
        data: { status: 'PUBLISHED' },
      });

      // Upsert schedule record
      const schedule = await prisma.schedule.upsert({
        where: { weekStart: startDate },
        update: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedBy: session.user.id,
        },
        create: {
          weekStart: startDate,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedBy: session.user.id,
        },
      });

      return NextResponse.json({ 
        message: "Schedule published successfully",
        schedule 
      });

    } else if (action === 'unpublish') {
      // Update all shifts for this week to draft
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);

      await prisma.shift.updateMany({
        where: {
          date: {
            gte: startDate,
            lte: endDate,
          },
          status: 'PUBLISHED',
        },
        data: { status: 'DRAFT' },
      });

      // Update schedule record
      const schedule = await prisma.schedule.upsert({
        where: { weekStart: startDate },
        update: {
          status: 'DRAFT',
          publishedAt: null,
          publishedBy: null,
        },
        create: {
          weekStart: startDate,
          status: 'DRAFT',
        },
      });

      return NextResponse.json({ 
        message: "Schedule unpublished successfully",
        schedule 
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
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const weekStart = searchParams.get('weekStart');

    if (!weekStart) {
      return NextResponse.json({ error: "Week start date is required" }, { status: 400 });
    }

    const schedule = await prisma.schedule.findUnique({
      where: { weekStart: new Date(weekStart) },
    });

    return NextResponse.json({ 
      schedule: schedule || { 
        weekStart: new Date(weekStart), 
        status: 'DRAFT',
        publishedAt: null,
        publishedBy: null,
      }
    });
  } catch (error) {
    console.error("Error fetching schedule:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
