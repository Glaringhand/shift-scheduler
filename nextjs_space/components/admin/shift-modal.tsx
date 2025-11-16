
'use client';

import { useState, useEffect } from 'react';
import { X, Clock, User, MapPin, Palette, Save } from 'lucide-react';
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

interface Employee {
  id: string;
  name: string | null;
  email: string;
  positionId: string | null;
  position?: {
    id: string;
    name: string;
    color: string;
  };
}

interface Position {
  id: string;
  name: string;
  color: string;
}

interface ShiftTemplate {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  color: string;
  position: Position | null;
}

interface ShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift?: Shift;
  defaultDate?: Date;
  defaultEmployeeId?: string;
  onSuccess?: () => void;
}

const colorOptions = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#F59E0B', // Yellow
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
];

export function ShiftModal({ isOpen, onClose, shift, defaultDate, defaultEmployeeId, onSuccess }: ShiftModalProps) {
  const [formData, setFormData] = useState({
    date: '',
    startTime: '',
    endTime: '',
    breakMinutes: 0,
    employeeId: '',
    positionId: '',
    notes: '',
    color: '#3B82F6',
    status: 'DRAFT' as 'DRAFT' | 'PUBLISHED',
  });
  
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      if (shift) {
        // Edit mode
        setFormData({
          date: shift.date.split('T')[0],
          startTime: shift.startTime,
          endTime: shift.endTime,
          breakMinutes: shift.breakMinutes,
          employeeId: shift.employee.id,
          positionId: shift.position.id,
          notes: shift.notes || '',
          color: shift.color,
          status: shift.status,
        });
      } else {
        // Create mode
        setFormData({
          date: defaultDate ? defaultDate.toISOString().split('T')[0] : '',
          startTime: '09:00',
          endTime: '17:00',
          breakMinutes: 30,
          employeeId: defaultEmployeeId || '',
          positionId: '',
          notes: '',
          color: '#3B82F6',
          status: 'DRAFT',
        });
      }
      fetchData();
    }
  }, [isOpen, shift, defaultDate, defaultEmployeeId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [employeesRes, positionsRes, templatesRes] = await Promise.all([
        fetch('/api/employees'),
        fetch('/api/positions'),
        fetch('/api/shift-templates'),
      ]);

      const [employeesData, positionsData, templatesData] = await Promise.all([
        employeesRes.json(),
        positionsRes.json(),
        templatesRes.json(),
      ]);

      if (employeesRes.ok) {
        const empData = employeesData.employees || [];
        setEmployees(empData);
        
        // If creating a new shift and employee is preselected, auto-set their position
        if (!shift && defaultEmployeeId && empData.length > 0) {
          const selectedEmployee = empData.find((emp: any) => emp.id === defaultEmployeeId);
          if (selectedEmployee?.positionId) {
            setFormData(prev => ({
              ...prev,
              positionId: selectedEmployee.positionId,
              color: selectedEmployee.position?.color || prev.color,
            }));
          }
        }
      }

      if (positionsRes.ok) {
        setPositions(positionsData.positions || []);
      }

      if (templatesRes.ok) {
        setTemplates(templatesData || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Auto-update position when employee changes
  useEffect(() => {
    if (formData.employeeId && employees.length > 0) {
      const selectedEmployee = employees.find(emp => emp.id === formData.employeeId);
      if (selectedEmployee?.positionId && !shift) { // Only auto-update for new shifts
        setFormData(prev => ({
          ...prev,
          positionId: selectedEmployee.positionId || prev.positionId,
          color: selectedEmployee.position?.color || prev.color,
        }));
      }
    }
  }, [formData.employeeId, employees]);

  const handleTemplateSelect = (templateId: string) => {
    if (!templateId) return;
    
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setFormData({
        ...formData,
        startTime: template.startTime,
        endTime: template.endTime,
        breakMinutes: template.breakMinutes,
        color: template.color,
        // Don't override position if employee is already selected with their own position
        // Only use template position if no employee selected yet
        ...(formData.employeeId ? {} : { positionId: template.position?.id || formData.positionId }),
      });
      
      toast.success(`✓ Applied template: ${template.name}`);
      setSelectedTemplate(''); // Reset selection after applying
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.date || !formData.startTime || !formData.endTime || !formData.employeeId || !formData.positionId) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSaving(true);

    try {
      const url = shift ? `/api/shifts/${shift.id}` : '/api/shifts';
      const method = shift ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(shift ? 'Shift updated successfully' : 'Shift created successfully');
        onClose();
        // Trigger refresh in parent component
        if (onSuccess) {
          onSuccess();
        }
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {shift ? 'Edit Shift' : 'Create New Shift'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Template Selector Banner - Top Section */}
        {!shift && templates.length > 0 && (
          <div className="bg-gradient-to-r from-gray-800 via-gray-900 to-black px-6 py-4 border-b border-gray-700">
            <div className="flex items-center gap-3">
              <div className="text-white text-sm font-medium min-w-fit">
                Quick Assign Template:
              </div>
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="flex-1 px-3 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg text-white text-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all hover:bg-white/20"
              >
                <option value="" className="bg-gray-800 text-white">Select a template...</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id} className="bg-gray-800 text-white">
                    {template.name} ({template.startTime} - {template.endTime}) - {template.position?.name || 'Any Position'}
                  </option>
                ))}
              </select>
              {selectedTemplate && (
                <button
                  type="button"
                  onClick={() => handleTemplateSelect(selectedTemplate)}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors shadow-lg whitespace-nowrap"
                >
                  ✓ Accept & Apply
                </button>
              )}
            </div>
            {selectedTemplate && (
              <p className="text-xs text-white/70 mt-2">
                Click "Accept & Apply" to load this template's configuration
              </p>
            )}
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-500 mt-2">Loading...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
            {/* Date and Time */}
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date *
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Time *
                </label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Time *
                </label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            {/* Break Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Clock className="w-4 h-4 inline mr-1" />
                Break Duration (minutes)
              </label>
              <input
                type="number"
                value={formData.breakMinutes}
                onChange={(e) => setFormData({ ...formData, breakMinutes: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="15"
              />
            </div>

            {/* Employee and Position */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <User className="w-4 h-4 inline mr-1" />
                  Employee *
                </label>
                <select
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select employee...</option>
                  {employees?.map((employee) => (
                    <option key={employee?.id} value={employee?.id}>
                      {employee?.name} ({employee?.email})
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-1" />
                  Position (Auto-assigned) *
                </label>
                {formData.employeeId && formData.positionId ? (
                  <div className="w-full px-3 py-2 border border-gray-300 bg-gray-50 rounded-lg flex items-center justify-between">
                    <span className="text-gray-700">
                      {positions?.find(p => p.id === formData.positionId)?.name || 'Loading...'}
                    </span>
                    <span 
                      className="w-4 h-4 rounded-full shadow-sm" 
                      style={{ backgroundColor: formData.color }}
                    ></span>
                  </div>
                ) : (
                  <div className="w-full px-3 py-2 border border-gray-300 bg-gray-50 rounded-lg text-gray-400">
                    {formData.employeeId ? 'Loading position...' : 'Select an employee first'}
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Position is automatically assigned from employee profile
                </p>
              </div>
            </div>

            {/* Color */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Palette className="w-4 h-4 inline mr-1" />
                Color
              </label>
              <div className="flex gap-2 flex-wrap">
                {colorOptions?.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-8 h-8 rounded-full border-2 ${
                      formData.color === color ? 'border-gray-400' : 'border-gray-200'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Add any notes for this shift..."
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'DRAFT' | 'PUBLISHED' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </div>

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
                    {shift ? 'Update Shift' : 'Create Shift'}
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
