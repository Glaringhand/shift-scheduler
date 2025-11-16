
'use client';

import { useState, useEffect } from 'react';
import { Users, Calendar, Clock, CheckCircle } from 'lucide-react';

interface Stats {
  totalEmployees: number;
  totalShifts: number;
  pendingRequests: number;
  publishedSchedules: number;
}

export function QuickStats() {
  const [stats, setStats] = useState<Stats>({
    totalEmployees: 0,
    totalShifts: 0,
    pendingRequests: 0,
    publishedSchedules: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [employeesRes, shiftsRes, requestsRes] = await Promise.all([
          fetch('/api/employees'),
          fetch('/api/shifts'),
          fetch('/api/time-off?status=pending'),
        ]);

        const [employeesData, shiftsData, requestsData] = await Promise.all([
          employeesRes.json(),
          shiftsRes.json(),
          requestsRes.json(),
        ]);

        setStats({
          totalEmployees: employeesData?.employees?.length || 0,
          totalShifts: shiftsData?.shifts?.length || 0,
          pendingRequests: requestsData?.timeOffRequests?.length || 0,
          publishedSchedules: shiftsData?.shifts?.filter((s: any) => s?.status === 'PUBLISHED')?.length || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Total Employees',
      value: stats.totalEmployees,
      icon: Users,
      color: 'blue',
    },
    {
      title: 'This Week\'s Shifts',
      value: stats.totalShifts,
      icon: Calendar,
      color: 'green',
    },
    {
      title: 'Pending Requests',
      value: stats.pendingRequests,
      icon: Clock,
      color: 'yellow',
    },
    {
      title: 'Published Shifts',
      value: stats.publishedSchedules,
      icon: CheckCircle,
      color: 'purple',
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
