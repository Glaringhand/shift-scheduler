
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { shiftIds, targetDate } = body;

    if (!shiftIds || !Array.isArray(shiftIds) || shiftIds.length === 0) {
      return NextResponse.json(
        { error: 'Shift IDs array is required' },
        { status: 400 }
      );
    }

    if (!targetDate) {
      return NextResponse.json(
        { error: 'Target date is required' },
        { status: 400 }
      );
    }

    // Fetch the shifts to copy
    const shiftsToCopy = await prisma.shift.findMany({
      where: {
        id: {
          in: shiftIds,
        },
      },
    });

    if (shiftsToCopy.length === 0) {
      return NextResponse.json(
        { error: 'No shifts found to copy' },
        { status: 404 }
      );
    }

    // Calculate week offset to maintain day-of-week positions
    // Find the Sunday (week start) of the original shifts
    const firstShiftDate = new Date(shiftsToCopy[0].date);
    const originalWeekStart = new Date(firstShiftDate);
    originalWeekStart.setDate(firstShiftDate.getDate() - firstShiftDate.getDay());
    originalWeekStart.setHours(0, 0, 0, 0);

    // Parse target week start
    const targetWeekStart = new Date(targetDate);
    const dayOfWeekInTarget = targetWeekStart.getDay();
    
    // Adjust to get the Sunday of the target week
    const targetSunday = new Date(targetWeekStart);
    targetSunday.setDate(targetWeekStart.getDate() - dayOfWeekInTarget);
    targetSunday.setHours(0, 0, 0, 0);

    // Calculate the week offset in days
    const weekOffset = Math.floor(
      (targetSunday.getTime() - originalWeekStart.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Create new shifts with updated dates, maintaining day-of-week
    const newShifts = shiftsToCopy.map((shift) => {
      const originalDate = new Date(shift.date);
      const newDate = new Date(originalDate);
      newDate.setDate(originalDate.getDate() + weekOffset);

      return {
        date: newDate,
        startTime: shift.startTime,
        endTime: shift.endTime,
        breakMinutes: shift.breakMinutes,
        notes: shift.notes,
        color: shift.color,
        totalHours: shift.totalHours,
        status: shift.status,
        employeeId: shift.employeeId,
        positionId: shift.positionId,
        locationId: shift.locationId,
        templateName: shift.templateName,
        createdById: session.user.id,
      };
    });

    await prisma.shift.createMany({
      data: newShifts,
    });

    return NextResponse.json({ 
      message: `Successfully copied ${newShifts.length} shifts`,
      count: newShifts.length
    });
  } catch (error) {
    console.error('Error bulk copying shifts:', error);
    return NextResponse.json(
      { error: 'Failed to copy shifts' },
      { status: 500 }
    );
  }
}
