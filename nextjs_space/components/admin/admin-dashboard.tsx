
'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/ui/header';
import { WeeklyCalendar } from '@/components/calendar/weekly-calendar';
import { ShiftModal } from '@/components/admin/shift-modal';
import { EmployeeModal } from '@/components/admin/employee-modal';
import { TimeOffRequests } from '@/components/admin/time-off-requests';
import { QuickStats } from '@/components/admin/quick-stats';
import { TemplateManagement } from '@/components/admin/template-management';
import { LocationManagement } from '@/components/admin/location-management';
import { PositionManagement } from '@/components/admin/position-management';
import toast from 'react-hot-toast';
import Image from 'next/image';
import {
  Calendar,
  Users,
  Clock,
  Plus,
  Filter,
  FileText,
  Edit,
  UserCircle,
  MapPin,
  Briefcase,
} from 'lucide-react';
import { useSession } from 'next-auth/react';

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
  };
  position: {
    id: string;
    name: string;
    color: string;
  };
}

interface Employee {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  role?: string;
  employeeNumber: string | null;
  hireDate: Date | string | null;
  profilePhoto: string | null;
  contactInfo: string | null;
  notes: string | null;
  isActive?: boolean;
  positionId: string | null;
  locationId?: string | null;
  position?: {
    id: string;
    name: string;
    color: string;
  };
  location?: {
    id: string;
    name: string;
  };
}

interface Location {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  isActive: boolean;
}

export function AdminDashboard() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState('schedule');
  const [shiftModal, setShiftModal] = useState<{
    isOpen: boolean;
    shift?: Shift;
    date?: Date;
    employeeId?: string;
  }>({ isOpen: false });
  const [employeeModal, setEmployeeModal] = useState<{
    isOpen: boolean;
    employee?: Employee;
  }>({ isOpen: false });
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const fetchLocations = async () => {
    setLoadingLocations(true);
    try {
      const response = await fetch('/api/locations');
      if (response.ok) {
        const data = await response.json();
        setLocations(data);

        // Set initial location based on user role
        if (data.length > 0) {
          if (session?.user?.role === 'MANAGER' && session?.user?.locationId) {
            // Managers default to their assigned location
            setSelectedLocation(session.user.locationId);
          } else if (session?.user?.role === 'ADMIN') {
            // Admins default to "all" to see all locations
            setSelectedLocation('all');
          }
        }
      } else {
        toast.error('Failed to load locations');
      }
    } catch (error) {
      console.error('Error loading locations:', error);
      toast.error('Error loading locations');
    } finally {
      setLoadingLocations(false);
    }
  };

  const fetchEmployees = async () => {
    setLoadingEmployees(true);
    try {
      // Build URL with location filter
      let url = '/api/employees';
      if (selectedLocation && selectedLocation !== 'all') {
        url += `?locationId=${selectedLocation}`;
      }

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        // API returns { employees: [...] }, so extract the array
        const allEmployees = Array.isArray(data) ? data : (data.employees || []);
        setEmployees(allEmployees);
      } else {
        toast.error('Failed to load employees');
        setEmployees([]);
      }
    } catch (error) {
      console.error('Error loading employees:', error);
      toast.error('Error loading employees');
      setEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  };

  // Load locations on mount
  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    if (activeTab === 'employees' && selectedLocation) {
      fetchEmployees();
    }
  }, [activeTab, refreshTrigger, selectedLocation]);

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

  const handleEmployeeEdit = (employee: Employee) => {
    setEmployeeModal({
      isOpen: true,
      employee,
    });
  };

  const handleEmployeeModalClose = () => {
    setEmployeeModal({ isOpen: false });
    fetchEmployees(); // Refresh employee list after modal closes
  };

  const tabs = [
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'templates', label: 'Shift Templates', icon: FileText },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'requests', label: 'Time-off Requests', icon: Clock },
    ...(session?.user?.role === 'ADMIN' ? [
      { id: 'locations', label: 'Locations', icon: MapPin },
      { id: 'positions', label: 'Positions', icon: Briefcase }
    ] : []),
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        <QuickStats />

        {/* Navigation Tabs */}
        <div className="neu-card mb-6">
          <div className="border-b border-border/50">
            <nav className="flex space-x-8 px-6 overflow-x-auto" aria-label="Tabs">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`${activeTab === tab.id
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'
                      } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors`}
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
                {/* Location Selector */}
                {loadingLocations ? (
                  <div className="text-center py-4">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading locations...</p>
                  </div>
                ) : (
                  <>
                    <div className="neu-flat p-4 rounded-xl">
                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-5 h-5 text-primary" />
                          <label className="text-sm font-medium text-foreground">
                            Location:
                          </label>
                        </div>
                        <select
                          value={selectedLocation || ''}
                          onChange={(e) => setSelectedLocation(e.target.value || null)}
                          className="neu-input px-4 py-2 flex-1 min-w-[200px]"
                          disabled={session?.user?.role === 'MANAGER'}
                        >
                          <option value="">Select a location</option>
                          {session?.user?.role === 'ADMIN' && (
                            <option value="all">All Locations</option>
                          )}
                          {locations.map((location) => (
                            <option key={location.id} value={location.id}>
                              {location.name}
                            </option>
                          ))}
                        </select>
                        {session?.user?.role === 'MANAGER' && (
                          <p className="text-xs text-muted-foreground">
                            Managers can only manage their assigned location
                          </p>
                        )}
                      </div>
                    </div>

                    {selectedLocation ? (
                      <>
                        {/* Schedule Actions */}
                        <div className="flex items-center justify-between flex-wrap gap-4">
                          <div className="flex items-center gap-4">
                            <h2 className="text-lg font-semibold text-foreground">
                              Weekly Schedule
                            </h2>
                            <div className="flex items-center gap-2">
                              <Filter className="w-4 h-4 text-muted-foreground" />
                              <select
                                value={selectedEmployeeFilter || ''}
                                onChange={(e) => setSelectedEmployeeFilter(e.target.value || null)}
                                className="neu-input text-sm px-3 py-2"
                              >
                                <option value="">All Employees</option>
                                {/* Employee options will be populated from API */}
                              </select>
                            </div>
                          </div>

                          <button
                            onClick={() => setShiftModal({ isOpen: true })}
                            className="neu-button text-primary px-4 py-2 flex items-center gap-2"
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
                          selectedLocationId={selectedLocation}
                          refreshTrigger={refreshTrigger}
                        />
                      </>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground neu-flat p-8 rounded-xl">
                        <MapPin className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>Please select a location to view and manage the schedule.</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === 'templates' && (
              <TemplateManagement />
            )}

            {activeTab === 'locations' && (
              <LocationManagement />
            )}

            {activeTab === 'positions' && (
              <PositionManagement />
            )}

            {activeTab === 'employees' && (
              <div className="space-y-6">
                {/* Location Selector for Employee Tab */}
                {loadingLocations ? (
                  <div className="text-center py-4">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading locations...</p>
                  </div>
                ) : (
                  <div className="neu-flat p-4 rounded-xl">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-primary" />
                        <label className="text-sm font-medium text-foreground">
                          Filter by Location:
                        </label>
                      </div>
                      <select
                        value={selectedLocation || ''}
                        onChange={(e) => setSelectedLocation(e.target.value || null)}
                        className="neu-input px-4 py-2 flex-1 min-w-[200px]"
                        disabled={session?.user?.role === 'MANAGER'}
                      >
                        <option value="">Select a location</option>
                        {session?.user?.role === 'ADMIN' && (
                          <option value="all">All Locations</option>
                        )}
                        {locations.map((location) => (
                          <option key={location.id} value={location.id}>
                            {location.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-foreground">
                    Employee Management
                  </h2>
                  <button
                    onClick={() => setEmployeeModal({ isOpen: true })}
                    className="neu-button text-primary px-4 py-2 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Employee
                  </button>
                </div>

                {loadingEmployees ? (
                  <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-4 text-muted-foreground">Loading employees...</p>
                  </div>
                ) : employees.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground neu-flat p-8 rounded-xl">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No employees found. Add your first employee to get started.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {employees.map((employee) => (
                      <EmployeeCard
                        key={employee.id}
                        employee={employee}
                        onEdit={handleEmployeeEdit}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-foreground">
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
        defaultLocationId={selectedLocation || undefined}
        onSuccess={handleRefresh}
      />

      <EmployeeModal
        isOpen={employeeModal.isOpen}
        onClose={handleEmployeeModalClose}
        employee={employeeModal.employee}
        defaultLocationId={selectedLocation || undefined}
      />
    </div>
  );
}

// Employee Card Component
function EmployeeCard({
  employee,
  onEdit
}: {
  employee: Employee;
  onEdit: (employee: Employee) => void;
}) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    const loadPhoto = async () => {
      if (employee.profilePhoto) {
        try {
          const response = await fetch(`/api/files/${encodeURIComponent(employee.profilePhoto)}`);
          if (response.ok) {
            const data = await response.json();
            setPhotoUrl(data.url);
          } else {
            console.error('Failed to load profile photo');
          }
        } catch (error) {
          console.error('Failed to load profile photo:', error);
        }
      }
    };

    loadPhoto();
  }, [employee.profilePhoto]);

  return (
    <div className="neu-card p-4 hover:shadow-lg transition-shadow">
      <div className="flex items-start gap-4">
        {/* Profile Photo */}
        <div className="relative w-16 h-16 rounded-full overflow-hidden neu-pressed flex-shrink-0">
          {photoUrl ? (
            <Image
              src={photoUrl}
              alt={employee.name || 'Employee'}
              fill
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <UserCircle className="w-10 h-10 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* Employee Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-foreground truncate">
                {employee.name || 'Unnamed Employee'}
              </h3>
              <p className="text-sm text-muted-foreground truncate">
                {employee.email}
              </p>
            </div>
            <button
              onClick={() => onEdit(employee)}
              className="neu-button p-2 flex-shrink-0"
              title="Edit Employee"
            >
              <Edit className="w-4 h-4" />
            </button>
          </div>

          {/* Employee Number, Role, Location & Position */}
          <div className="mt-3 space-y-2">
            {employee.employeeNumber && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">ID:</span>
                <span className="font-medium">{employee.employeeNumber}</span>
              </div>
            )}

            {/* Role Badge */}
            {employee.role && (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${employee.role === 'ADMIN'
                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400'
                    : employee.role === 'MANAGER'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
                    }`}
                >
                  {employee.role === 'ADMIN' ? 'Administrator' : employee.role === 'MANAGER' ? 'Team Lead' : 'Employee'}
                </span>
              </div>
            )}

            {employee.location && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="w-3 h-3" />
                <span>{employee.location.name}</span>
              </div>
            )}

            {employee.position ? (
              <div className="inline-flex items-center gap-2 px-2 py-1 rounded-md text-xs font-medium"
                style={{
                  backgroundColor: `${employee.position.color}20`,
                  color: employee.position.color
                }}
              >
                {employee.position.name}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-2 py-1 rounded-md text-xs font-medium bg-muted text-muted-foreground">
                No Position Assigned
              </div>
            )}

            {employee.phone && (
              <div className="text-xs text-muted-foreground truncate">
                {employee.phone}
              </div>
            )}
          </div>

          {/* Status Badge */}
          {employee.isActive !== undefined && (
            <div className="mt-3">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${employee.isActive
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                }`}>
                {employee.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
