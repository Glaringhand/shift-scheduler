
'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus, Edit, Trash2, Clock, User, Calendar as CalendarIcon, Copy, MapPin } from 'lucide-react';
import { formatDate, getWeekDates, formatTime, getPayPeriodWeekLabel, getPayPeriodDates, getMonthWeeks } from '@/lib/utils';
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
  selectedLocationId?: string | null;
  refreshTrigger?: number;
  showCoworkers?: boolean; // For employees: show all coworkers' shifts at their location
  currentWeek?: Date;
  onCurrentWeekChange?: (date: Date) => void;
  viewRange?: 'week' | 'payPeriod' | 'month';
  onViewRangeChange?: (range: 'week' | 'payPeriod' | 'month') => void;
}

export function WeeklyCalendar({
  onShiftCreate,
  onShiftEdit,
  onShiftDelete,
  selectedEmployeeId,
  selectedLocationId,
  refreshTrigger,
  showCoworkers = false,
  currentWeek: propCurrentWeek,
  onCurrentWeekChange,
  viewRange: propViewRange,
  onViewRangeChange
}: WeeklyCalendarProps) {
  const { data: session } = useSession() || {};

  // Initialize with Sunday of current week
  const [internalCurrentWeek, setInternalCurrentWeek] = useState(() => {
    const today = new Date();
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - today.getDay());
    return sunday;
  });

  const currentWeek = propCurrentWeek ?? internalCurrentWeek;

  const setCurrentWeek = (date: Date) => {
    if (onCurrentWeekChange) {
      onCurrentWeekChange(date);
    }
    setInternalCurrentWeek(date);
  };

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scheduleStatus, setScheduleStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [selectedShifts, setSelectedShifts] = useState<Set<string>>(new Set());
  const [draggedShift, setDraggedShift] = useState<Shift | null>(null);
  const [bulkActionMode, setBulkActionMode] = useState(false);
  const [unassignedShifts, setUnassignedShifts] = useState<Shift[]>([]);
  const [availableShifts, setAvailableShifts] = useState<Shift[]>([]);
  const [timeOffRequests, setTimeOffRequests] = useState<any[]>([]);
  const [showWeekPicker, setShowWeekPicker] = useState(false);
  const [showCopyWeekPicker, setShowCopyWeekPicker] = useState(false);
  const [internalViewRange, setInternalViewRange] = useState<'week' | 'payPeriod' | 'month'>('week');

  const viewRange = propViewRange ?? internalViewRange;

  const setViewRange = (range: 'week' | 'payPeriod' | 'month') => {
    if (onViewRangeChange) {
      onViewRangeChange(range);
    }
    setInternalViewRange(range);
  };
  const weekPickerRef = useRef<HTMLDivElement>(null);
  const copyPickerRef = useRef<HTMLDivElement>(null);

  const isAdmin = session?.user?.role === 'ADMIN';
  const isManager = session?.user?.role === 'MANAGER';
  const canManageSchedules = isAdmin || isManager;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Calculate dates based on view range
  const getDatesToShow = (): Date[] => {
    if (viewRange === 'week') {
      return getWeekDates(currentWeek);
    } else if (viewRange === 'payPeriod') {
      // Always get the pay period that includes currentWeek
      const dates = getPayPeriodDates(currentWeek);
      // Verify the first date is a Sunday (pay period always starts on Sunday)
      if (dates.length > 0 && dates[0].getDay() !== 0) {
        console.error('Pay period does not start on Sunday!', dates[0]);
      }
      return dates;
    } else if (viewRange === 'month') {
      const weeks = getMonthWeeks(currentWeek);
      return weeks.flat(); // Flatten all weeks into single array
    }
    return getWeekDates(currentWeek);
  };

  const datesToShow = getDatesToShow();
  const weekDates = getWeekDates(currentWeek); // Keep for navigation reference

  const calculateTotalHours = (employeeId: string) => {
    // Only calculate for the current shifts in view
    const employeeShifts = shifts?.filter(shift => shift.employee.id === employeeId) || [];
    return employeeShifts?.reduce((total, shift) => total + (shift.totalHours || 0), 0) || 0;
  };

  const fetchShifts = async () => {
    // Determine the location to fetch shifts for
    // For admins: use selectedLocationId
    // For employees: use selectedLocationId if provided, otherwise their own locationId
    const locationToFetch = canManageSchedules ? selectedLocationId : (selectedLocationId || session?.user?.locationId);

    if (!locationToFetch) return;

    try {
      // Fetch shifts for the entire date range
      const startDate = datesToShow[0];
      const endDate = datesToShow[datesToShow.length - 1];

      const params = new URLSearchParams({
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      });

      // Only add locationId if it's not "all"
      if (locationToFetch !== 'all') {
        params.append('locationId', locationToFetch);
      }

      // If showing coworkers, don't filter by employeeId (show all at location)
      // Otherwise, filter by selectedEmployeeId for admins/managers, or session user for employees
      if (!showCoworkers) {
        if (selectedEmployeeId) {
          params.append('employeeId', selectedEmployeeId);
        } else if (!canManageSchedules && session?.user?.id) {
          // For employees, show only their own shifts when not viewing coworkers
          params.append('employeeId', session.user.id);
        }
      }

      const response = await fetch(`/api/shifts?${params}`);
      const data = await response.json();

      if (response.ok) {
        setShifts(Array.isArray(data) ? data : (data.shifts || []));
      } else {
        console.error('Error fetching shifts:', data.error);
      }
    } catch (error) {
      console.error('Error fetching shifts:', error);
    }
  };

  const fetchEmployees = async () => {
    // Fetch employees for admins/managers or when showCoworkers is enabled
    if (!canManageSchedules && !showCoworkers) return;

    // Determine the location to fetch employees for
    // For admins/managers: use selectedLocationId
    // For employees: use selectedLocationId if provided, otherwise their own locationId
    const locationToFetch = canManageSchedules ? selectedLocationId : (selectedLocationId || session?.user?.locationId);

    if (!locationToFetch) return;

    try {
      const response = await fetch('/api/employees');
      const data = await response.json();

      if (response.ok) {
        const allEmployees = data.employees || [];
        // Filter employees by selected location (unless "all" is selected for admins)
        if (locationToFetch === 'all' && isAdmin) {
          setEmployees(allEmployees);
        } else {
          const locationEmployees = allEmployees.filter((emp: any) => emp.locationId === locationToFetch);
          setEmployees(locationEmployees);
        }
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchScheduleStatus = async () => {
    // For admins/managers, require a specific location selection
    if (canManageSchedules && (!selectedLocationId || selectedLocationId === 'all')) return;

    // For employees, use their location from session
    const locationToCheck = canManageSchedules ? selectedLocationId : session?.user?.locationId;
    if (!locationToCheck) return;

    try {
      // When in pay period view, check the pay period start date
      // Otherwise use the Sunday of the current week
      let checkDate: Date;
      if (viewRange === 'payPeriod') {
        const dates = getPayPeriodDates(currentWeek);
        checkDate = dates[0]; // Pay period start (always Sunday)
      } else {
        checkDate = weekDates[0]; // Week start (always Sunday)
      }

      const response = await fetch(`/api/schedules?weekStart=${checkDate.toISOString().split('T')[0]}&locationId=${locationToCheck}`);
      const data = await response.json();

      if (response.ok) {
        setScheduleStatus(data.schedule?.status || 'DRAFT');
      }
    } catch (error) {
      console.error('Error fetching schedule status:', error);
    }
  };

  const fetchTimeOffRequests = async () => {
    // Determine the location to fetch requests for
    // For admins/managers: use selectedLocationId
    // For employees: use selectedLocationId if provided, otherwise their own locationId
    const locationToFetch = canManageSchedules ? selectedLocationId : (selectedLocationId || session?.user?.locationId);

    // If no location determined, skip (though for employees, the API enforces their own ID anyway, but consistency is good)
    if (!locationToFetch) return;

    try {
      const startDate = datesToShow[0];
      const endDate = datesToShow[datesToShow.length - 1];

      // Build params
      // Note: The API automatically handles 'EMPLOYEE' role restriction to their own ID
      const params = new URLSearchParams({
        // For employees, we usually want to see ALL their requests (PENDING, APPROVED, REJECTED) or at least APPROVED/PENDING
        // But the user asked for "current status", so lets fetch all status if possible or not filter by status
        // If we remove 'status: PENDING', it returns all.
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      });

      // For admins/managers, they usually only care about PENDING in the "Requests" tab, but on the Calendar they want to see APPROVED.
      // Actually, on the calendar, we usually want to see APPROVED time off to know conflicts.
      // But the user said "show... with the current status", implying PENDING/APPROVED/DENIED?
      // "like the shift with the current status".
      // Let's remove the 'PENDING' filter so we get all relevant ones for the employee.
      // But for Admins, showing ALL PENDING requests on the calendar might be cluttered?
      // Usually Calendar shows APPROVED.
      // User request: "time off request to show on the employee schedule like the shift with the current status" (PENDING/APPROVED/DENIED).
      // So I should fetch all statuses.

      // Add locationId filter if not "all" (and if not employee, or if we want to be specific)
      // For employees, the API might ignore locationId if it enforces employeeId, but let's pass it.
      if (locationToFetch !== 'all') {
        params.append('locationId', locationToFetch);
      }

      const response = await fetch(`/api/time-off?${params}`);
      const data = await response.json();

      if (response.ok) {
        setTimeOffRequests(data.timeOffRequests || []);
      }
    } catch (error) {
      console.error('Error fetching time-off requests:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchShifts(),
        fetchEmployees(),
        fetchScheduleStatus(),
        fetchTimeOffRequests(),
      ]);
      setLoading(false);
    };

    // For employees, they can use their session location even without selectedLocationId
    // For admins/managers, they must explicitly select a location
    const hasLocation = selectedLocationId || (!canManageSchedules && session?.user?.locationId);

    if (hasLocation) {
      loadData();
    } else if (canManageSchedules) {
      // Only clear data for admins/managers without a location selected
      setLoading(false);
      setShifts([]);
      setEmployees([]);
      setTimeOffRequests([]);
    }
  }, [currentWeek, selectedEmployeeId, selectedLocationId, session, refreshTrigger, showCoworkers, viewRange]);

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newWeek = new Date(currentWeek);
    newWeek.setDate(newWeek.getDate() + (direction === 'prev' ? -7 : 7));
    setCurrentWeek(newWeek);
  };

  const publishSchedule = async (action: 'publish' | 'unpublish') => {
    if (!selectedLocationId) {
      toast.error('Please select a location to publish the schedule');
      return;
    }

    if (selectedLocationId === 'all') {
      if (!confirm(`Are you sure you want to ${action} the schedule for ALL locations? This will affect all shifts in this pay period.`)) {
        return;
      }
    }

    try {
      const sunday = weekDates[0];
      const response = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekStart: sunday.toISOString().split('T')[0],
          locationId: selectedLocationId,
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

    // Show calendar picker instead of prompt
    setShowCopyWeekPicker(true);
  };

  const copyShiftsToWeek = async (targetWeekStart: Date) => {
    if (selectedShifts.size === 0) return;

    // The API expects the target week's Sunday (start date)
    // It will automatically preserve the day-of-week for each shift
    try {
      const response = await fetch('/api/shifts/bulk-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shiftIds: Array.from(selectedShifts),
          targetDate: targetWeekStart.toISOString().split('T')[0]
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message);
        setSelectedShifts(new Set());
        setBulkActionMode(false);
        setShowCopyWeekPicker(false);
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
      // Fetch employee data to get their locationId
      const employeeResponse = await fetch('/api/employees');
      const employeeData = await employeeResponse.json();
      const targetEmployee = employeeData.employees?.find((emp: any) => emp.id === targetEmployeeId);

      if (!targetEmployee || !targetEmployee.locationId) {
        toast.error('Unable to determine employee location');
        setDraggedShift(null);
        return;
      }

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
          locationId: targetEmployee.locationId, // Use target employee's location
          notes: draggedShift.notes,
          color: draggedShift.color,
          status: draggedShift.status,
          templateName: draggedShift.templateName, // Preserve template name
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
    // Use local time for date string to avoid timezone issues
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return shifts?.filter(shift =>
      shift.date.split('T')[0] === dateStr &&
      shift.employee.id === employeeId
    ) || [];
  };

  const getTimeOffForDateAndEmployee = (date: Date, employeeId: string) => {
    // Use local time for date string to avoid timezone issues
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const checkDate = new Date(dateStr);

    return timeOffRequests?.filter(request => {
      const startDate = new Date(request.startDate.split('T')[0]);
      const endDate = new Date(request.endDate.split('T')[0]);

      // Normalize dates for comparison (ignoring time)
      const checkTime = new Date(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate()).getTime();
      const startTime = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime();
      const endTime = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime();

      return request.employee.id === employeeId &&
        checkTime >= startTime &&
        checkTime <= endTime;
    }) || [];
  };

  const getEmployeesToShow = () => {
    if (selectedEmployeeId) {
      return employees?.filter(emp => emp.id === selectedEmployeeId) || [];
    }

    if (canManageSchedules) {
      return employees || [];
    }

    // For regular employees:
    // - If showCoworkers is enabled, show all employees at their location
    // - Otherwise, show only themselves
    if (showCoworkers) {
      return employees || [];
    }

    return [{
      id: session?.user?.id,
      name: session?.user?.name,
      email: session?.user?.email,
    }];
  };

  const groupEmployeesByLocation = () => {
    const employeesToShow = getEmployeesToShow();
    if (!employeesToShow) return {};

    // Group employees by location
    const grouped = employeesToShow.reduce((acc: any, emp: any) => {
      const locationName = emp?.location?.name || 'No Location';
      if (!acc[locationName]) {
        acc[locationName] = [];
      }
      acc[locationName].push(emp);
      return acc;
    }, {});

    // Sort locations alphabetically
    return Object.keys(grouped)
      .sort()
      .reduce((acc: any, key: string) => {
        acc[key] = grouped[key];
        return acc;
      }, {});
  };

  const calculateWeeklyHours = (employeeId: string) => {
    const employeeShifts = shifts?.filter(shift => shift.employee.id === employeeId) || [];
    return employeeShifts?.reduce((total, shift) => total + (shift.totalHours || 0), 0) || 0;
  };

  // Calendar helper functions
  const generateCalendarDays = (month: Date) => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const firstDay = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay());

    const days = [];
    const current = new Date(startDate);

    while (current <= lastDay || current.getDay() !== 0) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
      if (days.length >= 42) break;
    }

    return days;
  };

  const isDateInWeek = (date: Date, weekStart: Date) => {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    return date >= weekStart && date <= weekEnd;
  };

  const isSameDay = (date1: Date, date2: Date) => {
    return date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate();
  };

  const moveShiftToBank = (shift: Shift, bank: 'unassigned' | 'available') => {
    if (bank === 'unassigned') {
      setUnassignedShifts([...unassignedShifts, shift]);
    } else {
      setAvailableShifts([...availableShifts, shift]);
    }
  };

  const removeShiftFromBank = (shiftId: string, bank: 'unassigned' | 'available') => {
    if (bank === 'unassigned') {
      setUnassignedShifts(unassignedShifts.filter(s => s.id !== shiftId));
    } else {
      setAvailableShifts(availableShifts.filter(s => s.id !== shiftId));
    }
  };

  // Close pickers on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (weekPickerRef.current && !weekPickerRef.current.contains(event.target as Node)) {
        setShowWeekPicker(false);
      }
      if (copyPickerRef.current && !copyPickerRef.current.contains(event.target as Node)) {
        setShowCopyWeekPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="neu-card overflow-hidden w-full">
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

            <div className="relative">
              <button
                onClick={() => setShowWeekPicker(!showWeekPicker)}
                className="neu-button flex items-center gap-2 px-4 py-2.5 text-center"
              >
                <CalendarIcon className="w-4 h-4" />
                <div>
                  <div className="text-base font-semibold text-foreground">
                    {formatDate(weekDates[0])} - {formatDate(weekDates[6])}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-medium text-primary">
                      {getPayPeriodWeekLabel(weekDates[0])}
                    </span>
                    <span className={`text-xs font-medium ${scheduleStatus === 'PUBLISHED'
                      ? 'text-green-700'
                      : 'text-yellow-700'
                      }`}>
                      {scheduleStatus === 'PUBLISHED' ? 'Published' : 'Draft'}
                    </span>
                  </div>
                </div>
              </button>

              {/* Week Picker Calendar */}
              {showWeekPicker && (
                <div ref={weekPickerRef} className="absolute top-full left-0 mt-2 z-50 neu-modal p-4 min-w-[320px] shadow-lg">
                  <div className="flex items-center justify-between mb-4">
                    <button
                      onClick={() => {
                        const newMonth = new Date(currentWeek);
                        newMonth.setMonth(newMonth.getMonth() - 1);
                        setCurrentWeek(newMonth);
                      }}
                      className="neu-button p-2"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="font-semibold text-foreground">
                      {currentWeek.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </div>
                    <button
                      onClick={() => {
                        const newMonth = new Date(currentWeek);
                        newMonth.setMonth(newMonth.getMonth() + 1);
                        setCurrentWeek(newMonth);
                      }}
                      className="neu-button p-2"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="text-xs text-center text-muted-foreground font-medium p-1">
                        {day}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {generateCalendarDays(currentWeek).map((day, idx) => {
                      const isCurrentWeek = isDateInWeek(day, weekDates[0]);
                      const isToday = isSameDay(day, today);
                      const isCurrentMonth = day.getMonth() === currentWeek.getMonth();

                      return (
                        <button
                          key={idx}
                          onClick={() => {
                            const sunday = new Date(day);
                            sunday.setDate(sunday.getDate() - sunday.getDay());
                            setCurrentWeek(sunday);
                            setShowWeekPicker(false);
                          }}
                          className={`p-2 text-xs rounded transition-all ${isCurrentWeek
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : isToday
                              ? 'bg-primary/20 text-primary font-semibold ring-2 ring-primary'
                              : isCurrentMonth
                                ? 'text-foreground hover:neu-pressed'
                                : 'text-muted-foreground/50'
                            }`}
                        >
                          {day.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => navigateWeek('next')}
              className="neu-button p-2.5 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Range Selector */}
            <div className="flex gap-2 ml-4">
              <button
                onClick={() => setViewRange('week')}
                className={`neu-button px-3 py-1.5 text-xs font-medium transition-all ${viewRange === 'week' ? 'text-primary' : 'text-muted-foreground'
                  }`}
              >
                Week
              </button>
              <button
                onClick={() => setViewRange('payPeriod')}
                className={`neu-button px-3 py-1.5 text-xs font-medium transition-all ${viewRange === 'payPeriod' ? 'text-primary' : 'text-muted-foreground'
                  }`}
              >
                Pay Period
              </button>
              <button
                onClick={() => setViewRange('month')}
                className={`neu-button px-3 py-1.5 text-xs font-medium transition-all ${viewRange === 'month' ? 'text-primary' : 'text-muted-foreground'
                  }`}
              >
                Month
              </button>
            </div>
          </div>

          {canManageSchedules && (
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => {
                  setBulkActionMode(!bulkActionMode);
                  setSelectedShifts(new Set());
                }}
                className={`neu-button px-4 py-2 text-sm font-medium transition-all ${bulkActionMode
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
                  <div className="relative">
                    <button
                      onClick={handleBulkCopy}
                      disabled={selectedShifts.size === 0}
                      className="neu-button px-4 py-2 text-sm font-medium text-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Copy className="w-4 h-4" />
                      Copy to Week ({selectedShifts.size})
                    </button>

                    {/* Copy Week Picker Calendar */}
                    {showCopyWeekPicker && selectedShifts.size > 0 && (
                      <div ref={copyPickerRef} className="absolute top-full left-0 mt-2 z-50 neu-modal p-4 min-w-[320px] shadow-lg">
                        <div className="mb-3 text-sm font-medium text-foreground">
                          Select target week for {selectedShifts.size} shift(s)
                        </div>
                        <div className="flex items-center justify-between mb-4">
                          <button
                            onClick={() => {
                              const newMonth = new Date(currentWeek);
                              newMonth.setMonth(newMonth.getMonth() - 1);
                              setCurrentWeek(newMonth);
                            }}
                            className="neu-button p-2"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <div className="font-semibold text-foreground">
                            {currentWeek.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                          </div>
                          <button
                            onClick={() => {
                              const newMonth = new Date(currentWeek);
                              newMonth.setMonth(newMonth.getMonth() + 1);
                              setCurrentWeek(newMonth);
                            }}
                            className="neu-button p-2"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-7 gap-1 mb-2">
                          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div key={day} className="text-xs text-center text-muted-foreground font-medium p-1">
                              {day}
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {generateCalendarDays(currentWeek).map((day, idx) => {
                            const isCurrentWeek = isDateInWeek(day, weekDates[0]);
                            const isToday = isSameDay(day, today);
                            const isCurrentMonth = day.getMonth() === currentWeek.getMonth();
                            const sunday = new Date(day);
                            sunday.setDate(sunday.getDate() - sunday.getDay());

                            return (
                              <button
                                key={idx}
                                onClick={() => copyShiftsToWeek(sunday)}
                                disabled={isCurrentWeek}
                                className={`p-2 text-xs rounded transition-all ${isCurrentWeek
                                  ? 'bg-muted text-muted-foreground cursor-not-allowed'
                                  : isToday
                                    ? 'bg-primary/20 text-primary font-semibold ring-2 ring-primary hover:bg-primary hover:text-primary-foreground'
                                    : isCurrentMonth
                                      ? 'text-foreground hover:bg-primary hover:text-primary-foreground'
                                      : 'text-muted-foreground/50 hover:bg-muted'
                                  }`}
                              >
                                {day.getDate()}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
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
                  className={`neu-button px-4 py-2 text-sm font-medium ${scheduleStatus === 'PUBLISHED'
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

      {/* Shift Bank - Unassigned and Available Shifts */}
      {canManageSchedules && (
        <div className="p-4 border-b border-border/50 bg-muted/30">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Unassigned Shifts */}
            <div className="neu-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-blue-600 uppercase tracking-wide">
                  Unassigned Shifts
                </h3>
                <span className="neu-badge text-xs text-blue-600">
                  {unassignedShifts.length}
                </span>
              </div>
              <div
                className="min-h-[80px] max-h-[200px] overflow-y-auto neu-scrollbar space-y-2 p-2 neu-pressed rounded-lg"
                onDragOver={canManageSchedules ? handleDragOver : undefined}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedShift) {
                    moveShiftToBank(draggedShift, 'unassigned');
                    setDraggedShift(null);
                  }
                }}
              >
                {unassignedShifts.length === 0 ? (
                  <div className="text-xs text-muted-foreground text-center py-6">
                    Drag shifts here to store them
                  </div>
                ) : (
                  unassignedShifts.map((shift) => (
                    <div
                      key={shift.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, shift)}
                      className="px-3 py-2 text-white cursor-move rounded-lg neu-shift-card"
                      style={{
                        background: `linear-gradient(135deg, ${shift.color || shift.position?.color} 0%, ${shift.color || shift.position?.color}dd 100%)`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <div className="text-xs font-semibold">
                            {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                          </div>
                          <div className="text-xs opacity-90">
                            {shift.templateName || 'Manual'}
                          </div>
                        </div>
                        <button
                          onClick={() => removeShiftFromBank(shift.id, 'unassigned')}
                          className="text-white/90 hover:text-red-200 p-1 hover:bg-white/20 rounded transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Available Shifts */}
            <div className="neu-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-green-600 uppercase tracking-wide">
                  Available Shifts
                </h3>
                <span className="neu-badge text-xs text-green-600">
                  {availableShifts.length}
                </span>
              </div>
              <div
                className="min-h-[80px] max-h-[200px] overflow-y-auto neu-scrollbar space-y-2 p-2 neu-pressed rounded-lg"
                onDragOver={canManageSchedules ? handleDragOver : undefined}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedShift) {
                    moveShiftToBank(draggedShift, 'available');
                    setDraggedShift(null);
                  }
                }}
              >
                {availableShifts.length === 0 ? (
                  <div className="text-xs text-muted-foreground text-center py-6">
                    Drag shifts here to store them
                  </div>
                ) : (
                  availableShifts.map((shift) => (
                    <div
                      key={shift.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, shift)}
                      className="px-3 py-2 text-white cursor-move rounded-lg neu-shift-card"
                      style={{
                        background: `linear-gradient(135deg, ${shift.color || shift.position?.color} 0%, ${shift.color || shift.position?.color}dd 100%)`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <div className="text-xs font-semibold">
                            {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                          </div>
                          <div className="text-xs opacity-90">
                            {shift.templateName || 'Manual'}
                          </div>
                        </div>
                        <button
                          onClick={() => removeShiftFromBank(shift.id, 'available')}
                          className="text-white/90 hover:text-red-200 p-1 hover:bg-white/20 rounded transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="overflow-x-auto neu-scrollbar w-full">
        <div className={`w-full ${viewRange === 'payPeriod' ? 'min-w-[1500px]' : 'min-w-[800px]'}`}>
          {viewRange === 'week' && (
            <>
              {/* Single Week View */}
              {/* Days Header */}
              <div className="grid border-b border-border/50" style={{ gridTemplateColumns: '280px repeat(7, 1fr)' }}>
                <div className="p-4 text-base font-semibold text-foreground border-r border-border/50 neu-pressed">
                  Employee
                </div>
                {datesToShow?.map((date, index) => (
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

              {/* Employee Rows - Grouped by Location */}
              {(() => {
                const groupedEmployees = groupEmployeesByLocation();
                const locations = Object.keys(groupedEmployees);
                const shouldShowGroups = locations.length > 1; // Show groups if multiple locations

                return locations.map((locationName, locationIndex) => (
                  <div key={locationName}>
                    {/* Location Group Header */}
                    {shouldShowGroups && (
                      <div className="grid border-b border-border/50 bg-blue-50 dark:bg-blue-900/20" style={{ gridTemplateColumns: '280px repeat(7, 1fr)' }}>
                        <div className="p-3 border-r border-border/50 neu-flat flex items-center gap-2 overflow-hidden">
                          <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span className="text-sm font-bold text-blue-700 dark:text-blue-300 truncate">{locationName}</span>
                          <span className="text-xs text-blue-600 dark:text-blue-400 ml-auto shrink-0">({groupedEmployees[locationName].length} employees)</span>
                        </div>
                        {datesToShow?.map((_, idx) => (
                          <div key={idx} className="border-r border-border/50 last:border-r-0" />
                        ))}
                      </div>
                    )}

                    {/* Employee Rows for this Location */}
                    {groupedEmployees[locationName].map((employee: any) => (
                      <div key={employee?.id} className="grid border-b border-border/50 min-h-[100px]" style={{ gridTemplateColumns: '280px repeat(7, 1fr)' }}>
                        {/* Employee Name Box */}
                        <div className="p-4 border-r border-border/50 neu-pressed flex items-center justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="text-base font-semibold text-foreground truncate">
                              {employee?.name}
                            </div>
                            {employee?.location && (
                              <div className="text-xs text-blue-600 font-medium truncate mt-0.5 flex items-center gap-1">
                                <MapPin className="w-3 h-3 inline" />
                                {employee.location.name}
                              </div>
                            )}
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
                            {calculateTotalHours(employee?.id || '')?.toFixed(1)}h
                          </div>
                        </div>

                        {/* Daily Cells */}
                        {datesToShow?.map((date, dayIndex) => (
                          <div
                            key={dayIndex}
                            className="p-2 border-r border-border/50 last:border-r-0 min-h-[100px] relative group cursor-pointer neu-calendar-cell hover:shadow-inner transition-all"
                            onClick={() => {
                              if (canManageSchedules && onShiftCreate && !bulkActionMode) {
                                onShiftCreate(date, employee?.id);
                              }
                            }}
                            onDragOver={canManageSchedules ? handleDragOver : undefined}
                            onDrop={canManageSchedules ? (e) => handleDrop(e, date, employee?.id || '') : undefined}
                          >
                            {/* Add Shift Button (Admin Only) */}
                            {canManageSchedules && (
                              <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 neu-button p-1.5 text-muted-foreground hover:text-primary transition-all">
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Shifts for this day and employee */}
                            {getShiftsForDateAndEmployee(date, employee?.id || '')?.map((shift) => (
                              <div
                                key={shift?.id}
                                draggable={canManageSchedules && !bulkActionMode}
                                onDragStart={(e) => canManageSchedules && !bulkActionMode && handleDragStart(e, shift)}
                                className={`mb-2 px-4 py-3 text-white cursor-pointer relative group/shift neu-shift-card ${selectedShifts.has(shift?.id) ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
                                  } ${shift?.status !== 'PUBLISHED' ? 'opacity-90 ring-1 ring-yellow-400/50' : ''}`}
                                style={{
                                  background: shift?.status === 'PUBLISHED'
                                    ? `linear-gradient(135deg, ${shift?.color || shift?.position?.color} 0%, ${shift?.color || shift?.position?.color}dd 100%)`
                                    : `repeating-linear-gradient(45deg, ${shift?.color || shift?.position?.color}, ${shift?.color || shift?.position?.color} 10px, ${shift?.color || shift?.position?.color}dd 10px, ${shift?.color || shift?.position?.color}dd 20px)`,
                                  minHeight: '56px'
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (bulkActionMode && canManageSchedules) {
                                    toggleShiftSelection(shift?.id);
                                  } else if (canManageSchedules && onShiftEdit) {
                                    onShiftEdit(shift);
                                  }
                                }}
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-3 flex-1">
                                    {bulkActionMode && canManageSchedules && (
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
                                    {shift?.status !== 'PUBLISHED' && (
                                      <div className="text-[10px] font-bold bg-yellow-400/20 text-yellow-100 px-1.5 py-0.5 rounded border border-yellow-400/30 self-start">
                                        DRAFT
                                      </div>
                                    )}
                                  </div>
                                  {canManageSchedules && !bulkActionMode && (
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
                                <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full shadow-md ${shift?.status === 'PUBLISHED' ? 'bg-green-400' : 'bg-yellow-400'
                                  }`}></div>
                              </div>
                            ))}

                            {/* Time Off Requests */}
                            {getTimeOffForDateAndEmployee(date, employee?.id || '')?.map((request) => {
                              const statusColors = {
                                PENDING: { bg: 'bg-orange-100', border: 'border-orange-200', text: 'text-orange-900', icon: 'text-orange-600' },
                                APPROVED: { bg: 'bg-green-100', border: 'border-green-200', text: 'text-green-900', icon: 'text-green-600' },
                                REJECTED: { bg: 'bg-red-100', border: 'border-red-200', text: 'text-red-900', icon: 'text-red-600' },
                              };
                              const colors = statusColors[request.status as keyof typeof statusColors] || statusColors.PENDING;

                              return (
                                <div
                                  key={request.id}
                                  className={`mb-2 px-3 py-2 ${colors.bg} border ${colors.border} rounded-lg cursor-pointer hover:opacity-80 transition-opacity shadow-sm`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toast(`Time-Off Request (${request.status}): ${request.reason}\nFrom: ${new Date(request.startDate).toLocaleDateString()} To: ${new Date(request.endDate).toLocaleDateString()}`, {
                                      icon: '📅',
                                      duration: 4000
                                    });
                                  }}
                                >
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <Clock className={`w-3.5 h-3.5 ${colors.icon}`} />
                                    <span className={`text-xs font-semibold ${colors.text} leading-none`}>
                                      Time Off
                                    </span>
                                  </div>
                                  <div className={`text-[10px] ${colors.text} truncate leading-tight`}>
                                    {request.reason}
                                  </div>
                                  <div className={`text-[10px] ${colors.text} mt-1 font-medium`}>
                                    {request.status.charAt(0) + request.status.slice(1).toLowerCase()}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ))
                    }
                  </div>
                ));
              })()}
            </>
          )}

          {viewRange === 'payPeriod' && (
            <>
              {/* Pay Period View - Two Weeks Side by Side */}
              {/* Days Header */}
              <div className="grid border-b border-border/50" style={{ gridTemplateColumns: '280px repeat(14, 1fr)' }}>
                <div className="p-4 text-base font-semibold text-foreground border-r border-border/50 neu-pressed">
                  Employee
                </div>
                {datesToShow?.map((date, index) => (
                  <div key={index} className="p-4 text-center border-r border-border/50 last:border-r-0 neu-pressed">
                    <div className="text-sm font-semibold text-foreground">
                      {date.toLocaleDateString('en-US', { weekday: 'short' })}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                    {index === 6 && (
                      <div className="absolute right-0 top-0 bottom-0 w-1 bg-primary/30" />
                    )}
                  </div>
                ))}
              </div>

              {/* Employee Rows */}
              {getEmployeesToShow()?.map((employee) => (
                <div key={employee?.id} className="grid border-b border-border/50 min-h-[100px]" style={{ gridTemplateColumns: '280px repeat(14, 1fr)' }}>
                  {/* Employee Name Box */}
                  <div className="p-4 border-r border-border/50 neu-pressed flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-base font-semibold text-foreground truncate">
                        {employee?.name}
                      </div>
                      {employee?.location && (
                        <div className="text-xs text-blue-600 font-medium truncate mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 inline" />
                          {employee.location.name}
                        </div>
                      )}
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
                      {calculateTotalHours(employee?.id || '')?.toFixed(1)}h
                    </div>
                  </div>

                  {/* Daily Cells */}
                  {datesToShow?.map((date, dayIndex) => (
                    <div
                      key={dayIndex}
                      className={`p-2 border-r border-border/50 last:border-r-0 min-h-[100px] relative group cursor-pointer neu-calendar-cell hover:shadow-inner transition-all ${dayIndex === 6 ? 'border-r-2 border-r-primary/30' : ''
                        }`}
                      onClick={() => {
                        if (canManageSchedules && onShiftCreate && !bulkActionMode) {
                          onShiftCreate(date, employee?.id);
                        }
                      }}
                      onDragOver={canManageSchedules ? handleDragOver : undefined}
                      onDrop={canManageSchedules ? (e) => handleDrop(e, date, employee?.id || '') : undefined}
                    >
                      {/* Add Shift Button (Admin Only) */}
                      {canManageSchedules && (
                        <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 neu-button p-1.5 text-muted-foreground hover:text-primary transition-all">
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Shifts for this day and employee */}
                      {getShiftsForDateAndEmployee(date, employee?.id || '')?.map((shift) => (
                        <div
                          key={shift?.id}
                          draggable={canManageSchedules && !bulkActionMode}
                          onDragStart={(e) => canManageSchedules && !bulkActionMode && handleDragStart(e, shift)}
                          className={`mb-2 px-3 py-2 text-white/95 drop-shadow-sm font-medium cursor-pointer relative group/shift neu-shift-card ${selectedShifts.has(shift?.id) ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
                            } ${shift?.status !== 'PUBLISHED' ? 'opacity-90 ring-1 ring-yellow-400/50' : ''}`}
                          style={{
                            background: shift?.status === 'PUBLISHED'
                              ? `linear-gradient(135deg, ${shift?.color || shift?.position?.color} 0%, ${shift?.color || shift?.position?.color}dd 100%)`
                              : `repeating-linear-gradient(45deg, ${shift?.color || shift?.position?.color}, ${shift?.color || shift?.position?.color} 10px, ${shift?.color || shift?.position?.color}dd 10px, ${shift?.color || shift?.position?.color}dd 20px)`,
                            minHeight: '48px'
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (bulkActionMode && canManageSchedules) {
                              toggleShiftSelection(shift?.id);
                            } else if (canManageSchedules && onShiftEdit) {
                              onShiftEdit(shift);
                            }
                          }}
                        >
                          <div className="flex flex-col gap-1">
                            {bulkActionMode && canManageSchedules && (
                              <input
                                type="checkbox"
                                checked={selectedShifts.has(shift?.id)}
                                onChange={() => toggleShiftSelection(shift?.id)}
                                onClick={(e) => e.stopPropagation()}
                                className="w-3 h-3 rounded mb-1"
                              />
                            )}
                            <div className="font-semibold text-xs">
                              {formatTime(shift?.startTime || '')} - {formatTime(shift?.endTime || '')}
                            </div>
                            <div className="text-xs opacity-90">
                              {shift?.templateName || 'Manual'}
                            </div>
                            {shift?.status !== 'PUBLISHED' && (
                              <div className="text-[10px] font-bold text-yellow-100/90 flex items-center gap-1 mt-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse"></span>
                                DRAFT
                              </div>
                            )}
                            {canManageSchedules && !bulkActionMode && (
                              <div className="opacity-0 group-hover/shift:opacity-100 flex gap-1 mt-1 transition-opacity">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onShiftEdit) onShiftEdit(shift);
                                  }}
                                  className="text-white/90 hover:text-white p-1 hover:bg-white/20 rounded transition-colors"
                                >
                                  <Edit className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onShiftDelete) onShiftDelete(shift?.id);
                                  }}
                                  className="text-white/90 hover:text-red-200 p-1 hover:bg-white/20 rounded transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                          <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full shadow-md ${shift?.status === 'PUBLISHED' ? 'bg-green-400' : 'bg-yellow-400'
                            }`}></div>
                        </div>
                      ))}

                      {/* Time Off Requests */}
                      {getTimeOffForDateAndEmployee(date, employee?.id || '')?.map((request) => {
                        const statusColors = {
                          PENDING: { bg: 'bg-orange-100', border: 'border-orange-200', text: 'text-orange-900', icon: 'text-orange-600' },
                          APPROVED: { bg: 'bg-green-100', border: 'border-green-200', text: 'text-green-900', icon: 'text-green-600' },
                          REJECTED: { bg: 'bg-red-100', border: 'border-red-200', text: 'text-red-900', icon: 'text-red-600' },
                        };
                        const colors = statusColors[request.status as keyof typeof statusColors] || statusColors.PENDING;

                        return (
                          <div
                            key={request.id}
                            className={`mb-2 px-3 py-2 ${colors.bg} border ${colors.border} rounded-lg cursor-pointer hover:opacity-80 transition-opacity shadow-sm`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toast(`Time-Off Request (${request.status}): ${request.reason}\nFrom: ${new Date(request.startDate).toLocaleDateString()} To: ${new Date(request.endDate).toLocaleDateString()}`, {
                                icon: '📅',
                                duration: 4000
                              });
                            }}
                          >
                            <div className="flex items-center gap-1.5 mb-1">
                              <Clock className={`w-3.5 h-3.5 ${colors.icon}`} />
                              <span className={`text-xs font-semibold ${colors.text} leading-none`}>
                                Time Off
                              </span>
                            </div>
                            <div className={`text-[10px] ${colors.text} leading-tight whitespace-normal break-words`}>
                              {request.reason}
                            </div>
                            <div className={`text-[10px] ${colors.text} mt-1 font-medium`}>
                              {request.status.charAt(0) + request.status.slice(1).toLowerCase()}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}

          {viewRange === 'month' && (
            <>
              {/* Month View - Weeks as Separate Sections */}
              {(() => {
                const weeks = getMonthWeeks(currentWeek);
                return weeks.map((week, weekIdx) => (
                  <div key={weekIdx} className="mb-4">
                    {/* Week Label */}
                    <div className="bg-muted/50 px-4 py-2 text-sm font-semibold text-foreground border-b border-border/50">
                      Week {weekIdx + 1} - {week[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to {week[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>

                    {/* Days Header */}
                    <div className="grid border-b border-border/50" style={{ gridTemplateColumns: '280px repeat(7, 1fr)' }}>
                      <div className="p-4 text-base font-semibold text-foreground border-r border-border/50 neu-pressed">
                        Employee
                      </div>
                      {week.map((date, index) => (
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

                    {/* Employee Rows for this week */}
                    {getEmployeesToShow()?.map((employee) => (
                      <div key={employee?.id} className="grid border-b border-border/50 min-h-[100px]" style={{ gridTemplateColumns: '280px repeat(7, 1fr)' }}>
                        {/* Employee Name Box */}
                        <div className="p-4 border-r border-border/50 neu-pressed flex items-center justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="text-base font-semibold text-foreground truncate">
                              {employee?.name}
                            </div>
                            {employee?.location && (
                              <div className="text-xs text-blue-600 font-medium truncate mt-0.5 flex items-center gap-1">
                                <MapPin className="w-3 h-3 inline" />
                                {employee.location.name}
                              </div>
                            )}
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
                        </div>

                        {/* Daily Cells */}
                        {week.map((date, dayIndex) => (
                          <div
                            key={dayIndex}
                            className="p-2 border-r border-border/50 last:border-r-0 min-h-[100px] relative group cursor-pointer neu-calendar-cell hover:shadow-inner transition-all"
                            onClick={() => {
                              if (canManageSchedules && onShiftCreate && !bulkActionMode) {
                                onShiftCreate(date, employee?.id);
                              }
                            }}
                            onDragOver={canManageSchedules ? handleDragOver : undefined}
                            onDrop={canManageSchedules ? (e) => handleDrop(e, date, employee?.id || '') : undefined}
                          >
                            {/* Add Shift Button (Admin Only) */}
                            {canManageSchedules && (
                              <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 neu-button p-1.5 text-muted-foreground hover:text-primary transition-all">
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Shifts for this day and employee */}
                            {getShiftsForDateAndEmployee(date, employee?.id || '')?.map((shift) => (
                              <div
                                key={shift?.id}
                                draggable={canManageSchedules && !bulkActionMode}
                                onDragStart={(e) => canManageSchedules && !bulkActionMode && handleDragStart(e, shift)}
                                className={`mb-2 px-3 py-2 text-white/95 drop-shadow-sm font-medium cursor-pointer relative group/shift neu-shift-card ${selectedShifts.has(shift?.id) ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
                                  } ${shift?.status !== 'PUBLISHED' ? 'opacity-90 ring-1 ring-yellow-400/50' : ''}`}
                                style={{
                                  background: shift?.status === 'PUBLISHED'
                                    ? `linear-gradient(135deg, ${shift?.color || shift?.position?.color} 0%, ${shift?.color || shift?.position?.color}dd 100%)`
                                    : `repeating-linear-gradient(45deg, ${shift?.color || shift?.position?.color}, ${shift?.color || shift?.position?.color} 10px, ${shift?.color || shift?.position?.color}dd 10px, ${shift?.color || shift?.position?.color}dd 20px)`,
                                  minHeight: '48px'
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (bulkActionMode && canManageSchedules) {
                                    toggleShiftSelection(shift?.id);
                                  } else if (canManageSchedules && onShiftEdit) {
                                    onShiftEdit(shift);
                                  }
                                }}
                              >
                                <div className="flex flex-col gap-1">
                                  {bulkActionMode && canManageSchedules && (
                                    <input
                                      type="checkbox"
                                      checked={selectedShifts.has(shift?.id)}
                                      onChange={() => toggleShiftSelection(shift?.id)}
                                      onClick={(e) => e.stopPropagation()}
                                      className="w-3 h-3 rounded mb-1"
                                    />
                                  )}
                                  <div className="font-semibold text-xs">
                                    {formatTime(shift?.startTime || '')} - {formatTime(shift?.endTime || '')}
                                  </div>
                                  <div className="text-xs opacity-90">
                                    {shift?.templateName || 'Manual'}
                                  </div>
                                  {shift?.status !== 'PUBLISHED' && (
                                    <div className="text-[10px] font-bold text-yellow-100/90 flex items-center gap-1 mt-0.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse"></span>
                                      DRAFT
                                    </div>
                                  )}
                                  {canManageSchedules && !bulkActionMode && (
                                    <div className="opacity-0 group-hover/shift:opacity-100 flex gap-1 mt-1 transition-opacity">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (onShiftEdit) onShiftEdit(shift);
                                        }}
                                        className="text-white/90 hover:text-white p-1 hover:bg-white/20 rounded transition-colors"
                                      >
                                        <Edit className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (onShiftDelete) onShiftDelete(shift?.id);
                                        }}
                                        className="text-white/90 hover:text-red-200 p-1 hover:bg-white/20 rounded transition-colors"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                                <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full shadow-md ${shift?.status === 'PUBLISHED' ? 'bg-green-400' : 'bg-yellow-400'
                                  }`}></div>
                              </div>
                            ))}

                            {/* Time Off Requests */}
                            {getTimeOffForDateAndEmployee(date, employee?.id || '')?.map((request) => {
                              const statusColors = {
                                PENDING: { bg: 'bg-orange-100', border: 'border-orange-200', text: 'text-orange-900', icon: 'text-orange-600' },
                                APPROVED: { bg: 'bg-green-100', border: 'border-green-200', text: 'text-green-900', icon: 'text-green-600' },
                                REJECTED: { bg: 'bg-red-100', border: 'border-red-200', text: 'text-red-900', icon: 'text-red-600' },
                              };
                              const colors = statusColors[request.status as keyof typeof statusColors] || statusColors.PENDING;

                              return (
                                <div
                                  key={request.id}
                                  className={`mb-2 px-3 py-2 ${colors.bg} border ${colors.border} rounded-lg cursor-pointer hover:opacity-80 transition-opacity shadow-sm`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toast(`Time-Off Request (${request.status}): ${request.reason}\nFrom: ${new Date(request.startDate).toLocaleDateString()} To: ${new Date(request.endDate).toLocaleDateString()}`, {
                                      icon: '📅',
                                      duration: 4000
                                    });
                                  }}
                                >
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <Clock className={`w-3.5 h-3.5 ${colors.icon}`} />
                                    <span className={`text-xs font-semibold ${colors.text} leading-none`}>
                                      Time Off
                                    </span>
                                  </div>
                                  <div className={`text-[10px] ${colors.text} truncate leading-tight`}>
                                    {request.reason}
                                  </div>
                                  <div className={`text-[10px] ${colors.text} mt-1 font-medium`}>
                                    {request.status.charAt(0) + request.status.slice(1).toLowerCase()}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ));
              })()}
            </>
          )}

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
    </div >
  );
}