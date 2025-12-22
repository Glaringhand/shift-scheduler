'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Clock, Globe, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import { TemplateModal } from './template-modal';
import { ConfirmModal } from '@/components/admin/confirm-modal';

interface Position {
  id: string;
  name: string;
  color: string;
}

interface Location {
  id: string;
  name: string;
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
  location: Location | null;
}

export function TemplateManagement() {
  const { data: session } = useSession();
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<ShiftTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ShiftTemplate | undefined>();
  const [filterMode, setFilterMode] = useState<'ALL' | 'CORE' | 'LOCAL'>('ALL');

  // Confirmation Modal State
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (filterMode === 'ALL') {
      setFilteredTemplates(templates);
    } else if (filterMode === 'CORE') {
      setFilteredTemplates(templates.filter(t => t.isCore));
    } else {
      setFilteredTemplates(templates.filter(t => !t.isCore));
    }
  }, [templates, filterMode]);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/shift-templates');
      const data = await response.json();

      if (response.ok) {
        setTemplates(data || []);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (template: ShiftTemplate) => {
    // Only Admin can edit Core templates
    if (template.isCore && session?.user?.role !== 'ADMIN') {
      toast.error('Only Administrators can edit Core templates');
      return;
    }
    setSelectedTemplate(template);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setSelectedTemplate(undefined);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (template: ShiftTemplate) => {
    // Only Admin can delete Core templates
    if (template.isCore && session?.user?.role !== 'ADMIN') {
      toast.error('Only Administrators can delete Core templates');
      return;
    }
    setTemplateToDelete({ id: template.id, name: template.name });
    setConfirmModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!templateToDelete) return;

    setDeleteLoading(true);
    try {
      const response = await fetch(`/api/shift-templates/${templateToDelete.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Template deleted successfully');
        fetchTemplates();
        setConfirmModalOpen(false);
        setTemplateToDelete(null);
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to delete template');
      }
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    } finally {
      setDeleteLoading(false);
    }
  };

  const calculateDuration = (startTime: string, endTime: string, breakMinutes: number) => {
    // Special case for matching start/end time (0 hours)
    if (startTime === endTime) {
      return '0h 0m (Unpaid/Off)';
    }

    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    let totalMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);

    if (totalMinutes < 0) {
      totalMinutes += 24 * 60;
    }

    totalMinutes -= breakMinutes;

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours}h ${minutes}m`;
  };

  const canEdit = (template: ShiftTemplate) => {
    if (template.isCore) {
      return session?.user?.role === 'ADMIN';
    }
    return true; // Local templates can be edited by Managers (who can see them) and Admins
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Shift Templates</h2>
          <p className="text-gray-600 mt-1">
            Manage Core (Global) and Local shift templates
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setFilterMode('ALL')}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-all ${filterMode === 'ALL' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilterMode('CORE')}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-all ${filterMode === 'CORE' ? 'bg-white shadow text-purple-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Core
            </button>
            <button
              onClick={() => setFilterMode('LOCAL')}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-all ${filterMode === 'LOCAL' ? 'bg-white shadow text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Local
            </button>
          </div>
          <button
            onClick={handleCreate}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Create
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-500 mt-4">Loading templates...</p>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No templates found</h3>
          <p className="text-gray-600 mb-6">
            {filterMode === 'ALL' ? 'Create your first shift template to speed up scheduling' : `No ${filterMode.toLowerCase()} templates found`}
          </p>
          {filterMode === 'ALL' && (
            <button
              onClick={handleCreate}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create Template
            </button>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <div
              key={template.id}
              className={`bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-shadow relative overflow-hidden ${template.isCore ? 'border-purple-200 bg-purple-50/30' : 'border-gray-200'}`}
            >
              {template.isCore ? (
                <div className="absolute top-0 right-0 bg-purple-100 text-purple-700 text-xs font-bold px-2 py-1 rounded-bl-lg border-b border-l border-purple-200 flex items-center gap-1">
                  <Globe className="w-3 h-3" /> CORE
                </div>
              ) : (
                <div className="absolute top-0 right-0 bg-gray-100 text-gray-600 text-xs font-bold px-2 py-1 rounded-bl-lg border-b border-l border-gray-200 flex items-center gap-1 max-w-[50%] truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{template.location?.name || 'Local'}</span>
                </div>
              )}

              <div className="flex items-start justify-between mb-4 mt-2">
                <div className="flex-1 pr-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate" title={template.name}>
                    {template.name}
                  </h3>
                  {template.position && (
                    <span className="text-sm text-gray-600 block truncate">
                      {template.position.name}
                    </span>
                  )}
                </div>
                <div
                  className="w-6 h-6 rounded-full border-2 border-gray-200 shrink-0"
                  style={{ backgroundColor: template.color }}
                  title="Template color"
                />
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span>
                    {template.startTime} - {template.endTime}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Break: {template.breakMinutes} min</span>
                  <span>•</span>
                  <span className={`font-medium ${template.startTime === template.endTime ? 'text-red-500' : 'text-gray-900'}`}>
                    {calculateDuration(template.startTime, template.endTime, template.breakMinutes)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <button
                  onClick={() => handleEdit(template)}
                  disabled={!canEdit(template)}
                  className={`flex-1 px-3 py-2 rounded-lg transition-colors flex items-center justify-center gap-2 ${canEdit(template) ? 'text-gray-700 bg-gray-100 hover:bg-gray-200' : 'text-gray-400 bg-gray-50 cursor-not-allowed'}`}
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteClick(template)}
                  disabled={!canEdit(template)}
                  className={`flex-1 px-3 py-2 rounded-lg transition-colors flex items-center justify-center gap-2 ${canEdit(template) ? 'text-red-700 bg-red-50 hover:bg-red-100' : 'text-gray-400 bg-gray-50 cursor-not-allowed'}`}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => {
          setConfirmModalOpen(false);
          setTemplateToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Template"
        message={`Are you sure you want to delete the template "${templateToDelete?.name}"? This action cannot be undone.`}
        loading={deleteLoading}
      />

      <TemplateModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTemplate(undefined);
          fetchTemplates(); // Refresh after modal close
        }}
        template={selectedTemplate}
        isAdmin={session?.user?.role === 'ADMIN'}
      />
    </div >
  );
}
