
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const positions = await prisma.position.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        color: true,
        _count: {
          select: {
            shifts: {
              where: {
                date: {
                  gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
                }
              }
            }
          }
        }
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ positions });
  } catch (error) {
    console.error("Error fetching positions:", error);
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
    const { name, description, color = '#3B82F6' } = body;

    if (!name) {
      return NextResponse.json({ error: "Position name is required" }, { status: 400 });
    }

    const position = await prisma.position.create({
      data: {
        name,
        description: description || null,
        color,
      },
    });

    return NextResponse.json({ position });
  } catch (error) {
    console.error("Error creating position:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
