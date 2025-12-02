
'use client';

import { useState, useEffect } from 'react';
import { X, User, Mail, Phone, Save, Send, MapPin, Calendar, Hash, MessageSquare, Upload, Image as ImageIcon, Link as LinkIcon, Shield, Lock, Copy, UserX, Trash2, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Image from 'next/image';
import { useSession } from 'next-auth/react';

interface Employee {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  employeeNumber: string | null;
  hireDate: Date | string | null;
  profilePhoto: string | null;
  contactInfo: string | null;
  notes: string | null;
  positionId: string | null;
  locationId?: string | null;
  role?: string;
  isActive?: boolean;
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

interface Position {
  id: string;
  name: string;
  color: string;
}

interface Location {
  id: string;
  name: string;
  address?: string;
  phone?: string;
}

interface EmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee?: Employee;
  defaultLocationId?: string;
  onSuccess?: () => void;
}

export function EmployeeModal({ isOpen, onClose, employee, defaultLocationId, onSuccess }: EmployeeModalProps) {
  const { data: session } = useSession() || {};
  const [formData, setFormData] = useState({
    name: employee?.name || '',
    email: employee?.email || '',
    phone: employee?.phone || '',
    employeeNumber: employee?.employeeNumber || '',
    hireDate: employee?.hireDate ? new Date(employee.hireDate).toISOString().split('T')[0] : '',
    contactInfo: employee?.contactInfo || '',
    notes: employee?.notes || '',
    positionId: employee?.positionId || '',
    locationId: employee?.locationId || '',
    role: employee?.role || 'EMPLOYEE',
    password: '',
    sendInvite: !employee,
  });
  
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [positions, setPositions] = useState<Position[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingResetLink, setSendingResetLink] = useState(false);
  const [resetLink, setResetLink] = useState<string | null>(null);

  // Fetch positions, locations and load photo when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchPositions();
      fetchLocations();
      if (employee?.profilePhoto) {
        loadProfilePhoto(employee.profilePhoto);
      }
    }
  }, [isOpen, employee]);

  // Update form data when employee changes
  useEffect(() => {
    if (employee) {
      setFormData({
        name: employee.name || '',
        email: employee.email || '',
        phone: employee.phone || '',
        employeeNumber: employee.employeeNumber || '',
        hireDate: employee.hireDate ? new Date(employee.hireDate).toISOString().split('T')[0] : '',
        contactInfo: employee.contactInfo || '',
        notes: employee.notes || '',
        positionId: employee.positionId || '',
        locationId: employee.locationId || '',
        role: employee.role || 'EMPLOYEE',
        password: '',
        sendInvite: false,
      });
      setProfilePhoto(null);
      setProfilePhotoPreview(null);
      setRemovePhoto(false);
    } else {
      // Reset form for new employee
      setFormData({
        name: '',
        email: '',
        phone: '',
        employeeNumber: '',
        hireDate: '',
        contactInfo: '',
        notes: '',
        positionId: '',
        locationId: defaultLocationId || '',
        role: 'EMPLOYEE',
        password: '',
        sendInvite: true,
      });
      setProfilePhoto(null);
      setProfilePhotoPreview(null);
      setCurrentPhotoUrl(null);
      setRemovePhoto(false);
    }
  }, [employee]);

  const loadProfilePhoto = async (photoKey: string) => {
    try {
      const response = await fetch(`/api/files/${encodeURIComponent(photoKey)}`);
      if (response.ok) {
        const data = await response.json();
        setCurrentPhotoUrl(data.url);
      } else {
        console.error('Error loading profile photo');
      }
    } catch (error) {
      console.error('Error loading profile photo:', error);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Photo must be less than 5MB');
        return;
      }
      setProfilePhoto(file);
      setRemovePhoto(false);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setProfilePhoto(null);
    setProfilePhotoPreview(null);
    setCurrentPhotoUrl(null);
    setRemovePhoto(true);
  };

  const fetchPositions = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/positions');
      const data = await response.json();
      
      if (response.ok) {
        setPositions(data.positions || []);
      }
    } catch (error) {
      console.error('Error fetching positions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const response = await fetch('/api/locations');
      const data = await response.json();
      
      if (response.ok) {
        setLocations(data || []);
      }
    } catch (error) {
      console.error('Error fetching locations:', error);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!employee) return;
    
    setSendingResetLink(true);
    try {
      const response = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: employee.id }),
      });

      const data = await response.json();

      if (response.ok) {
        setResetLink(data.resetLink);
        toast.success('Password reset link generated!', { duration: 4000 });
      } else {
        toast.error(data.error || 'Failed to generate reset link');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setSendingResetLink(false);
    }
  };

  const handleCopyResetLink = () => {
    if (resetLink) {
      navigator.clipboard.writeText(resetLink);
      toast.success('Reset link copied to clipboard!');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email) {
      toast.error('Name and email are required');
      return;
    }

    if (!formData.positionId) {
      toast.error('Position is required');
      return;
    }

    if (!formData.locationId) {
      toast.error('Location is required');
      return;
    }

    // Require password for new employees
    if (!employee && !formData.password) {
      toast.error('Password is required for new employees');
      return;
    }

    // Validate password strength
    if (!employee && formData.password && formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setSaving(true);

    try {
      const url = employee ? `/api/employees/${employee.id}` : '/api/employees';
      const method = employee ? 'PUT' : 'POST';

      // Use FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('positionId', formData.positionId);
      formDataToSend.append('locationId', formData.locationId);
      formDataToSend.append('role', formData.role);
      formDataToSend.append('employeeNumber', formData.employeeNumber);
      formDataToSend.append('hireDate', formData.hireDate);
      formDataToSend.append('contactInfo', formData.contactInfo);
      formDataToSend.append('notes', formData.notes);
      formDataToSend.append('isActive', 'true');
      
      // Add password for new employees
      if (!employee && formData.password) {
        formDataToSend.append('password', formData.password);
      }
      
      if (profilePhoto) {
        formDataToSend.append('profilePhoto', profilePhoto);
      }
      
      if (removePhoto) {
        formDataToSend.append('removePhoto', 'true');
      }

      const response = await fetch(url, {
        method,
        body: formDataToSend,
      });

      const data = await response.json();

      if (response.ok) {
        if (employee) {
          toast.success('Employee updated successfully');
        } else {
          toast.success('Employee created successfully! Password has been set.');
        }
        
        if (onSuccess) {
          onSuccess();
        }
        onClose();
        // Refresh the page to update the employee list
        window.location.reload();
      } else {
        toast.error(data.error || 'Something went wrong');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!employee) return;

    const action = employee.isActive ? 'deactivate' : 'activate';
    const confirmMessage = employee.isActive 
      ? `Are you sure you want to deactivate ${employee.name || employee.email}? They will not be able to login and will not appear on schedules.`
      : `Are you sure you want to activate ${employee.name || employee.email}?`;

    if (!confirm(confirmMessage)) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/employees/${employee.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !employee.isActive }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message || `Employee ${action}d successfully`);
        if (onSuccess) {
          onSuccess();
        }
        onClose();
        window.location.reload();
      } else {
        toast.error(data.error || 'Something went wrong');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!employee) return;

    const confirmMessage = `⚠️ WARNING: Are you sure you want to PERMANENTLY DELETE ${employee.name || employee.email}?\n\nThis will:\n- Delete the employee from the database\n- Delete all their shifts\n- Delete all their time-off requests\n- Delete their profile photo\n\nThis action CANNOT be undone!`;

    if (!confirm(confirmMessage)) return;

    // Double confirmation for safety
    const doubleConfirm = prompt(`Type "DELETE" in capital letters to confirm permanent deletion of ${employee.name || employee.email}:`);
    if (doubleConfirm !== 'DELETE') {
      toast.error('Deletion cancelled');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/employees/${employee.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message || 'Employee deleted successfully');
        if (onSuccess) {
          onSuccess();
        }
        onClose();
        window.location.reload();
      } else {
        toast.error(data.error || 'Something went wrong');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  // Check if MANAGER is trying to create a new employee
  const isManager = session?.user?.role === 'MANAGER';
  const isCreatingNew = !employee;
  
  if (isManager && isCreatingNew) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Access Restricted</h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="space-y-4">
            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-sm text-gray-700">
                <strong>Team Leads cannot create new employees.</strong>
              </p>
              <p className="text-sm text-gray-600 mt-2">
                Only Administrators can create new employee accounts. As a Team Lead, you can:
              </p>
              <ul className="text-sm text-gray-600 mt-2 ml-4 list-disc space-y-1">
                <li>Edit existing employee information</li>
                <li>Generate password reset links for employees</li>
                <li>Manage schedules for your location</li>
              </ul>
            </div>
            <button
              onClick={onClose}
              className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {employee ? 'Edit Employee' : 'Add New Employee'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          {/* Profile Photo */}
          <div className="flex items-start gap-6 pb-6 border-b border-gray-200">
            <div className="flex flex-col items-center gap-3">
              <div className="relative w-32 h-32 rounded-full overflow-hidden bg-gray-100 border-2 border-gray-300">
                {profilePhotoPreview || currentPhotoUrl ? (
                  <Image
                    src={profilePhotoPreview || currentPhotoUrl || ''}
                    alt="Profile"
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-200">
                    <User className="w-12 h-12 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <label className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 inline mr-1" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {(currentPhotoUrl || profilePhotoPreview) && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3 py-1.5 text-sm bg-red-100 hover:bg-red-200 text-red-600 rounded-lg transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-500 text-center">Max 5MB<br/>JPG, PNG, GIF</p>
            </div>

            <div className="flex-1 grid grid-cols-2 gap-4">
              {/* Name */}
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <User className="w-4 h-4 inline mr-1" />
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter full name"
                  required
                />
              </div>

              {/* Employee Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Hash className="w-4 h-4 inline mr-1" />
                  Employee Number
                </label>
                <input
                  type="text"
                  value={formData.employeeNumber}
                  onChange={(e) => setFormData({ ...formData, employeeNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Auto-generated if empty"
                />
                <p className="text-xs text-gray-500 mt-1">Leave empty to auto-generate (EMP001, EMP002, etc.)</p>
              </div>

              {/* Hire Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Hire Date
                </label>
                <input
                  type="date"
                  value={formData.hireDate}
                  onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-2 gap-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4 inline mr-1" />
                Work Email *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="email@company.com"
                required
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Phone className="w-4 h-4 inline mr-1" />
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="(555) 123-4567"
              />
            </div>
          </div>

          {/* Role and Password (for new employees) */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 space-y-4">
            <h3 className="text-sm font-medium text-blue-800 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Access & Security
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              {/* Role */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Shield className="w-4 h-4 inline mr-1" />
                  User Role *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="EMPLOYEE">Employee</option>
                  <option value="MANAGER">Team Lead</option>
                  <option value="ADMIN">Administrator</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {formData.role === 'EMPLOYEE' && 'View schedules, make time-off requests'}
                  {formData.role === 'MANAGER' && 'Create/modify schedules, approve requests'}
                  {formData.role === 'ADMIN' && 'Full access, override everything'}
                </p>
              </div>

              {/* Password (only for new employees) */}
              {!employee && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Lock className="w-4 h-4 inline mr-1" />
                    Initial Password *
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Min. 6 characters"
                    required
                    minLength={6}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    User can change password later
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MapPin className="w-4 h-4 inline mr-1" />
              Location *
            </label>
            {loading ? (
              <div className="text-sm text-gray-500">Loading locations...</div>
            ) : (
              <select
                value={formData.locationId}
                onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select a location...</option>
                {locations?.map((location) => (
                  <option key={location?.id} value={location?.id}>
                    {location?.name}
                  </option>
                ))}
              </select>
            )}
            <p className="text-xs text-gray-500 mt-1">
              Primary work location for this employee
            </p>
          </div>

          {/* Position */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <User className="w-4 h-4 inline mr-1" />
              Default Position *
            </label>
            {loading ? (
              <div className="text-sm text-gray-500">Loading positions...</div>
            ) : (
              <select
                value={formData.positionId}
                onChange={(e) => setFormData({ ...formData, positionId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select a position...</option>
                {positions?.map((position) => (
                  <option key={position?.id} value={position?.id}>
                    {position?.name}
                  </option>
                ))}
              </select>
            )}
            <p className="text-xs text-gray-500 mt-1">
              This position will be automatically assigned when creating shifts
            </p>
          </div>

          {/* Additional Contact Info */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <LinkIcon className="w-4 h-4 inline mr-1" />
              Other Contact Methods
            </label>
            <textarea
              value={formData.contactInfo}
              onChange={(e) => setFormData({ ...formData, contactInfo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={2}
              placeholder="Emergency contact, alternate phone, etc."
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MessageSquare className="w-4 h-4 inline mr-1" />
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Add any notes about this employee..."
            />
          </div>

          {/* Password Reset (for existing employees only) */}
          {employee && (
            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-yellow-800 mb-1">Password Reset</h3>
                  <p className="text-xs text-yellow-700">
                    Generate a secure link for this employee to reset their password
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSendPasswordReset}
                  disabled={sendingResetLink}
                  className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-400 text-white rounded-lg transition-colors flex items-center gap-2 text-sm"
                >
                  {sendingResetLink ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Generate Reset Link
                    </>
                  )}
                </button>
              </div>
              
              {/* Show generated link */}
              {resetLink && (
                <div className="flex items-center gap-2 p-3 bg-white rounded-lg border border-yellow-300">
                  <code className="flex-1 text-xs text-gray-700 break-all">
                    {resetLink}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyResetLink}
                    className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors flex items-center gap-1 text-xs whitespace-nowrap"
                  >
                    <Copy className="w-3 h-3" />
                    Copy
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Employee Management Actions - Only for existing employees */}
          {employee && (
            <div className="space-y-3 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700">Employee Management</h3>
              <div className="flex gap-3">
                {/* Deactivate/Activate Button - visible to MANAGER and ADMIN */}
                {(session?.user?.role === 'ADMIN' || session?.user?.role === 'MANAGER') && (
                  <button
                    type="button"
                    onClick={handleToggleActive}
                    disabled={saving}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                      employee.isActive
                        ? 'bg-orange-600 hover:bg-orange-700 text-white'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    } disabled:opacity-50`}
                  >
                    {employee.isActive ? (
                      <>
                        <UserX className="w-4 h-4" />
                        Deactivate Employee
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Activate Employee
                      </>
                    )}
                  </button>
                )}

                {/* Delete Button - only visible to ADMIN */}
                {session?.user?.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={saving}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Permanently
                  </button>
                )}
              </div>
              {!employee.isActive && (
                <p className="text-sm text-orange-600 bg-orange-50 p-2 rounded">
                  ⚠️ This employee is currently deactivated and cannot login or appear on schedules.
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {employee ? 'Update Employee' : 'Create Employee'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}