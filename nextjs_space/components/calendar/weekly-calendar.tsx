
'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Edit, Trash2, Clock, User } from 'lucide-react';
import { formatDate, getWeekDates, formatTime, getPayPeriodWeekLabel } from '@/lib/utils';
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
  templateName: string | null;
  employee: {
    id: string;
    name: string | null;
    email: string;
    position?: {
      id: string;
      name: string;
      color: string;
    };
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
  refreshTrigger?: number;
}

export function WeeklyCalendar({
  onShiftCreate,
  onShiftEdit,
  onShiftDelete,
  selectedEmployeeId,
  refreshTrigger
}: WeeklyCalendarProps) {
  const { data: session } = useSession() || {};
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scheduleStatus, setScheduleStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [selectedShifts, setSelectedShifts] = useState<Set<string>>(new Set());
  const [draggedShift, setDraggedShift] = useState<Shift | null>(null);
  const [bulkActionMode, setBulkActionMode] = useState(false);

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
  }, [currentWeek, selectedEmployeeId, session, refreshTrigger]);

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

  const toggleShiftSelection = (shiftId: string) => {
    const newSelection = new Set(selectedShifts);
    if (newSelection.has(shiftId)) {
      newSelection.delete(shiftId);
    } else {
      newSelection.add(shiftId);
    }
    setSelectedShifts(newSelection);
  };

  const selectAllShifts = () => {
    if (selectedShifts.size === shifts.length) {
      setSelectedShifts(new Set());
    } else {
      setSelectedShifts(new Set(shifts.map(s => s.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedShifts.size === 0) {
      toast.error('No shifts selected');
      return;
    }

    if (!confirm(`Are you sure you want to delete ${selectedShifts.size} selected shift(s)?`)) {
      return;
    }

    try {
      const response = await fetch('/api/shifts/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shiftIds: Array.from(selectedShifts) }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message);
        setSelectedShifts(new Set());
        setBulkActionMode(false);
        fetchShifts();
      } else {
        toast.error(data.error || 'Failed to delete shifts');
      }
    } catch (error) {
      toast.error('Failed to delete shifts');
    }
  };

  const handleBulkCopy = async () => {
    if (selectedShifts.size === 0) {
      toast.error('No shifts selected');
      return;
    }

    const daysToAdd = prompt('How many days ahead should the shifts be copied? (e.g., 7 for next week)');
    
    if (!daysToAdd || isNaN(parseInt(daysToAdd))) {
      return;
    }

    const firstShift = shifts.find(s => selectedShifts.has(s.id));
    if (!firstShift) return;

    const originalDate = new Date(firstShift.date);
    const targetDate = new Date(originalDate);
    targetDate.setDate(originalDate.getDate() + parseInt(daysToAdd));

    try {
      const response = await fetch('/api/shifts/bulk-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          shiftIds: Array.from(selectedShifts),
          targetDate: targetDate.toISOString().split('T')[0]
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message);
        setSelectedShifts(new Set());
        setBulkActionMode(false);
        fetchShifts();
      } else {
        toast.error(data.error || 'Failed to copy shifts');
      }
    } catch (error) {
      toast.error('Failed to copy shifts');
    }
  };

  const handleDragStart = (e: React.DragEvent, shift: Shift) => {
    e.dataTransfer.effectAllowed = 'copy';
    setDraggedShift(shift);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = async (e: React.DragEvent, targetDate: Date, targetEmployeeId: string) => {
    e.preventDefault();
    
    if (!draggedShift) return;

    // Don't copy if dropped on same date and employee
    const targetDateStr = targetDate.toISOString().split('T')[0];
    const originalDateStr = draggedShift.date.split('T')[0];
    
    if (targetDateStr === originalDateStr && targetEmployeeId === draggedShift.employee.id) {
      setDraggedShift(null);
      return;
    }

    try {
      const response = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: targetDateStr,
          startTime: draggedShift.startTime,
          endTime: draggedShift.endTime,
          breakMinutes: draggedShift.breakMinutes,
          employeeId: targetEmployeeId,
          positionId: draggedShift.position.id,
          notes: draggedShift.notes,
          color: draggedShift.color,
          status: draggedShift.status,
        }),
      });

      if (response.ok) {
        toast.success('Shift copied successfully');
        fetchShifts();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to copy shift');
      }
    } catch (error) {
      toast.error('Failed to copy shift');
    } finally {
      setDraggedShift(null);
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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="neu-card overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigateWeek('prev')}
              className="neu-button p-2.5 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            <div className="text-center">
              <h2 className="text-lg font-semibold text-foreground">
                {formatDate(weekDates[0])} - {formatDate(weekDates[6])}
              </h2>
              <div className="flex items-center gap-2 mt-2 justify-center">
                <span className="neu-badge text-xs font-medium text-primary">
                  {getPayPeriodWeekLabel(weekDates[0])}
                </span>
                <span className={`neu-badge text-xs font-medium ${
                  scheduleStatus === 'PUBLISHED' 
                    ? 'text-green-700' 
                    : 'text-yellow-700'
                }`}>
                  {scheduleStatus}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigateWeek('next')}
              className="neu-button p-2.5 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {isAdmin && (
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => {
                  setBulkActionMode(!bulkActionMode);
                  setSelectedShifts(new Set());
                }}
                className={`neu-button px-4 py-2 text-sm font-medium transition-all ${
                  bulkActionMode
                    ? 'text-primary'
                    : 'text-foreground'
                }`}
              >
                {bulkActionMode ? 'Exit Selection Mode' : 'Select Multiple'}
              </button>
              
              {bulkActionMode && (
                <>
                  <button
                    onClick={selectAllShifts}
                    className="neu-button px-4 py-2 text-sm font-medium text-foreground"
                  >
                    {selectedShifts.size === shifts.length ? 'Deselect All' : `Select All (${shifts.length})`}
                  </button>
                  <button
                    onClick={handleBulkCopy}
                    disabled={selectedShifts.size === 0}
                    className="neu-button px-4 py-2 text-sm font-medium text-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Copy ({selectedShifts.size})
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    disabled={selectedShifts.size === 0}
                    className="neu-button px-4 py-2 text-sm font-medium text-destructive disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Delete ({selectedShifts.size})
                  </button>
                </>
              )}
              
              {!bulkActionMode && (
                <button
                  onClick={() => publishSchedule(scheduleStatus === 'PUBLISHED' ? 'unpublish' : 'publish')}
                  className={`neu-button px-4 py-2 text-sm font-medium ${
                    scheduleStatus === 'PUBLISHED'
                      ? 'text-yellow-700'
                      : 'text-green-700'
                  }`}
                >
                  {scheduleStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'} Schedule
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto neu-scrollbar">
        <div className="min-w-full">
          {/* Days Header */}
          <div className="grid border-b border-border/50" style={{ gridTemplateColumns: '280px repeat(7, 1fr)' }}>
            <div className="p-4 text-base font-semibold text-foreground border-r border-border/50 neu-pressed">
              Employee
            </div>
            {weekDates?.map((date, index) => (
              <div key={index} className="p-4 text-center border-r border-border/50 last:border-r-0 neu-pressed">
                <div className="text-sm font-semibold text-foreground">
                  {date.toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            ))}
          </div>

          {/* Employee Rows */}
          {getEmployeesToShow()?.map((employee) => (
            <div key={employee?.id} className="grid border-b border-border/50 min-h-[100px]" style={{ gridTemplateColumns: '280px repeat(7, 1fr)' }}>
              {/* Employee Name Box - More Rectangular */}
              <div className="p-4 border-r border-border/50 neu-pressed flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-base font-semibold text-foreground truncate">
                    {employee?.name}
                  </div>
                  <div className="text-xs text-muted-foreground truncate mt-1">
                    {employee?.email}
                  </div>
                  {employee?.position && (
                    <div className="text-xs truncate mt-1 flex items-center gap-1">
                      <span
                        className="inline-block w-2 h-2 rounded-full"
                        style={{ backgroundColor: employee.position.color }}
                      />
                      <span style={{ color: employee.position.color }} className="font-medium">
                        {employee.position.name}
                      </span>
                    </div>
                  )}
                </div>
                <div className="neu-badge text-xs text-primary inline-flex items-center px-2.5 py-1 shrink-0">
                  <Clock className="w-3 h-3 inline mr-1" />
                  {calculateWeeklyHours(employee?.id || '')?.toFixed(1)}h
                </div>
              </div>

              {/* Daily Cells */}
              {weekDates?.map((date, dayIndex) => (
                <div
                  key={dayIndex}
                  className="p-2 border-r border-border/50 last:border-r-0 min-h-[100px] relative group cursor-pointer neu-calendar-cell hover:shadow-inner transition-all"
                  onClick={() => {
                    if (isAdmin && onShiftCreate && !bulkActionMode) {
                      onShiftCreate(date, employee?.id);
                    }
                  }}
                  onDragOver={isAdmin ? handleDragOver : undefined}
                  onDrop={isAdmin ? (e) => handleDrop(e, date, employee?.id || '') : undefined}
                >
                  {/* Add Shift Button (Admin Only) */}
                  {isAdmin && (
                    <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 neu-button p-1.5 text-muted-foreground hover:text-primary transition-all">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Shifts for this day and employee - Wide Rectangular Cards */}
                  {getShiftsForDateAndEmployee(date, employee?.id || '')?.map((shift) => (
                    <div
                      key={shift?.id}
                      draggable={isAdmin && !bulkActionMode}
                      onDragStart={(e) => isAdmin && !bulkActionMode && handleDragStart(e, shift)}
                      className={`mb-2 px-4 py-3 text-white cursor-pointer relative group/shift neu-shift-card ${
                        selectedShifts.has(shift?.id) ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
                      }`}
                      style={{ 
                        background: `linear-gradient(135deg, ${shift?.color || shift?.position?.color} 0%, ${shift?.color || shift?.position?.color}dd 100%)`,
                        minHeight: '56px'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (bulkActionMode && isAdmin) {
                          toggleShiftSelection(shift?.id);
                        } else if (isAdmin && onShiftEdit) {
                          onShiftEdit(shift);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1">
                          {bulkActionMode && isAdmin && (
                            <input
                              type="checkbox"
                              checked={selectedShifts.has(shift?.id)}
                              onChange={() => toggleShiftSelection(shift?.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="w-3.5 h-3.5 rounded"
                            />
                          )}
                          <div className="flex items-center gap-3 flex-1">
                            <div className="font-semibold text-sm">
                              {formatTime(shift?.startTime || '')} - {formatTime(shift?.endTime || '')}
                            </div>
                            <div className="text-xs opacity-90 font-medium">
                              {shift?.templateName || 'Manually Mod Shift'}
                            </div>
                            <div className="text-xs opacity-90 font-medium ml-auto">
                              {shift?.totalHours}h
                            </div>
                          </div>
                        </div>
                        {isAdmin && !bulkActionMode && (
                          <div className="opacity-0 group-hover/shift:opacity-100 flex gap-1.5 transition-opacity shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onShiftEdit) onShiftEdit(shift);
                              }}
                              className="text-white/90 hover:text-white p-1 hover:bg-white/20 rounded transition-colors"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onShiftDelete) onShiftDelete(shift?.id);
                              }}
                              className="text-white/90 hover:text-red-200 p-1 hover:bg-white/20 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      {shift?.notes && (
                        <div className="text-xs opacity-75 mt-1.5 truncate pl-0.5">
                          {shift?.notes}
                        </div>
                      )}
                      <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full shadow-md ${
                        shift?.status === 'PUBLISHED' ? 'bg-green-400' : 'bg-yellow-400'
                      }`}></div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}

          {getEmployeesToShow()?.length === 0 && (
            <div className="p-8 text-center text-muted-foreground">
              <div className="neu-flat p-6 inline-block">
                <User className="w-12 h-12 mx-auto mb-4 text-muted" />
                <p>No employees found</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
