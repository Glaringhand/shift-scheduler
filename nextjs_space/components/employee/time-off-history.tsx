
'use client';

import { useState, useEffect } from 'react';
import { Clock, Check, X, MessageSquare } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface TimeOffRequest {
  id: string;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'DENIED';
  adminNotes: string | null;
  createdAt: string;
}

export function TimeOffHistory() {
  const [requests, setRequests] = useState<TimeOffRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchRequests = async () => {
    try {
      const params = filter !== 'all' ? `?status=${filter}` : '';
      const response = await fetch(`/api/time-off${params}`);
      const data = await response.json();

      if (response.ok) {
        setRequests(data.timeOffRequests || []);
      } else {
        console.error('Error fetching requests:', data.error);
      }
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Check className="w-5 h-5 text-green-600" />;
      case 'DENIED':
        return <X className="w-5 h-5 text-red-600" />;
      case 'PENDING':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      default:
        return <Clock className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'DENIED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const calculateDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const timeDiff = end.getTime() - start.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className="h-4 bg-gray-200 rounded w-32"></div>
              <div className="h-6 bg-gray-200 rounded w-20"></div>
            </div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded w-full"></div>
              <div className="h-3 bg-gray-200 rounded w-3/4"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex bg-gray-100 rounded-lg p-1">
          {['all', 'pending', 'approved', 'denied'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 text-sm font-medium rounded-md capitalize transition-colors ${
                filter === status
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Requests List */}
      <div className="space-y-4">
        {requests?.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No time-off requests</h3>
            <p className="text-gray-500">
              {filter === 'all' 
                ? 'You haven\'t submitted any time-off requests yet' 
                : `No ${filter} requests found`}
            </p>
          </div>
        ) : (
          requests?.map((request) => (
            <div
              key={request?.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  {getStatusIcon(request?.status || '')}
                  <div>
                    <h4 className="text-lg font-medium text-gray-900">
                      Time Off Request
                    </h4>
                    <p className="text-sm text-gray-500">
                      Submitted on {formatDate(new Date(request?.createdAt || ''))}
                    </p>
                  </div>
                </div>
                
                <span
                  className={`px-3 py-1 text-xs font-medium rounded-full border ${getStatusColor(
                    request?.status || ''
                  )}`}
                >
                  {request?.status}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Date Range</p>
                  <p className="font-medium">
                    {formatDate(new Date(request?.startDate || ''))} -{' '}
                    {formatDate(new Date(request?.endDate || ''))}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {calculateDays(request?.startDate || '', request?.endDate || '')} day(s)
                  </p>
                </div>
              </div>

              {request?.reason && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-1">Your Reason</p>
                  <p className="text-gray-900 bg-gray-50 rounded-lg p-3">{request?.reason}</p>
                </div>
              )}

              {request?.adminNotes && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                    <MessageSquare className="w-4 h-4" />
                    Admin Response
                  </p>
                  <p className={`rounded-lg p-3 ${
                    request?.status === 'APPROVED' ? 'bg-green-50 text-green-900' : 
                    request?.status === 'DENIED' ? 'bg-red-50 text-red-900' : 
                    'bg-blue-50 text-blue-900'
                  }`}>
                    {request?.adminNotes}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
