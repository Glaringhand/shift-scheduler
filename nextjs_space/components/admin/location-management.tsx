'use client';

import { useState, useEffect } from 'react';
import { Plus, MapPin, Phone, Edit, Trash2 } from 'lucide-react';
import { LocationModal } from '@/components/admin/location-modal';
import { ConfirmModal } from '@/components/admin/confirm-modal';
import toast from 'react-hot-toast';

interface Location {
    id: string;
    name: string;
    address?: string;
    phone?: string;
    isActive: boolean;
    _count?: {
        users: number;
        shifts: number;
    };
}

export function LocationManagement() {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingLocation, setEditingLocation] = useState<Location | undefined>(undefined);

    // Confirmation Modal State
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [locationToDelete, setLocationToDelete] = useState<{ id: string; name: string } | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const fetchLocations = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/locations?includeInactive=true');
            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            } else {
                toast.error('Failed to load locations');
            }
        } catch (error) {
            console.error('Error loading locations:', error);
            toast.error('Error loading locations');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLocations();
    }, []);

    const handleCreate = () => {
        setEditingLocation(undefined);
        setModalOpen(true);
    };

    const handleEdit = (location: Location) => {
        setEditingLocation(location);
        setModalOpen(true);
    };

    // We are not really deleting, just deactivating likely, but based on request simple delete is fine or maybe "make inactive" if they have data.
    // The user prompt was "create new locations", it didn't specify delete logic, but CRUD is standard.
    // For now, I'll allow edit/create. Deletion might be complex due to relations.
    // I will check if the user wanted delete. "create new locations... create new locations only for system admins"
    // I'll stick to Create/Edit for now to be safe with data integrity.

    const handleSuccess = () => {
        fetchLocations();
        setModalOpen(false);
    };

    const handleDeleteClick = (location: Location) => {
        setLocationToDelete({ id: location.id, name: location.name });
        setConfirmModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!locationToDelete) return;

        setDeleteLoading(true);
        try {
            const response = await fetch(`/api/locations/${locationToDelete.id}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                toast.success('Location deleted successfully');
                fetchLocations();
                setConfirmModalOpen(false);
                setLocationToDelete(null);
            } else {
                const data = await response.json();
                toast.error(data.error || 'Failed to delete location');
            }
        } catch (error) {
            console.error('Error deleting location:', error);
            toast.error('Error deleting location');
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-foreground">Location Management</h2>
                <button
                    onClick={handleCreate}
                    className="neu-button text-primary px-4 py-2 flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    Add Location
                </button>
            </div>

            {loading ? (
                <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-4 text-muted-foreground">Loading locations...</p>
                </div>
            ) : locations.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground neu-flat p-8 rounded-xl">
                    <MapPin className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No locations found. Add your first location provided you are an admin.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {locations.map((location) => (
                        <div key={location.id} className="neu-card p-6 flex flex-col h-full hover:shadow-lg transition-all">
                            <div className="flex items-start justify-between mb-4">
                                <div className="bg-primary/10 p-3 rounded-full">
                                    <MapPin className="w-6 h-6 text-primary" />
                                </div>
                                {!location.isActive && (
                                    <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">Inactive</span>
                                )}
                                <button
                                    onClick={() => handleEdit(location)}
                                    className="neu-button p-2 text-muted-foreground hover:text-primary transition-colors"
                                    title="Edit Location"
                                >
                                    <Edit className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDeleteClick(location)}
                                    className="neu-button p-2 text-muted-foreground hover:text-red-600 transition-colors"
                                    title="Delete Location"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <h3 className="text-xl font-bold mb-2 text-foreground">{location.name}</h3>

                            <div className="space-y-2 text-sm text-muted-foreground flex-1">
                                {location.address && (
                                    <p className="flex items-start gap-2">
                                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                        <span>{location.address}</span>
                                    </p>
                                )}
                                {location.phone && (
                                    <p className="flex items-center gap-2">
                                        <Phone className="w-4 h-4 flex-shrink-0" />
                                        <span>{location.phone}</span>
                                    </p>
                                )}
                            </div>

                            <div className="mt-6 pt-4 border-t border-border flex justify-between text-xs text-muted-foreground">
                                <div className="text-center">
                                    <span className="block font-semibold text-lg text-foreground">
                                        {location._count?.users || 0}
                                    </span>
                                    Users
                                </div>
                                <div className="text-center">
                                    <span className="block font-semibold text-lg text-foreground">
                                        {location._count?.shifts || 0}
                                    </span>
                                    Shifts
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )
            }

            <LocationModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                location={editingLocation}
                onSuccess={handleSuccess}
            />

            <ConfirmModal
                isOpen={confirmModalOpen}
                onClose={() => {
                    setConfirmModalOpen(false);
                    setLocationToDelete(null);
                }}
                onConfirm={handleConfirmDelete}
                title="Delete Location"
                message={`Are you sure you want to delete the location "${locationToDelete?.name}"?`}
                loading={deleteLoading}
            />
        </div >
    );
}
