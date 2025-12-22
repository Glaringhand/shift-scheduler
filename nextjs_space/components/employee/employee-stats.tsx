'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
  Clock,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { getWeekDates, getPayPeriodDates, getMonthWeeks } from '@/lib/utils';

interface EmployeeStatsProps {
  currentDate?: Date;
  viewRange?: 'week' | 'payPeriod' | 'month';
}

export function EmployeeStats({ currentDate = new Date(), viewRange = 'week' }: EmployeeStatsProps) {
  const { data: session } = useSession();
  const [stats, setStats] = useState({
    periodHours: 0,
    upcomingShifts: 0,
    pendingRequests: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const today = new Date();

        // Determine date range based on viewRange and currentDate
        let startDate: Date;
        let endDate: Date;

        if (viewRange === 'month') {
          startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
          endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        } else if (viewRange === 'payPeriod') {
          const dates = getPayPeriodDates(currentDate);
          startDate = dates[0];
          endDate = dates[dates.length - 1];
        } else {
          // Default to week
          const dates = getWeekDates(currentDate);
          startDate = dates[0];
          endDate = dates[6];
        }

        // Fetch shifts for the calculated range
        const [shiftsRes, requestsRes] = await Promise.all([
          fetch(`/api/shifts?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate.toISOString().split('T')[0]}&employeeId=${session?.user?.id}`),
          fetch('/api/time-off?status=PENDING&employeeId=' + session?.user?.id),
        ]);

        const [shiftsData, requestsData] = await Promise.all([
          shiftsRes.json(),
          requestsRes.json(),
        ]);

        const shifts = Array.isArray(shiftsData) ? shiftsData : (shiftsData.shifts || []);

        // Calculate Period Hours (Total hours in the view)
        const periodHours = shifts.reduce((acc: number, shift: any) => acc + (shift.totalHours || 0), 0);

        // Calculate Upcoming Shifts (Shifts in the view that are in the future relative to NOW)
        // User requested: "upcoming shif sould show the rest of the shift based on the day that we are and the view"
        // So we filter shifts in the current view that are >= today.
        const upcomingShifts = shifts.filter((shift: any) => {
          const shiftDate = new Date(shift.date);
          const shiftEnd = new Date(shift.date + 'T' + shift.endTime);
          return shiftEnd > today;
        }).length;

        setStats({
          periodHours,
          upcomingShifts,
          pendingRequests: requestsData.timeOffRequests?.length || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    if (session?.user) {
      fetchStats();
    }
  }, [session, currentDate, viewRange]);

  const getPeriodLabel = () => {
    if (viewRange === 'month') return "This Month's Hours";
    if (viewRange === 'payPeriod') return "Pay Period Hours";
    return "This Week's Hours";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {/* Period Hours */}
      <div className="neu-card p-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
          <Clock className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {getPeriodLabel()}
          </p>
          <p className="text-2xl font-bold text-foreground">
            {loading ? '...' : stats.periodHours.toFixed(1)}
          </p>
        </div>
      </div>

      {/* Upcoming Shifts */}
      <div className="neu-card p-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-500/20 flex items-center justify-center text-green-600 dark:text-green-400">
          <Calendar className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Upcoming Shifts
          </p>
          <p className="text-2xl font-bold text-foreground">
            {loading ? '...' : stats.upcomingShifts}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            In selected view
          </p>
        </div>
      </div>

      {/* Pending Requests */}
      <div className="neu-card p-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-500/20 flex items-center justify-center text-orange-600 dark:text-orange-400">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Pending Requests
          </p>
          <p className="text-2xl font-bold text-foreground">
            {loading ? '...' : stats.pendingRequests}
          </p>
        </div>
      </div>
    </div>
  );
}
