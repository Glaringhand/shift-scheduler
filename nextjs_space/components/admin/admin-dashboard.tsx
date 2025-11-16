
'use client';

import { useState } from 'react';
import { Header } from '@/components/ui/header';
import { WeeklyCalendar } from '@/components/calendar/weekly-calendar';
import { ShiftModal } from '@/components/admin/shift-modal';
import { EmployeeModal } from '@/components/admin/employee-modal';
import { TimeOffRequests } from '@/components/admin/time-off-requests';
import { QuickStats } from '@/components/admin/quick-stats';
import { TemplateManagement } from '@/components/admin/template-management';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  Users, 
  Clock, 
  Plus,
  Filter,
  FileText,
} from 'lucide-react';

interface Shift {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  totalHours: number | null;
  color: string;
  notes: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  employee: {
    id: string;
    name: string | null;
    email: string;
  };
  position: {
    id: string;
    name: string;
    color: string;
  };
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('schedule');
  const [shiftModal, setShiftModal] = useState<{
    isOpen: boolean;
    shift?: Shift;
    date?: Date;
    employeeId?: string;
  }>({ isOpen: false });
  const [employeeModal, setEmployeeModal] = useState({ isOpen: false });
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleShiftCreate = (date: Date, employeeId?: string) => {
    setShiftModal({
      isOpen: true,
      date,
      employeeId,
    });
  };

  const handleShiftEdit = (shift: Shift) => {
    setShiftModal({
      isOpen: true,
      shift,
    });
  };

  const handleShiftDelete = async (shiftId: string) => {
    if (!confirm('Are you sure you want to delete this shift?')) return;

    try {
      const response = await fetch(`/api/shifts/${shiftId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Shift deleted successfully');
        handleRefresh();
      } else {
        toast.error('Error deleting shift');
      }
    } catch (error) {
      toast.error('Error deleting shift');
    }
  };

  const tabs = [
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'templates', label: 'Shift Templates', icon: FileText },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'requests', label: 'Time-off Requests', icon: Clock },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        <QuickStats />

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
                {/* Schedule Actions */}
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-4">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Weekly Schedule
                    </h2>
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-gray-400" />
                      <select
                        value={selectedEmployeeFilter || ''}
                        onChange={(e) => setSelectedEmployeeFilter(e.target.value || null)}
                        className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">All Employees</option>
                        {/* Employee options will be populated from API */}
                      </select>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShiftModal({ isOpen: true })}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Shift
                  </button>
                </div>

                <WeeklyCalendar
                  onShiftCreate={handleShiftCreate}
                  onShiftEdit={handleShiftEdit}
                  onShiftDelete={handleShiftDelete}
                  selectedEmployeeId={selectedEmployeeFilter}
                  refreshTrigger={refreshTrigger}
                />
              </div>
            )}

            {activeTab === 'templates' && (
              <TemplateManagement />
            )}

            {activeTab === 'employees' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Employee Management
                  </h2>
                  <button
                    onClick={() => setEmployeeModal({ isOpen: true })}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Employee
                  </button>
                </div>
                {/* Employee list component will go here */}
                <div className="text-center py-12 text-gray-500">
                  Employee management interface coming soon...
                </div>
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-gray-900">
                  Time-off Requests
                </h2>
                <TimeOffRequests />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <ShiftModal
        isOpen={shiftModal.isOpen}
        onClose={() => setShiftModal({ isOpen: false })}
        shift={shiftModal.shift}
        defaultDate={shiftModal.date}
        defaultEmployeeId={shiftModal.employeeId}
        onSuccess={handleRefresh}
      />

      <EmployeeModal
        isOpen={employeeModal.isOpen}
        onClose={() => setEmployeeModal({ isOpen: false })}
      />
    </div>
  );
}
