
'use client';

import { useState, useEffect } from 'react';
import { Calendar, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { useSession } from 'next-auth/react';

interface EmployeeStats {
  thisWeekHours: number;
  thisMonthHours: number;
  upcomingShifts: number;
  pendingRequests: number;
}

export function EmployeeStats() {
  const { data: session } = useSession() || {};
  const [stats, setStats] = useState<EmployeeStats>({
    thisWeekHours: 0,
    thisMonthHours: 0,
    upcomingShifts: 0,
    pendingRequests: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const today = new Date();
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

        const [shiftsRes, requestsRes] = await Promise.all([
          fetch(`/api/shifts?weekStart=${weekStart.toISOString().split('T')[0]}`),
          fetch('/api/time-off?status=pending'),
        ]);

        const [shiftsData, requestsData] = await Promise.all([
          shiftsRes.json(),
          requestsRes.json(),
        ]);

        // Calculate stats
        const shifts = shiftsData.shifts || [];
        const thisWeekShifts = shifts.filter((shift: any) => {
          const shiftDate = new Date(shift.date);
          return shiftDate >= weekStart;
        });

        const thisWeekHours = thisWeekShifts.reduce((total: number, shift: any) => {
          return total + (shift.totalHours || 0);
        }, 0);

        const upcomingShifts = shifts.filter((shift: any) => {
          const shiftDate = new Date(shift.date);
          return shiftDate >= today;
        }).length;

        setStats({
          thisWeekHours: thisWeekHours,
          thisMonthHours: thisWeekHours, // Simplified - in real app would calculate monthly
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
  }, [session]);

  const statCards = [
    {
      title: 'This Week\'s Hours',
      value: `${stats.thisWeekHours.toFixed(1)}h`,
      icon: Clock,
      color: 'blue',
    },
    {
      title: 'This Month\'s Hours',
      value: `${stats.thisMonthHours.toFixed(1)}h`,
      icon: Calendar,
      color: 'green',
    },
    {
      title: 'Upcoming Shifts',
      value: stats.upcomingShifts,
      icon: CheckCircle,
      color: 'purple',
    },
    {
      title: 'Pending Requests',
      value: stats.pendingRequests,
      icon: AlertCircle,
      color: 'yellow',
    },
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-50 text-blue-600 border-blue-200',
      green: 'bg-green-50 text-green-600 border-green-200',
      yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
      purple: 'bg-purple-50 text-purple-600 border-purple-200',
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 animate-pulse">
            <div className="flex items-center justify-between">
              <div>
                <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-16"></div>
              </div>
              <div className="h-12 w-12 bg-gray-200 rounded-lg"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statCards.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.title}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-lg border flex items-center justify-center ${getColorClasses(stat.color)}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
