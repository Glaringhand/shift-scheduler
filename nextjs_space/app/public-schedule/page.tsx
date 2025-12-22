'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, MapPin, ChevronLeft, ChevronRight, Clock, User, Mail, Sun, Moon } from 'lucide-react';
import { formatDate, getWeekDates, getPayPeriodDates, getPayPeriodInfo } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Location {
  id: string;
  name: string;
  address?: string;
  phone?: string;
}

interface Shift {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  color: string;
  totalHours?: number;
  status: 'DRAFT' | 'PUBLISHED';
  templateName?: string | null;
  employee: {
    name: string;
    email: string;
    employeeNumber?: string;
    location?: {
      name: string;
    };
  };
  position: {
    name: string;
    color: string;
  };
  location?: {
    id: string;
    name: string;
  };
}

interface Schedule {
  id: string;
  weekStart: string;
  status: string;
  publishedAt?: string;
}

export default function PublicSchedulePage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Initialize with current pay period start date (always a Sunday)
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [currentPayPeriodStart, setCurrentPayPeriodStart] = useState<Date>(() => {
    const { periodStartDate } = getPayPeriodInfo(new Date());
    return periodStartDate;
  });
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<{ id: string; name: string; email: string; employeeNumber?: string; location?: { name: string } }[]>([]);
  const [viewAllLocations, setViewAllLocations] = useState(false);

  // Handle hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load locations on mount
  useEffect(() => {
    fetchLocations();
  }, []);

  // Load schedule when location or pay period changes
  useEffect(() => {
    if (selectedLocation || viewAllLocations) {
      fetchSchedule();
    }
  }, [selectedLocation, currentPayPeriodStart, viewAllLocations]);

  const fetchLocations = async () => {
    try {
      const response = await fetch('/api/locations');
      if (response.ok) {
        const data = await response.json();
        setLocations(data);
      }
    } catch (error) {
      console.error('Error fetching locations:', error);
    }
  };

  const fetchSchedule = async () => {
    setLoading(true);
    try {
      // Get pay period dates (2 weeks) - always starts on Sunday
      const payPeriodDates = getPayPeriodDates(currentPayPeriodStart);
      const startDate = payPeriodDates[0];
      const endDate = payPeriodDates[payPeriodDates.length - 1];

      // Build API params
      const shiftsParams = new URLSearchParams({
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      });

      // Add location filter if not viewing all locations
      if (!viewAllLocations && selectedLocation) {
        shiftsParams.append('locationId', selectedLocation);
      }

      // Fetch shifts (public endpoint automatically filters for published only)
      const shiftsResponse = await fetch(`/api/shifts?${shiftsParams}`);

      if (shiftsResponse.ok) {
        const shiftsData = await shiftsResponse.json();
        const publishedShifts = shiftsData.filter((s: Shift) => s.employee && s.status === 'PUBLISHED');
        setShifts(publishedShifts);

        // Extract unique employees with location info
        const uniqueEmployees = Array.from(
          new Map(
            publishedShifts.map((s: Shift) => [
              s.employee.name,
              {
                id: s.employee.name,
                name: s.employee.name,
                email: s.employee.email,
                employeeNumber: s.employee.employeeNumber,
                location: s.employee.location
              }
            ])
          ).values()
        ) as any[];
        setEmployees(uniqueEmployees);

        // Check if any schedules are published
        setSchedules(publishedShifts.length > 0 ? [{ id: '1', weekStart: startDate.toISOString(), status: 'PUBLISHED' }] : []);
      } else {
        setShifts([]);
        setEmployees([]);
        setSchedules([]);
      }
    } catch (error) {
      console.error('Error fetching schedule:', error);
      toast.error('Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousPeriod = () => {
    setCurrentPayPeriodStart((prevDate) => {
      const newDate = new Date(prevDate);
      newDate.setDate(newDate.getDate() - 14); // Move back by 2 weeks
      const { periodStartDate } = getPayPeriodInfo(newDate);
      return periodStartDate;
    });
  };

  const handleNextPeriod = () => {
    setCurrentPayPeriodStart((prevDate) => {
      const newDate = new Date(prevDate);
      newDate.setDate(newDate.getDate() + 14); // Move forward by 2 weeks
      const { periodStartDate } = getPayPeriodInfo(newDate);
      return periodStartDate;
    });
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const getShiftsForEmployeeAndDay = (employeeName: string, targetDate: Date) => {
    const targetDateStr = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;
    return shifts.filter(
      (s) => s.employee.name === employeeName && s.date.startsWith(targetDateStr)
    );
  };

  const payPeriodDates = getPayPeriodDates(currentPayPeriodStart);
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Group employees by location when viewing all locations
  const groupedEmployees = () => {
    if (!viewAllLocations || !employees.length) {
      return [{ locationName: null, employees }];
    }

    const groups = employees.reduce((acc, emp) => {
      const locationName = emp.location?.name || 'Unknown Location';
      if (!acc[locationName]) {
        acc[locationName] = [];
      }
      acc[locationName].push(emp);
      return acc;
    }, {} as Record<string, typeof employees>);

    return Object.entries(groups).map(([locationName, emps]) => ({
      locationName,
      employees: emps
    })).sort((a, b) => a.locationName.localeCompare(b.locationName));
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      {/* Sticky Header */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border shadow-sm shrink-0">
        <div className="px-6 py-4">
          <div className="flex flex-col gap-4">
            {/* Top Row: Brand & Theme Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2.5 rounded-xl">
                  <Calendar className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                    SHIFT IT
                  </h1>
                  <p className="text-sm text-muted-foreground hidden sm:block">
                    Public Schedule View
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleTheme}
                  className="p-2.5 rounded-lg hover:bg-muted transition-colors border border-border"
                  aria-label="Toggle theme"
                >
                  {mounted && theme === 'dark' ? (
                    <Sun className="w-5 h-5 text-yellow-500" />
                  ) : (
                    <Moon className="w-5 h-5 text-slate-700" />
                  )}
                </button>
              </div>
            </div>

            {/* Controls Row: Location & Dates */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-muted/30 p-3 rounded-lg border border-border/50">
              {/* Location Selector */}
              <div className="w-full md:w-auto flex items-center gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground hidden md:block" />
                <Select
                  value={viewAllLocations ? 'all' : selectedLocation}
                  onValueChange={(value) => {
                    if (value === 'all') {
                      setViewAllLocations(true);
                      setSelectedLocation('');
                    } else {
                      setViewAllLocations(false);
                      setSelectedLocation(value);
                    }
                  }}
                >
                  <SelectTrigger className="w-full md:w-[280px] bg-background">
                    <SelectValue placeholder="Select Location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      <span className="font-medium text-primary">All Locations</span>
                    </SelectItem>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date Navigation */}
              {(selectedLocation || viewAllLocations) && (
                <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                  <Button
                    onClick={handlePreviousPeriod}
                    variant="outline"
                    size="sm"
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Prev</span>
                  </Button>

                  <div className="text-center px-2">
                    <p className="text-sm font-semibold text-foreground whitespace-nowrap">
                      {formatDate(payPeriodDates[0])} - {formatDate(payPeriodDates[13])}
                    </p>
                  </div>

                  <Button
                    onClick={handleNextPeriod}
                    variant="outline"
                    size="sm"
                    className="gap-1"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Scrollable */}
      <div className="flex-1 overflow-auto bg-muted/10 p-4 sm:p-6 lg:p-8">
        {(selectedLocation || viewAllLocations) ? (
          <>
            {/* Schedule Display */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-r-transparent" />
                <p className="mt-4 text-muted-foreground animate-pulse">Loading schedule...</p>
              </div>
            ) : employees.length === 0 ? (
              <Card className="p-12 border-dashed flex flex-col items-center justify-center text-center bg-background/50">
                <div className="bg-muted p-4 rounded-full mb-4">
                  <Calendar className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  No Published Schedule
                </h3>
                <p className="text-muted-foreground max-w-sm">
                  The schedule for this pay period has not been published yet for the selected location.
                </p>
              </Card>
            ) : (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Grouped Schedules */}
                {groupedEmployees().map((group, groupIndex) => (
                  <Card key={`${group.locationName || 'single'}-${groupIndex}`} className="p-6 shadow-sm border-border/60 overflow-hidden">
                    {/* Location Header inside Card */}
                    {group.locationName && (
                      <div className="mb-6 flex items-center gap-3 pb-4 border-b border-border/50">
                        <div className="bg-primary/10 p-2 rounded-lg">
                          <MapPin className="h-5 w-5 text-primary" />
                        </div>
                        <h2 className="text-xl font-bold text-foreground">{group.locationName}</h2>
                      </div>
                    )}

                    <div className="w-full overflow-x-auto neu-scrollbar pb-2">
                      <div className="min-w-[1600px]">
                        {/* Table Header */}
                        <div className="grid gap-2 mb-4" style={{ gridTemplateColumns: '240px repeat(14, minmax(100px, 1fr))' }}>
                          <div className="font-semibold text-foreground p-3 pl-0 sticky left-0 bg-card z-10 flex items-center border-b border-border">
                            <User className="h-5 w-5 mr-2 text-primary" />
                            Employee
                          </div>
                          {payPeriodDates.map((date, index) => (
                            <div key={index} className="flex flex-col items-center justify-center p-2 rounded-lg bg-muted/30">
                              <span className="text-xs font-semibold text-muted-foreground uppercase">{daysOfWeek[date.getDay()]}</span>
                              <span className={`text-sm font-bold ${date.toDateString() === new Date().toDateString()
                                ? 'text-primary'
                                : 'text-foreground'
                                }`}>
                                {date.getMonth() + 1}/{date.getDate()}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Employee Rows */}
                        {group.employees.map((employee) => (
                          <div
                            key={employee.id}
                            className="grid gap-2 mb-3 items-stretch hover:bg-muted/20 rounded-lg transition-colors p-1"
                            style={{ gridTemplateColumns: '240px repeat(14, minmax(100px, 1fr))' }}
                          >
                            <div className="p-3 pl-2 sticky left-0 bg-card z-10 flex flex-col justify-center border-r-2 border-transparent hover:border-primary/20 transition-colors rounded-l-lg shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                              <div className="font-medium text-foreground text-sm truncate">{employee.name}</div>
                              {employee.email && (
                                <a
                                  href={`mailto:${employee.email}`}
                                  className="text-xs text-muted-foreground hover:text-primary mt-0.5 truncate flex items-center gap-1"
                                >
                                  <Mail className="h-3 w-3" />
                                  {employee.email}
                                </a>
                              )}
                            </div>
                            {payPeriodDates.map((date, dayIndex) => {
                              const dayShifts = getShiftsForEmployeeAndDay(employee.name, date);
                              return (
                                <div key={dayIndex} className="min-h-[60px] flex flex-col gap-1 p-1 bg-muted/10 rounded-md border border-border/30">
                                  {dayShifts.map((shift) => (
                                    <div
                                      key={shift.id}
                                      className="p-1.5 rounded text-xs border-l-2 shadow-sm transition-all hover:scale-[1.02]"
                                      style={{
                                        backgroundColor: shift.color ? `${shift.color}15` : 'bg-primary/10',
                                        borderColor: shift.color || 'var(--primary)',
                                      }}
                                    >
                                      <div className="font-semibold truncate mb-0.5" style={{ color: shift.color || 'var(--foreground)' }}>
                                        {shift.templateName || 'Shift'}
                                      </div>
                                      <div className="flex items-center gap-1 text-muted-foreground text-[10px]">
                                        <Clock className="h-3 w-3" />
                                        <span>
                                          {shift.startTime.slice(0, 5)}-{shift.endTime.slice(0, 5)}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 animate-in zoom-in-95 duration-500">
            <div className="bg-primary/10 p-8 rounded-full mb-6 relative group">
              <MapPin className="h-16 w-16 text-primary animate-pulse" />
              <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl opacity-50 group-hover:opacity-100 transition-opacity" />
            </div>
            <h2 className="text-3xl font-bold text-foreground mb-4">View Schedule</h2>
            <p className="text-lg text-muted-foreground max-w-md">
              Please select your location from the menu above to view the published schedules.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
