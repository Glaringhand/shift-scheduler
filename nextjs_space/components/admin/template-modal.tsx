
'use client';

import { useState, useEffect } from 'react';
import { X, Clock, MapPin, Palette, Save } from 'lucide-react';
import toast from 'react-hot-toast';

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
  isCore: boolean;
  location: any | null;
}

interface TemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  template?: ShiftTemplate;
  isAdmin?: boolean;
}

const colorCategories = {
  'Vibrant (Shining)': [
    '#3B82F6', // Blue
    '#10B981', // Green
    '#EF4444', // Red
    '#8B5CF6', // Purple
    '#F59E0B', // Yellow
    '#EC4899', // Pink
    '#06B6D4', // Cyan
    '#F97316', // Orange
  ],
  'Matte (Soft)': [
    '#64748B', // Slate
    '#FB7185', // Rose
    '#A78BFA', // Violet
    '#34D399', // Emerald
    '#60A5FA', // Blue
    '#FBBF24', // Amber
    '#A3A3A3', // Neutral
    '#818CF8', // Indigo
  ],
  'Clear (Light)': [
    '#E2E8F0', // Slate 200
    '#FECACA', // Red 200
    '#BFDBFE', // Blue 200
    '#BBF7D0', // Green 200
    '#E9D5FF', // Purple 200
    '#FDE68A', // Amber 200
    '#FBCFE8', // Pink 200
    '#BAE6FD', // Cyan 200
  ],
  'Dark (Strong)': [
    '#1E293B', // Slate 800
    '#991B1B', // Red 800
    '#1E40AF', // Blue 800
    '#065F46', // Green 800
    '#6B21A8', // Purple 800
    '#92400E', // Amber 800
    '#111827', // Gray 900
    '#831843', // Pink 900
  ]
};

export function TemplateModal({ isOpen, onClose, template, isAdmin = false }: TemplateModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    startTime: '',
    endTime: '',
    breakMinutes: 0,
    positionId: '',
    color: '#3B82F6',
    isCore: false,
  });

  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (template) {
        setFormData({
          name: template.name,
          startTime: template.startTime,
          endTime: template.endTime,
          breakMinutes: template.breakMinutes,
          positionId: template.position?.id || '',
          color: template.color,
          isCore: template.isCore || false,
        });
      } else {
        setFormData({
          name: '',
          startTime: '09:00',
          endTime: '17:00',
          breakMinutes: 30,
          positionId: '',
          color: '#3B82F6',
          isCore: false,
        });
      }
      fetchPositions();
    }
  }, [isOpen, template]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.startTime || !formData.endTime) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSaving(true);

    try {
      const url = template ? `/api/shift-templates/${template.id}` : '/api/shift-templates';
      const method = template ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          positionId: formData.positionId || null,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(template ? 'Template updated successfully' : 'Template created successfully');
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {template ? 'Edit Shift Template' : 'Create Shift Template'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-500 mt-2">Loading...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Template Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Morning Shift, Night Shift, Vacation"
                required
              />
            </div>

            {isAdmin && (
              <div className="flex items-center gap-2 bg-purple-50 p-4 rounded-lg border border-purple-100">
                <input
                  type="checkbox"
                  id="isCore"
                  checked={formData.isCore}
                  onChange={(e) => setFormData({ ...formData, isCore: e.target.checked })}
                  className="w-4 h-4 text-purple-600 rounded border-gray-300 focus:ring-purple-500"
                />
                <label htmlFor="isCore" className="text-sm font-medium text-purple-900 cursor-pointer">
                  Is Core Template? (Global - Visible to All Locations)
                </label>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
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

            <p className="text-xs text-muted-foreground flex items-center gap-1 -mt-2">
              <Clock className="w-3 h-3" />
              <span>Set Start and End time to be the same for 0-hour shifts (e.g., Unpaid Time Off).</span>
            </p>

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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="w-4 h-4 inline mr-1" />
                Default Position (optional)
              </label>
              <select
                value={formData.positionId}
                onChange={(e) => {
                  const selectedPosition = positions.find(p => p.id === e.target.value);
                  setFormData({
                    ...formData,
                    positionId: e.target.value,
                    color: selectedPosition?.color || formData.color
                  });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">None</option>
                {positions.map((position) => (
                  <option key={position.id} value={position.id}>
                    {position.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Palette className="w-4 h-4 inline mr-1" />
                Color
              </label>
              <div className="space-y-4">
                {Object.entries(colorCategories).map(([category, colors]) => (
                  <div key={category}>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                      {category}
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {colors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setFormData({ ...formData, color })}
                          className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${formData.color === color
                              ? 'border-gray-900 ring-2 ring-gray-300'
                              : 'border-transparent hover:border-gray-300'
                            }`}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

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
                    {template ? 'Update Template' : 'Create Template'}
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
