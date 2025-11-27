'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, MapPin, ChevronLeft, ChevronRight, Clock, User } from 'lucide-react';
import { formatDate, getWeekDates } from '@/lib/utils';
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
  employee: {
    name: string;
    employeeNumber?: string;
  };
  position: {
    name: string;
    color: string;
  };
}

interface Schedule {
  id: string;
  weekStart: string;
  status: string;
  publishedAt?: string;
}

export default function PublicSchedulePage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [currentWeek, setCurrentWeek] = useState<Date>(new Date());
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<{ id: string; name: string; employeeNumber?: string }[]>([]);

  // Load locations on mount
  useEffect(() => {
    fetchLocations();
  }, []);

  // Load schedule when location or week changes
  useEffect(() => {
    if (selectedLocation) {
      fetchSchedule();
    }
  }, [selectedLocation, currentWeek]);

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
      const sunday = new Date(currentWeek);
      sunday.setDate(currentWeek.getDate() - currentWeek.getDay());
      sunday.setHours(0, 0, 0, 0);

      // Fetch schedule status
      const scheduleResponse = await fetch(
        `/api/schedules?weekStart=${sunday.toISOString()}&locationId=${selectedLocation}`
      );
      
      if (scheduleResponse.ok) {
        const schedules = await scheduleResponse.json();
        const currentSchedule = schedules.find(
          (s: Schedule) => s.status === 'PUBLISHED'
        );
        setSchedule(currentSchedule || null);

        if (currentSchedule) {
          // Fetch shifts
          const shiftsResponse = await fetch(
            `/api/shifts?locationId=${selectedLocation}&weekStart=${sunday.toISOString()}`
          );
          
          if (shiftsResponse.ok) {
            const shiftsData = await shiftsResponse.json();
            const publishedShifts = shiftsData.filter((s: Shift) => s.employee);
            setShifts(publishedShifts);

            // Extract unique employees
            const uniqueEmployees = Array.from(
              new Map(
                publishedShifts.map((s: Shift) => [
                  s.employee.name,
                  { 
                    id: s.employee.name, 
                    name: s.employee.name,
                    employeeNumber: s.employee.employeeNumber
                  }
                ])
              ).values()
            ) as { id: string; name: string; employeeNumber?: string }[];
            setEmployees(uniqueEmployees);
          }
        } else {
          setShifts([]);
          setEmployees([]);
        }
      }
    } catch (error) {
      console.error('Error fetching schedule:', error);
      toast.error('Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousWeek = () => {
    const newDate = new Date(currentWeek);
    newDate.setDate(newDate.getDate() - 7);
    setCurrentWeek(newDate);
  };

  const handleNextWeek = () => {
    const newDate = new Date(currentWeek);
    newDate.setDate(newDate.getDate() + 7);
    setCurrentWeek(newDate);
  };

  const getShiftsForEmployeeAndDay = (employeeName: string, dayOffset: number) => {
    const sunday = new Date(currentWeek);
    sunday.setDate(currentWeek.getDate() - currentWeek.getDay());
    const targetDate = new Date(sunday);
    targetDate.setDate(sunday.getDate() + dayOffset);
    const targetDateStr = targetDate.toISOString().split('T')[0];

    return shifts.filter(
      (s) => s.employee.name === employeeName && s.date.startsWith(targetDateStr)
    );
  };

  const weekDates = getWeekDates(currentWeek);
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Published Schedules</h1>
              <p className="text-sm text-gray-600 mt-1">View current work schedules by location</p>
            </div>
            <Calendar className="h-8 w-8 text-primary" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Location Selector */}
        <Card className="p-6 mb-6 neu-card">
          <div className="flex items-center gap-4">
            <MapPin className="h-5 w-5 text-primary" />
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 block mb-2">
                Select Location
              </label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-full sm:w-96">
                  <SelectValue placeholder="Choose a location to view schedule" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {selectedLocation && (
          <>
            {/* Week Navigation */}
            <Card className="p-4 mb-6 neu-card">
              <div className="flex items-center justify-between">
                <Button
                  onClick={handlePreviousWeek}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous Week
                </Button>
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900">
                    {formatDate(weekDates[0])} - {formatDate(weekDates[6])}
                  </p>
                  <p className="text-sm text-gray-600">Pay Period View</p>
                </div>
                <Button
                  onClick={handleNextWeek}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  Next Week
                  <ChevronRight className="h-4 w-4" />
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
            ) : !schedule ? (
              <Card className="p-8 neu-card">
                <div className="text-center">
                  <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Published Schedule
                  </h3>
                  <p className="text-gray-600">
                    The schedule for this week and location has not been published yet.
                  </p>
                </div>
              </Card>
            ) : (
              <Card className="p-6 neu-card overflow-x-auto">
                <div className="min-w-[800px]">
                  {/* Table Header */}
                  <div className="grid grid-cols-8 gap-2 mb-4">
                    <div className="font-semibold text-gray-700 p-2">
                      <User className="h-5 w-5 inline mr-2" />
                      Employee
                    </div>
                    {daysOfWeek.map((day, index) => (
                      <div key={day} className="font-semibold text-gray-700 p-2 text-center">
                        <div>{day}</div>
                        <div className="text-xs text-gray-500 font-normal">
                          {formatDate(weekDates[index])}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Employee Rows */}
                  {employees.length === 0 ? (
                    <div className="text-center py-8 text-gray-600">
                      No shifts scheduled for this week
                    </div>
                  ) : (
                    employees.map((employee) => (
                      <div
                        key={employee.id}
                        className="grid grid-cols-8 gap-2 mb-3 border-b border-gray-200 last:border-0 pb-3"
                      >
                        <div className="p-2">
                          <div className="font-medium text-gray-900">{employee.name}</div>
                          {employee.employeeNumber && (
                            <div className="text-xs text-gray-500">#{employee.employeeNumber}</div>
                          )}
                        </div>
                        {[0, 1, 2, 3, 4, 5, 6].map((dayOffset) => {
                          const dayShifts = getShiftsForEmployeeAndDay(employee.name, dayOffset);
                          return (
                            <div key={dayOffset} className="p-1">
                              {dayShifts.map((shift) => (
                                <div
                                  key={shift.id}
                                  className="mb-1 p-2 rounded text-xs"
                                  style={{
                                    backgroundColor: shift.color + '20',
                                    borderLeft: `3px solid ${shift.color}`,
                                  }}
                                >
                                  <div className="font-semibold" style={{ color: shift.color }}>
                                    {shift.position.name}
                                  </div>
                                  <div className="flex items-center gap-1 mt-1 text-gray-700">
                                    <Clock className="h-3 w-3" />
                                    <span>
                                      {shift.startTime} - {shift.endTime}
                                    </span>
                                  </div>
                                  {shift.totalHours && (
                                    <div className="text-gray-600 mt-1">
                                      {shift.totalHours.toFixed(1)}h
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>
              </Card>
            )}

            {schedule && (
              <div className="mt-4 text-center text-sm text-gray-600">
                Published on {new Date(schedule.publishedAt!).toLocaleDateString()} at{' '}
                {new Date(schedule.publishedAt!).toLocaleTimeString()}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
