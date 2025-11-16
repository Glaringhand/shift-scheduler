
'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Edit, Trash2, Clock, User } from 'lucide-react';
import { formatDate, getWeekDates, formatTime } from '@/lib/utils';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';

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

interface WeeklyCalendarProps {
  onShiftCreate?: (date: Date, employeeId?: string) => void;
  onShiftEdit?: (shift: Shift) => void;
  onShiftDelete?: (shiftId: string) => void;
  selectedEmployeeId?: string | null;
}

export function WeeklyCalendar({
  onShiftCreate,
  onShiftEdit,
  onShiftDelete,
  selectedEmployeeId
}: WeeklyCalendarProps) {
  const { data: session } = useSession() || {};
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scheduleStatus, setScheduleStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');

  const weekDates = getWeekDates(currentWeek);
  const isAdmin = session?.user?.role === 'ADMIN';

  const fetchShifts = async () => {
    try {
      const sunday = weekDates[0];
      const params = new URLSearchParams({
        weekStart: sunday.toISOString().split('T')[0],
      });

      if (selectedEmployeeId) {
        params.append('employeeId', selectedEmployeeId);
      }

      const response = await fetch(`/api/shifts?${params}`);
      const data = await response.json();

      if (response.ok) {
        setShifts(data.shifts || []);
      } else {
        console.error('Error fetching shifts:', data.error);
      }
    } catch (error) {
      console.error('Error fetching shifts:', error);
    }
  };

  const fetchEmployees = async () => {
    if (!isAdmin) return;

    try {
      const response = await fetch('/api/employees');
      const data = await response.json();

      if (response.ok) {
        setEmployees(data.employees || []);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchScheduleStatus = async () => {
    if (!isAdmin) return;

    try {
      const sunday = weekDates[0];
      const response = await fetch(`/api/schedules?weekStart=${sunday.toISOString().split('T')[0]}`);
      const data = await response.json();

      if (response.ok) {
        setScheduleStatus(data.schedule?.status || 'DRAFT');
      }
    } catch (error) {
      console.error('Error fetching schedule status:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchShifts(),
        fetchEmployees(),
        fetchScheduleStatus(),
      ]);
      setLoading(false);
    };

    loadData();
  }, [currentWeek, selectedEmployeeId, session]);

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newWeek = new Date(currentWeek);
    newWeek.setDate(newWeek.getDate() + (direction === 'prev' ? -7 : 7));
    setCurrentWeek(newWeek);
  };

  const publishSchedule = async (action: 'publish' | 'unpublish') => {
    try {
      const sunday = weekDates[0];
      const response = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekStart: sunday.toISOString().split('T')[0],
          action,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message);
        setScheduleStatus(action === 'publish' ? 'PUBLISHED' : 'DRAFT');
        fetchShifts(); // Refresh shifts to update status
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  const getShiftsForDateAndEmployee = (date: Date, employeeId: string) => {
    const dateStr = date.toISOString().split('T')[0];
    return shifts?.filter(shift => 
      shift.date.split('T')[0] === dateStr && 
      shift.employee.id === employeeId
    ) || [];
  };

  const getEmployeesToShow = () => {
    if (selectedEmployeeId) {
      return employees?.filter(emp => emp.id === selectedEmployeeId) || [];
    }
    
    if (isAdmin) {
      return employees || [];
    }
    
    // For regular employees, show only themselves
    return [{
      id: session?.user?.id,
      name: session?.user?.name,
      email: session?.user?.email,
    }];
  };

  const calculateWeeklyHours = (employeeId: string) => {
    const employeeShifts = shifts?.filter(shift => shift.employee.id === employeeId) || [];
    return employeeShifts?.reduce((total, shift) => total + (shift.totalHours || 0), 0) || 0;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigateWeek('prev')}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            <div className="text-center">
              <h2 className="text-lg font-semibold text-gray-900">
                {formatDate(weekDates[0])} - {formatDate(weekDates[6])}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  scheduleStatus === 'PUBLISHED' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {scheduleStatus}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigateWeek('next')}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {isAdmin && (
            <div className="flex gap-2">
              <button
                onClick={() => publishSchedule(scheduleStatus === 'PUBLISHED' ? 'unpublish' : 'publish')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  scheduleStatus === 'PUBLISHED'
                    ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                    : 'bg-green-100 text-green-800 hover:bg-green-200'
                }`}
              >
                {scheduleStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'} Schedule
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-full">
          {/* Days Header */}
          <div className="grid grid-cols-8 border-b border-gray-200 bg-gray-50">
            <div className="p-4 text-sm font-medium text-gray-900 border-r border-gray-200">
              Employee
            </div>
            {weekDates?.map((date, index) => (
              <div key={index} className="p-4 text-center border-r border-gray-200 last:border-r-0">
                <div className="text-sm font-medium text-gray-900">
                  {date.toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            ))}
          </div>

          {/* Employee Rows */}
          {getEmployeesToShow()?.map((employee) => (
            <div key={employee?.id} className="grid grid-cols-8 border-b border-gray-200 min-h-[120px]">
              {/* Employee Name */}
              <div className="p-4 border-r border-gray-200 bg-gray-50 flex flex-col justify-between">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {employee?.name}
                  </div>
                  <div className="text-xs text-gray-500">
                    {employee?.email}
                  </div>
                </div>
                <div className="text-xs text-gray-600 mt-2">
                  <Clock className="w-3 h-3 inline mr-1" />
                  {calculateWeeklyHours(employee?.id || '')?.toFixed(1)}h
                </div>
              </div>

              {/* Daily Cells */}
              {weekDates?.map((date, dayIndex) => (
                <div
                  key={dayIndex}
                  className="p-2 border-r border-gray-200 last:border-r-0 min-h-[120px] relative group cursor-pointer hover:bg-gray-50"
                  onClick={() => {
                    if (isAdmin && onShiftCreate) {
                      onShiftCreate(date, employee?.id);
                    }
                  }}
                >
                  {/* Add Shift Button (Admin Only) */}
                  {isAdmin && (
                    <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all">
                      <Plus className="w-3 h-3" />
                    </button>
                  )}

                  {/* Shifts for this day and employee */}
                  {getShiftsForDateAndEmployee(date, employee?.id || '')?.map((shift) => (
                    <div
                      key={shift?.id}
                      className="mb-1 p-2 rounded text-white text-xs cursor-pointer hover:shadow-md transition-shadow relative group"
                      style={{ backgroundColor: shift?.color || shift?.position?.color }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isAdmin && onShiftEdit) {
                          onShiftEdit(shift);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium">
                          {formatTime(shift?.startTime || '')} - {formatTime(shift?.endTime || '')}
                        </div>
                        {isAdmin && (
                          <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onShiftEdit) onShiftEdit(shift);
                              }}
                              className="text-white hover:text-gray-200"
                            >
                              <Edit className="w-3 h-3" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onShiftDelete) onShiftDelete(shift?.id);
                              }}
                              className="text-white hover:text-red-200"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="text-xs opacity-90 mt-1">
                        {shift?.position?.name}
                      </div>
                      <div className="text-xs opacity-75">
                        {shift?.totalHours}h
                      </div>
                      {shift?.notes && (
                        <div className="text-xs opacity-75 mt-1 truncate">
                          {shift?.notes}
                        </div>
                      )}
                      <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${
                        shift?.status === 'PUBLISHED' ? 'bg-green-400' : 'bg-yellow-400'
                      }`}></div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}

          {getEmployeesToShow()?.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              <User className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No employees found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
