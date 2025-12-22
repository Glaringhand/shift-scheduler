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
        <div className="flex bg-muted rounded-lg p-1">
          {['all', 'pending', 'approved', 'denied'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 text-sm font-medium rounded-md capitalize transition-all ${filter === status
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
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
          <div className="text-center py-12 neu-flat rounded-xl">
            <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-medium text-foreground mb-2">No time-off requests</h3>
            <p className="text-muted-foreground">
              {filter === 'all'
                ? 'You haven\'t submitted any time-off requests yet'
                : `No ${filter} requests found`}
            </p>
          </div>
        ) : (
          requests?.map((request) => (
            <div
              key={request?.id}
              className="neu-card p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${getStatusColor(request?.status || '').split(' ')[0]}`}>
                    {getStatusIcon(request?.status || '')}
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-foreground">
                      Time Off Request
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Submitted on {formatDate(new Date(request?.createdAt || ''))}
                    </p>
                  </div>
                </div>

                <span
                  className={`neu-badge px-3 py-1 text-xs font-bold rounded-full ${request?.status === 'APPROVED' ? 'text-green-700 bg-green-100' :
                      request?.status === 'DENIED' ? 'text-red-700 bg-red-100' :
                        'text-yellow-700 bg-yellow-100'
                    }`}
                >
                  {request?.status}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div className="neu-pressed p-4 rounded-lg">
                  <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Date Range</p>
                  <div className="flex items-baseline gap-2">
                    <p className="font-semibold text-foreground text-lg">
                      {formatDate(new Date(request?.startDate || ''))} -{' '}
                      {formatDate(new Date(request?.endDate || ''))}
                    </p>
                    <span className="text-xs text-primary font-medium bg-primary/10 px-2 py-0.5 rounded-full">
                      {calculateDays(request?.startDate || '', request?.endDate || '')} day(s)
                    </span>
                  </div>
                </div>
              </div>

              {request?.reason && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Your Reason</p>
                  <p className="text-foreground bg-muted/30 rounded-lg p-3 border border-border/50">
                    {request?.reason}
                  </p>
                </div>
              )}

              {request?.adminNotes && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1 uppercase tracking-wider">
                    <MessageSquare className="w-3 h-3" />
                    Admin Response
                  </p>
                  <div className={`rounded-lg p-4 border ${request?.status === 'APPROVED' ? 'bg-green-50/50 border-green-100 text-green-900' :
                      request?.status === 'DENIED' ? 'bg-red-50/50 border-red-100 text-red-900' :
                        'bg-blue-50/50 border-blue-100 text-blue-900'
                    }`}>
                    {request?.adminNotes}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
