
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
    const { shiftIds } = body;

    if (!shiftIds || !Array.isArray(shiftIds) || shiftIds.length === 0) {
      return NextResponse.json(
        { error: 'Shift IDs array is required' },
        { status: 400 }
      );
    }

    await prisma.shift.deleteMany({
      where: {
        id: {
          in: shiftIds,
        },
      },
    });

    return NextResponse.json({ 
      message: `Successfully deleted ${shiftIds.length} shifts`,
      count: shiftIds.length
    });
  } catch (error) {
    console.error('Error bulk deleting shifts:', error);
    return NextResponse.json(
      { error: 'Failed to delete shifts' },
      { status: 500 }
    );
  }
}
