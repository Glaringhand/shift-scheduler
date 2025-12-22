'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Header } from '@/components/ui/header';
import { WeeklyCalendar } from '@/components/calendar/weekly-calendar';
import { TimeOffRequestModal } from '@/components/employee/time-off-request-modal';
import { TimeOffHistory } from '@/components/employee/time-off-history';
import { EmployeeStats } from '@/components/employee/employee-stats';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Calendar,
  Clock,
  Plus,
  Users,
} from 'lucide-react';

export function EmployeeDashboard() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const initialTab = searchParams?.get('tab') || 'schedule';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [timeOffModal, setTimeOffModal] = useState({ isOpen: false });
  const [showCoworkers, setShowCoworkers] = useState(false);

  // Lifted state from WeeklyCalendar
  const [currentWeek, setCurrentWeek] = useState(() => {
    const today = new Date();
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - today.getDay());
    return sunday;
  });
  const [viewRange, setViewRange] = useState<'week' | 'payPeriod' | 'month'>('week');

  // Update active tab when URL changes
  useEffect(() => {
    if (searchParams?.get('tab')) {
      setActiveTab(searchParams.get('tab') || 'schedule');
    }
  }, [searchParams]);

  const tabs = [
    { id: 'schedule', label: 'My Schedule', icon: Calendar },
    { id: 'time-off', label: 'Time Off', icon: Clock },
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      <Header />

      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Employee Stats */}
        <EmployeeStats
          currentDate={currentWeek}
          viewRange={viewRange}
        />

        {/* Navigation Tabs */}
        <div className="bg-card dark:bg-card/50 rounded-xl shadow-sm border border-border mb-6">
          <div className="border-b border-border">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`${activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                      } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'schedule' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <h2 className="text-lg font-semibold text-foreground">
                    {showCoworkers ? 'Team Schedule' : 'My Work Schedule'}
                  </h2>
                  <div className="flex items-center gap-4 flex-wrap">
                    {/* View Coworkers Toggle */}
                    <div className="flex items-center gap-3 bg-muted px-4 py-2 rounded-lg border border-border">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor="coworkers-toggle" className="text-sm font-medium cursor-pointer text-foreground">
                        View Coworkers
                      </Label>
                      <Switch
                        id="coworkers-toggle"
                        checked={showCoworkers}
                        onCheckedChange={setShowCoworkers}
                      />
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <WeeklyCalendar
                    showCoworkers={showCoworkers}
                    selectedLocationId={session?.user?.locationId}
                    currentWeek={currentWeek}
                    onCurrentWeekChange={setCurrentWeek}
                    viewRange={viewRange}
                    onViewRangeChange={setViewRange}
                  />

                  {/* Floating Action Button for Time Off Request */}
                  <button
                    onClick={() => setTimeOffModal({ isOpen: true })}
                    className="fixed bottom-8 right-8 neu-raised rounded-full p-4 shadow-lg hover:shadow-xl transition-all duration-200 group bg-primary text-white z-50"
                    title="Request Time Off"
                  >
                    <Plus className="w-6 h-6" />
                    <span className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 bg-gray-900 text-white px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      Request Time Off
                    </span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'time-off' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-foreground">
                    Time Off Requests
                  </h2>
                  <button
                    onClick={() => setTimeOffModal({ isOpen: true })}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Request Time Off
                  </button>
                </div>

                <TimeOffHistory />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <TimeOffRequestModal
        isOpen={timeOffModal.isOpen}
        onClose={() => setTimeOffModal({ isOpen: false })}
      />
    </div>
  );
}
