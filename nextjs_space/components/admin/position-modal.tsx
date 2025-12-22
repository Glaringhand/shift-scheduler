'use client';

import { useState, useEffect } from 'react';
import { X, Save, Briefcase, Palette } from 'lucide-react';
import toast from 'react-hot-toast';

interface Position {
    id: string;
    name: string;
    description: string | null;
    color: string;
}

interface PositionModalProps {
    isOpen: boolean;
    onClose: () => void;
    position?: Position;
    onSuccess: () => void;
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

export function PositionModal({ isOpen, onClose, position, onSuccess }: PositionModalProps) {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        color: '#3B82F6',
        isActive: true,
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (position) {
            setFormData({
                name: position.name,
                description: position.description || '',
                color: position.color,
                isActive: true,
            });
        } else {
            setFormData({
                name: '',
                description: '',
                color: '#3B82F6',
                isActive: true,
            });
        }
    }, [position, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const url = position
                ? `/api/positions/${position.id}`
                : '/api/positions';

            const method = position ? 'PATCH' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                toast.success(position ? 'Position updated' : 'Position created');
                onSuccess();
            } else {
                const data = await response.json();
                toast.error(data.error || 'Operation failed');
            }
        } catch (error) {
            console.error('Error saving position:', error);
            toast.error('Error saving position');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div
                className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-blue-600" />
                        {position ? 'Edit Position' : 'New Position'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Position Name *
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="e.g. Senior Barista"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Description
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none h-20"
                            placeholder="Description of the role..."
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            <Palette className="w-4 h-4 inline mr-1" />
                            Color Tag
                        </label>
                        <div className="space-y-4 h-48 overflow-y-auto pr-2 custom-scrollbar">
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

                    <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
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
                                    {position ? 'Update Position' : 'Create Position'}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
