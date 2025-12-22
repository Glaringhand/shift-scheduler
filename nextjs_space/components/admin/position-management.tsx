'use client';

import { useState, useEffect } from 'react';
import { Plus, Briefcase, Edit, Trash2 } from 'lucide-react';
import { PositionModal } from '@/components/admin/position-modal';
import { ConfirmModal } from '@/components/admin/confirm-modal';
import toast from 'react-hot-toast';

interface Position {
    id: string;
    name: string;
    description: string | null;
    color: string;
    _count?: {
        shifts: number;
        // users might not be counted directly if not selected in findMany, but we can try
    };
}

export function PositionManagement() {
    const [positions, setPositions] = useState<Position[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPosition, setEditingPosition] = useState<Position | undefined>(undefined);

    // Confirmation Modal State
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [positionToDelete, setPositionToDelete] = useState<{ id: string; name: string } | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const fetchPositions = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/positions');
            if (response.ok) {
                const data = await response.json();
                // The API returns { positions: [...] }
                setPositions(data.positions || []);
            } else {
                toast.error('Failed to load positions');
            }
        } catch (error) {
            console.error('Error loading positions:', error);
            toast.error('Error loading positions');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPositions();
    }, []);

    const handleCreate = () => {
        setEditingPosition(undefined);
        setModalOpen(true);
    };

    const handleEdit = (position: Position) => {
        setEditingPosition(position);
        setModalOpen(true);
    };

    const handleSuccess = () => {
        fetchPositions();
        setModalOpen(false);
    };

    const handleDeleteClick = (position: Position) => {
        setPositionToDelete({ id: position.id, name: position.name });
        setConfirmModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!positionToDelete) return;

        setDeleteLoading(true);
        try {
            const response = await fetch(`/api/positions/${positionToDelete.id}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                toast.success('Position deleted successfully');
                fetchPositions();
                setConfirmModalOpen(false);
                setPositionToDelete(null);
            } else {
                const data = await response.json();
                toast.error(data.error || 'Failed to delete position');
            }
        } catch (error) {
            console.error('Error deleting position:', error);
            toast.error('Error deleting position');
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-foreground">Position Management</h2>
                <button
                    onClick={handleCreate}
                    className="neu-button text-primary px-4 py-2 flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    Add Position
                </button>
            </div>

            {loading ? (
                <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-4 text-muted-foreground">Loading positions...</p>
                </div>
            ) : positions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground neu-flat p-8 rounded-xl">
                    <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No positions found. Add your first position to categorize shifts.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {positions.map((position) => (
                        <div key={position.id} className="neu-card p-6 flex flex-col h-full hover:shadow-lg transition-all" style={{ borderLeft: `4px solid ${position.color}` }}>
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-3 rounded-full" style={{ backgroundColor: `${position.color}20` }}>
                                    <Briefcase className="w-6 h-6" style={{ color: position.color }} />
                                </div>
                                <button
                                    onClick={() => handleEdit(position)}
                                    className="neu-button p-2 text-muted-foreground hover:text-primary transition-colors"
                                    title="Edit Position"
                                >
                                    <Edit className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDeleteClick(position)}
                                    className="neu-button p-2 text-muted-foreground hover:text-red-600 transition-colors"
                                    title="Delete Position"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <h3 className="text-xl font-bold mb-2 text-foreground">{position.name}</h3>

                            <div className="space-y-2 text-sm text-muted-foreground flex-1">
                                {position.description ? (
                                    <p>{position.description}</p>
                                ) : (
                                    <p className="italic">No description provided</p>
                                )}
                            </div>

                            <div className="mt-6 pt-4 border-t border-border flex justify-between text-xs text-muted-foreground">
                                <div className="text-center">
                                    <span className="block font-semibold text-lg text-foreground">
                                        {position._count?.shifts || 0}
                                    </span>
                                    Recent Shifts
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )
            }

            <PositionModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                position={editingPosition}
                onSuccess={handleSuccess}
            />

            <ConfirmModal
                isOpen={confirmModalOpen}
                onClose={() => {
                    setConfirmModalOpen(false);
                    setPositionToDelete(null);
                }}
                onConfirm={handleConfirmDelete}
                title="Delete Position"
                message={`Are you sure you want to delete the position "${positionToDelete?.name}"? This will remove the position from all associated employees and shifts.`}
                loading={deleteLoading}
            />
        </div >
    );
}
