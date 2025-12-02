'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, MapPin, ChevronLeft, ChevronRight, Clock, User } from 'lucide-react';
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
  const [employees, setEmployees] = useState<{ id: string; name: string; employeeNumber?: string; location?: { name: string } }[]>([]);
  const [viewAllLocations, setViewAllLocations] = useState(false);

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

  const getShiftsForEmployeeAndDay = (employeeName: string, targetDate: Date) => {
    const targetDateStr = targetDate.toISOString().split('T')[0];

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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="neu-card border-b border-border/50 sticky top-0 z-10">
        <div className="w-full px-6 sm:px-8 lg:px-12 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-5xl font-bold text-foreground mb-2">
                Published CBI schedules For IT OPS
              </h1>
              <p className="text-lg text-muted-foreground">View current work schedules by location</p>
            </div>
            <div className="neu-pressed p-4 rounded-xl">
              <Calendar className="h-12 w-12 text-primary" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Full Width */}
      <div className="w-full px-6 sm:px-8 lg:px-12 py-10">
        {/* Location Selector */}
        <Card className="p-8 mb-8 neu-card">
          <div className="flex items-center gap-6 flex-wrap">
            <MapPin className="h-7 w-7 text-primary" />
            <div className="flex-1 min-w-[320px]">
              <label className="text-base font-medium text-gray-700 block mb-3">
                Select Location
              </label>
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
                <SelectTrigger className="w-full sm:w-[28rem] h-12 text-base">
                  <SelectValue placeholder="Choose a location to view schedule" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-base py-3">
                    <span className="font-semibold text-primary">All Locations</span>
                  </SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id} className="text-base py-3">
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {(selectedLocation || viewAllLocations) && (
          <>
            {/* Pay Period Navigation */}
            <Card className="p-4 mb-6 neu-card">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <Button
                  onClick={handlePreviousPeriod}
                  variant="outline"
                  size="default"
                  className="gap-2 h-12 px-6 text-base"
                >
                  <ChevronLeft className="h-5 w-5" />
                  Previous Period
                </Button>
                <div className="text-center">
                  <p className="text-xl font-semibold text-gray-900">
                    {formatDate(payPeriodDates[0])} - {formatDate(payPeriodDates[13])}
                  </p>
                  <p className="text-base text-gray-600 mt-1">Bi-Weekly Pay Period</p>
                </div>
                <Button
                  onClick={handleNextPeriod}
                  variant="outline"
                  size="default"
                  className="gap-2 h-12 px-6 text-base"
                >
                  Next Period
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            </Card>

            {/* Schedule Display */}
            {loading ? (
              <Card className="p-8 neu-card">
                <div className="text-center">
                  <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
                  <p className="mt-4 text-gray-600">Loading schedule...</p>
                </div>
              </Card>
            ) : employees.length === 0 ? (
              <Card className="p-8 neu-card">
                <div className="text-center">
                  <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Published Schedule
                  </h3>
                  <p className="text-gray-600">
                    The schedule for this pay period has not been published yet.
                  </p>
                </div>
              </Card>
            ) : (
              <div className="space-y-8">
                {groupedEmployees().map((group, groupIndex) => (
                  <Card key={groupIndex} className="p-8 neu-card">
                    {/* Location Header (only show when viewing all locations) */}
                    {group.locationName && (
                      <div className="mb-6 pb-4 border-b border-border/50">
                        <div className="flex items-center gap-3">
                          <div className="neu-pressed p-3 rounded-lg">
                            <MapPin className="h-6 w-6 text-primary" />
                          </div>
                          <h2 className="text-2xl font-bold text-foreground">{group.locationName}</h2>
                        </div>
                      </div>
                    )}

                    <div className="w-full overflow-x-auto neu-scrollbar">
                      {/* Table Header */}
                      <div className="grid gap-1.5 mb-5" style={{ gridTemplateColumns: '240px repeat(14, minmax(102px, 1fr))' }}>
                        <div className="font-semibold text-foreground p-4 sticky left-0 bg-background z-10">
                          <User className="h-6 w-6 inline mr-2" />
                          <span className="text-base">Employee</span>
                        </div>
                        {payPeriodDates.map((date, index) => (
                          <div key={index} className="font-semibold text-foreground p-3 text-center text-sm">
                            <div>{daysOfWeek[date.getDay()]}</div>
                            <div className="text-xs text-muted-foreground font-normal mt-1">
                              {date.getMonth() + 1}/{date.getDate()}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Employee Rows */}
                      {group.employees.map((employee) => (
                        <div
                          key={employee.id}
                          className="grid gap-1.5 mb-4 border-b border-border/50 last:border-0 pb-4"
                          style={{ gridTemplateColumns: '240px repeat(14, minmax(102px, 1fr))' }}
                        >
                          <div className="p-4 sticky left-0 bg-background z-10">
                            <div className="font-medium text-foreground text-base">{employee.name}</div>
                            {employee.employeeNumber && (
                              <div className="text-sm text-muted-foreground mt-1">#{employee.employeeNumber}</div>
                            )}
                            {employee.location && (
                              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {employee.location.name}
                              </div>
                            )}
                          </div>
                          {payPeriodDates.map((date, dayIndex) => {
                            const dayShifts = getShiftsForEmployeeAndDay(employee.name, date);
                            return (
                              <div key={dayIndex} className="p-1.5 min-h-[68px]">
                                {dayShifts.map((shift) => (
                                  <div
                                    key={shift.id}
                                    className="mb-1.5 p-2 rounded-lg neu-flat text-sm"
                                    style={{
                                      backgroundColor: shift.color + '15',
                                      borderLeft: `4px solid ${shift.color}`,
                                    }}
                                  >
                                    <div className="font-semibold truncate mb-1" style={{ color: shift.color }}>
                                      {shift.templateName || 'Manually'}
                                    </div>
                                    <div className="flex items-center gap-1 text-foreground/70">
                                      <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                                      <span className="text-xs font-medium whitespace-nowrap">
                                        {shift.startTime.slice(0, 5)} - {shift.endTime.slice(0, 5)}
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
                  </Card>
                ))}
              </div>
            )}

            {shifts.length > 0 && (
              <div className="mt-6 text-center text-base text-muted-foreground">
                Showing {shifts.length} published shift(s) for {viewAllLocations ? 'all locations' : 'selected location'}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
