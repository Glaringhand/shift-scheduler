
'use client';

import { useState } from 'react';
import { Header } from '@/components/ui/header';
import { WeeklyCalendar } from '@/components/calendar/weekly-calendar';
import { TimeOffRequestModal } from '@/components/employee/time-off-request-modal';
import { TimeOffHistory } from '@/components/employee/time-off-history';
import { EmployeeStats } from '@/components/employee/employee-stats';
import { 
  Calendar, 
  Clock, 
  Plus,
  AlertCircle,
} from 'lucide-react';

export function EmployeeDashboard() {
  const [activeTab, setActiveTab] = useState('schedule');
  const [timeOffModal, setTimeOffModal] = useState({ isOpen: false });

  const tabs = [
    { id: 'schedule', label: 'My Schedule', icon: Calendar },
    { id: 'time-off', label: 'Time Off', icon: Clock },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Employee Stats */}
        <EmployeeStats />

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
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
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    My Work Schedule
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-gray-600 bg-blue-50 px-3 py-2 rounded-lg">
                    <AlertCircle className="w-4 h-4 text-blue-600" />
                    Only published schedules are shown
                  </div>
                </div>

                <WeeklyCalendar />
              </div>
            )}

            {activeTab === 'time-off' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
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
