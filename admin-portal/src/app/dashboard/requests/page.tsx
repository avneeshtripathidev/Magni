"use client";
import { useConfirm } from '@/components/ui/ConfirmProvider';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@database/connection/supabase-admin';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CalendarCheck, Search, Loader2, ChevronLeft, ChevronRight, Info, X, MapPin, Calendar, User, Mic2, CheckCircle2, XCircle, AlertCircle, Eye, Trash2, SortAsc, SortDesc, Phone, Mail, Clock, Star, Trophy, Music, Download, ArrowLeft } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', color: 'bg-amber-50 text-amber-600' },
  { value: 'cancelled', label: 'Archived', color: 'bg-rose-50 text-rose-600' },
];

const getStatusBadge = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'confirmed':
      return { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200/50', icon: CheckCircle2 };
    case 'pending':
      return { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200/50', icon: AlertCircle };
    case 'cancelled':
      return { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-200/50', icon: XCircle };
    default:
      return { bg: 'bg-slate-50', text: 'text-slate-500', border: 'border-slate-200/50', icon: AlertCircle };
  }
};

const getLeadSourceBadge = (r: any) => {
  if (!r) return { label: '🌐 Main Site', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' };

  const srcForm = (r.source_form || '').toLowerCase();
  const bSrc = (r.booking_source || '').toLowerCase();
  const notes = (r.notes || '').toLowerCase();
  const ref = (r.reference_code || '').toLowerCase();
  const utm = (r.utm_source || '').toLowerCase();
  const utmMedium = (r.utm_medium || '').toLowerCase();

  // STRICT GOOGLE ADS: Real click ID or paid medium. If organic medium, it is NOT Google Ads!
  const hasAdClickId = !!(r.gclid || r.gbraid || r.wbraid);
  const isPaidMedium = /^(cpc|ppc|paid|google_ad|paidsearch|ad)$/i.test(utmMedium);
  const isGoogleAd = (hasAdClickId || (utm.includes('google') && isPaidMedium)) && utmMedium !== 'organic';

  if (isGoogleAd) {
    return {
      label: '🎯 Google Ads',
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200'
    };
  }

  // ORGANIC SEARCH: Free search from Google / Bing
  const isOrganic = utmMedium === 'organic' || srcForm.includes('[organic search]') || (r.referrer && r.referrer.includes('google.'));
  if (isOrganic) {
    return {
      label: '🌐 Organic Search',
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200'
    };
  }

  const isQuickAd = (
    srcForm.includes('[quick ad]') ||
    srcForm.includes('hero') ||
    srcForm.includes('offer') ||
    srcForm.includes('instant') ||
    srcForm.includes('quick') ||
    srcForm.includes('diwali') ||
    bSrc.includes('hero') ||
    bSrc.includes('instant') ||
    bSrc.includes('offer') ||
    notes.includes('hero booking') ||
    notes.includes('direct hero') ||
    ref.includes('diw') ||
    ref.startsWith('mgn-bk-')
  );

  if (isQuickAd) {
    return {
      label: '⚡ Quick Ad',
      bg: 'bg-sky-50',
      text: 'text-sky-700',
      border: 'border-sky-200'
    };
  }

  return {
    label: '🌐 Main Site',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200'
  };
};

export default function ClientRequestsPage() {
  return (
    <Suspense fallback={<div className="p-8 flex items-center justify-center"><Loader2 className="animate-spin text-sky-500" /></div>}>
      <ClientRequestsContent />
    </Suspense>
  );
}

function ClientRequestsContent() {
  const { confirmAction } = useConfirm();
  const router = useRouter();
  const searchParams = useSearchParams();
  const replyId = searchParams?.get('reply');
  const actionType = searchParams?.get('action');
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');

  // Export State
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportMode, setExportMode] = useState<'select' | 'range' | 'single' | 'today' | 'all'>('select');
  const [exportStartDate, setExportStartDate] = useState('');
  const [exportEndDate, setExportEndDate] = useState('');
  const [exportSingleDate, setExportSingleDate] = useState('');
  const [exportFilterType, setExportFilterType] = useState('all');

  // Custom Email State
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('Update on your Magnevents Request');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailActionStatus, setEmailActionStatus] = useState('pending');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const ITEMS_PER_PAGE = 10;
  const { toast } = useToast();

  const fetchRequests = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {

      let query = (supabase
        .from('bookings') as any)
        .select('*, artists(id, name, alias, category, city, price_min, price_max, is_trending, is_artist_of_month, artist_images!fk_artist_id(image_url))')
        .or('booking_source.eq.client,booking_source.is.null,booking_source.neq.manual')
        .or('event_type.neq.Artist Registration,event_type.is.null')
        .neq('booking_source', 'wedding_invitation_service')
        .not('event_type', 'ilike', '%Wedding Invitation%')
        .not('status', 'in', '("confirmed","completed")');

      if (searchQuery) {
        query = query.or(
          `client_name.ilike.%${searchQuery}%,client_email.ilike.%${searchQuery}%,event_type.ilike.%${searchQuery}%,venue.ilike.%${searchQuery}%`
        );
      }

      if (statusFilter === 'pending') {
        query = query.or('status.eq.pending,status.eq.new,status.eq.lead,status.is.null');
      } else if (statusFilter) {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query.order(sortBy, { ascending: sortOrder === 'asc' });

      if (error) throw error;
      // Filter out any wedding invitation studio inquiries so they strictly appear only in the Artist Panel
      const filtered = (data || []).filter((r: any) => 
        r.booking_source !== 'wedding_invitation_service' &&
        r.source_form !== 'Wedding Invitation Studio' &&
        !r.event_type?.toLowerCase().includes('wedding invitation')
      );
      setRequests(filtered);
      setCurrentPage(1);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to load requests.',
      });
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, sortBy, sortOrder, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRequests();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchRequests]);

  // Auto-open email modal if reply param is present
  useEffect(() => {
    const handleDeepLink = async () => {
      if (!replyId) return;
      
      let req = requests.find(r => r.id === replyId);
      
      // If we finished loading the main list but didn't find the request, fetch it directly
      if (!req && !loading) {
        const { data } = await (supabase.from('bookings') as any)
          .select('*, artists(id, name, alias, category, city, price_min, price_max, is_trending, is_artist_of_month, artist_images!fk_artist_id(image_url))')
          .eq('id', replyId)
          .single();
        if (data) req = data;
      }

      if (req) {
        setSelectedRequest(req);
        setDetailOpen(true); // Always open the event details in the background
        
        if (!actionType) {
          // Button 7: Just open details in dashboard
          router.replace('/dashboard/requests', { scroll: false });
          return;
        }

        let subject = 'Update on your Magnevents Request';
        let msg = '';
        let newActionStatus = 'pending';
        const artistName = req.artists?.name ? ` for ${req.artists.name}` : '';

        if (actionType === 'confirm' || actionType === 'approve') {
          subject = 'Your Magnevents Booking is Confirmed!';
          msg = `Great news! Your booking request${artistName} has been approved and confirmed by our team. We will reach out shortly with the final contract and next steps.`;
          newActionStatus = 'confirmed';
          if (req.event_type === 'Artist Registration') {
            subject = 'Welcome to Magnevents!';
            msg = `Your artist registration has been reviewed and approved by our team. Welcome aboard!`;
          }
        } else if (actionType === 'more_info') {
          subject = 'Magnevents - Action Required for your Request';
          msg = `Thank you for reaching out to Magnevents! We are reviewing your request, but we need a few more details to proceed. One of our specialists will call you shortly to discuss your specific needs.`;
        } else if (actionType === 'unavailable') {
          subject = 'Update regarding your Magnevents Booking';
          msg = `Thank you for your interest! Unfortunately, the requested artist is unavailable on your selected dates. However, we have several amazing alternative artists that fit your vibe and budget. Let us know when is a good time to call you to discuss options!`;
          newActionStatus = 'cancelled';
        } else if (actionType === 'reject') {
          subject = 'Update regarding your Magnevents Request';
          msg = `Thank you for reaching out to Magnevents. Unfortunately, we are unable to fulfill your request at this time. We apologize for the inconvenience and wish you the best for your event.`;
          newActionStatus = 'cancelled';
        } else if (actionType === 'custom') {
          subject = '';
          msg = '';
        }

        setEmailSubject(subject);
        setEmailMessage(msg);
        setEmailActionStatus(newActionStatus);
        
        setEmailModalOpen(true);

        // Clean up the URL
        router.replace('/dashboard/requests', { scroll: false });
      }
    };
    
    handleDeepLink();
  }, [replyId, actionType, requests, loading, router]);

  const effectiveItemsPerPage = itemsPerPage === -1 ? (requests.length || 1) : itemsPerPage;
  const totalPages = Math.max(1, Math.ceil(requests.length / effectiveItemsPerPage));
  const paginatedRequests = itemsPerPage === -1
    ? requests
    : requests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await (supabase
        .from('bookings') as any)
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      if (newStatus === 'confirmed' || newStatus === 'completed') {

        toast({ title: '✅ Confirmed!', description: 'Request acknowledged and moved to Bookings.' });
        setDetailOpen(false);
        setSelectedRequest(null);
      } else {
        toast({ title: 'Updated', description: `Request status updated to ${newStatus}.` });
        if (selectedRequest && selectedRequest.id === id) {
          setSelectedRequest({ ...selectedRequest, status: newStatus });
        }
      }
      fetchRequests();
      window.dispatchEvent(new Event('refresh_sidebar_counts'));
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const handleInitiateSend = () => {
    if (!selectedRequest || !emailSubject || !emailMessage) {
      toast({ variant: 'destructive', title: 'Missing Fields', description: 'Please fill in both subject and message.' });
      return;
    }
    setConfirmModalOpen(true);
  };

  const handleSendCustomEmail = async () => {
    if (!selectedRequest || !emailSubject || !emailMessage) return;
    
    setSendingEmail(true);
    setConfirmModalOpen(false);
    try {
      const res = await fetch('/api/send-custom-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: selectedRequest.id,
          to: selectedRequest.client_email,
          subject: emailSubject,
          message: emailMessage,
          newStatus: emailActionStatus,
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to send email');
      }

      toast({ title: 'Email Sent!', description: 'Your custom reply has been dispatched to the client.' });
      setEmailModalOpen(false);
      setDetailOpen(false);
      fetchRequests();
      window.dispatchEvent(new Event('refresh_sidebar_counts'));
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Send Failed', description: err.message });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleDeleteSingle = async () => {
    if (!selectedRequest) return;
    try {
      const { error } = await (supabase.from('bookings') as any).delete().eq('id', selectedRequest.id);
      if (error) throw error;
      toast({ title: 'Deleted', description: 'Request has been removed.' });
      setDeleteModalOpen(false);
      setDetailOpen(false);
      fetchRequests();
      window.dispatchEvent(new Event('refresh_sidebar_counts'));
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const handleDeleteAll = async () => {
    try {
      const { error } = await (supabase.from('bookings') as any).delete().eq('booking_source', 'client');
      if (error) throw error;
      toast({ title: 'All Deleted', description: 'All client requests have been removed.' });
      setDeleteModalOpen(false);
      setDetailOpen(false);
      fetchRequests();
      window.dispatchEvent(new Event('refresh_sidebar_counts'));
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const handleExportRange = async () => {
    try {
      if (!exportStartDate || !exportEndDate) {
        toast({ variant: 'destructive', title: 'Error', description: 'Please select both start and end dates.' });
        return;
      }
      const start = new Date(exportStartDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(exportEndDate);
      end.setHours(23, 59, 59, 999);
      
      let query = (supabase.from('bookings') as any)
        .select('*, artists(name)')
        .or('booking_source.eq.client,booking_source.is.null,booking_source.neq.manual')
        .not('event_type', 'eq', 'Artist Registration')
        .not('status', 'in', '("confirmed","completed")')
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString());
        
      if (exportFilterType !== 'all') {
         query = query.eq('status', exportFilterType);
      }
      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) {
        toast({ variant: 'destructive', title: 'No Data', description: 'No requests found for this range.' });
        return;
      }
      const { exportToExcel } = await import('@/lib/exportExcel');
      const exportData = data.map((r: any, index: number) => ({
        'S.No': index + 1,
        'Artist Name': r.artists?.name || 'N/A',
        'Client Name': r.client_name || 'N/A',
        'Client Email': r.client_email || 'N/A',
        'Client Phone': r.client_phone || 'N/A',
        'Event Type': r.event_type || 'N/A',
        'Budget': r.budget || 'N/A',
        'Venue': r.venue || 'N/A',
        'Status': r.status || 'N/A',
        'Date': r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : 'N/A',
      }));
      await exportToExcel(exportData, `Client_Requests_${exportStartDate}_to_${exportEndDate}`, 'Client Requests');
      setExportModalOpen(false);
      setExportMode('select');
      toast({ title: 'Downloaded!', description: 'Client Requests exported successfully.' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Export Error', description: err.message });
    }
  };

  const handleExportTodayData = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      let query = (supabase.from('bookings') as any)
        .select('*, artists(name)')
        .or('booking_source.eq.client,booking_source.is.null,booking_source.neq.manual')
        .not('event_type', 'eq', 'Artist Registration')
        .not('status', 'in', '("confirmed","completed")')
        .gte('created_at', today.toISOString())
        .lt('created_at', tomorrow.toISOString());
        
      if (exportFilterType !== 'all') {
         query = query.eq('status', exportFilterType);
      }
      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) {
        toast({ variant: 'destructive', title: 'No Data', description: 'No requests found for today.' });
        return;
      }
      const { exportToExcel } = await import('@/lib/exportExcel');
      const exportData = data.map((r: any, index: number) => ({
        'S.No': index + 1,
        'Artist Name': r.artists?.name || 'N/A',
        'Client Name': r.client_name || 'N/A',
        'Client Email': r.client_email || 'N/A',
        'Client Phone': r.client_phone || 'N/A',
        'Event Type': r.event_type || 'N/A',
        'Budget': r.budget || 'N/A',
        'Venue': r.venue || 'N/A',
        'Status': r.status || 'N/A',
        'Date': r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : 'N/A',
      }));
      const dateStr = format(today, 'yyyy-MM-dd');
      await exportToExcel(exportData, `Client_Requests_Today_${dateStr}`, 'Client Requests');
      setExportModalOpen(false);
      setExportMode('select');
      toast({ title: 'Downloaded!', description: "Today's requests exported successfully." });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Export Error', description: err.message });
    }
  };

  const handleExportAllData = async () => {
    try {
      let query = (supabase.from('bookings') as any)
        .select('*, artists(name)')
        .or('booking_source.eq.client,booking_source.is.null,booking_source.neq.manual')
        .not('event_type', 'eq', 'Artist Registration')
        .not('status', 'in', '("confirmed","completed")');
        
      if (exportFilterType !== 'all') {
         query = query.eq('status', exportFilterType);
      }
      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) {
        toast({ variant: 'destructive', title: 'No Data', description: 'No requests found.' });
        return;
      }
      const { exportToExcel } = await import('@/lib/exportExcel');
      const exportData = data.map((r: any, index: number) => ({
        'S.No': index + 1,
        'Artist Name': r.artists?.name || 'N/A',
        'Client Name': r.client_name || 'N/A',
        'Client Email': r.client_email || 'N/A',
        'Client Phone': r.client_phone || 'N/A',
        'Event Type': r.event_type || 'N/A',
        'Budget': r.budget || 'N/A',
        'Venue': r.venue || 'N/A',
        'Status': r.status || 'N/A',
        'Date': r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : 'N/A',
      }));
      await exportToExcel(exportData, `Client_Requests_All_Data`, 'Client Requests');
      setExportModalOpen(false);
      setExportMode('select');
      toast({ title: 'Downloaded!', description: 'All requests exported successfully.' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Export Error', description: err.message });
    }
  };

  const handleExportDay = async (dateStr: string) => {
    try {
      const start = new Date(dateStr);
      start.setHours(0, 0, 0, 0);
      const end = new Date(dateStr);
      end.setHours(23, 59, 59, 999);
      
      let query = (supabase.from('bookings') as any)
        .select('*, artists(name)')
        .or('booking_source.eq.client,booking_source.is.null,booking_source.neq.manual')
        .not('event_type', 'eq', 'Artist Registration')
        .not('status', 'in', '("confirmed","completed")')
        .gte(sortBy === 'event_date' ? 'event_date' : 'created_at', start.toISOString())
        .lte(sortBy === 'event_date' ? 'event_date' : 'created_at', end.toISOString());
        
      if (statusFilter !== 'all') {
         query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) {
        toast({ variant: 'destructive', title: 'No Data', description: 'No requests found for this day.' });
        return;
      }
      const { exportToExcel } = await import('@/lib/exportExcel');
      const exportData = data.map((r: any, index: number) => ({
        'S.No': index + 1,
        'Artist Name': r.artists?.name || 'N/A',
        'Client Name': r.client_name || 'N/A',
        'Client Email': r.client_email || 'N/A',
        'Client Phone': r.client_phone || 'N/A',
        'Event Type': r.event_type || 'N/A',
        'Budget': r.budget || 'N/A',
        'Venue': r.venue || 'N/A',
        'Status': r.status || 'N/A',
        'Date': r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : 'N/A',
      }));
      await exportToExcel(exportData, `Client_Requests_${format(start, 'yyyy-MM-dd')}`, 'Client Requests');
      toast({ title: 'Downloaded!', description: `Requests for ${dateStr} exported successfully.` });
      setExportModalOpen(false);
      setExportMode('select');
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Export Error', description: err.message });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="relative -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10 -mt-4 sm:-mt-6 lg:-mt-8 xl:-mt-10 px-4 sm:px-6 lg:px-8 xl:px-10 pt-8 pb-8 bg-gradient-to-b from-slate-50 to-transparent border-b border-white mb-2 text-center sm:text-left">
          <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Client Inquiries</h1>
              <p className="text-sm font-medium text-slate-500">Incoming requests from the client website. Acknowledge to move them to Bookings.</p>
            </div>
            <button
              onClick={() => { setExportMode('select'); setExportModalOpen(true); }}
              className="group h-11 px-6 rounded-xl bg-emerald-500 border border-emerald-400 text-white text-[11px] font-black uppercase tracking-[0.2em] hover:bg-emerald-600 transition-all flex items-center justify-center gap-3 shadow-sm"
            >
              <Download size={16} strokeWidth={3} className="text-white" />
              Export XLS
            </button>
          </div>

        <div className="flex flex-col space-y-3">
          <div className="relative group w-full">
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-400 group-focus-within:text-sky-600 transition-colors" strokeWidth={2.5} />
            </div>
            <input
              type="text"
              placeholder="Search by client name, email, or artist..."
              className="w-full pl-16 pr-14 h-14 rounded-[22px] border border-slate-100 bg-white shadow-sm text-sm font-bold text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-8 focus:ring-sky-600/5 focus:border-sky-200 transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex p-1 bg-slate-200/50 backdrop-blur-md rounded-[20px] border border-white items-center overflow-x-auto scrollbar-hide">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setStatusFilter(opt.value)}
                  className={cn(
                    "px-5 py-2 rounded-[16px] text-[10px] font-black uppercase tracking-[0.15em] transition-all whitespace-nowrap",
                    statusFilter === opt.value
                      ? "bg-white text-sky-600 shadow-sm border border-slate-100"
                      : "text-slate-500 hover:text-slate-900 hover:bg-white/40"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 bg-white/70 backdrop-blur-md p-1.5 rounded-[22px] border border-white shadow-sm ml-auto">
              <div className="flex items-center gap-3 px-4 py-1.5 bg-slate-50/50 rounded-[18px]">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-[12px] font-black text-slate-700 bg-transparent border-none p-0 focus:ring-0 cursor-pointer hover:text-sky-600 transition-colors uppercase pr-6"
                >
                  <option value="created_at">Submission</option>
                  <option value="event_date">Event Date</option>
                  <option value="budget">Budget</option>
                  <option value="client_name">Client</option>
                </select>
              </div>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="w-10 h-10 rounded-[16px] flex items-center justify-center bg-white border border-slate-100 text-slate-400 hover:text-sky-600 hover:border-sky-100 transition-all shadow-sm active:scale-90"
              >
                {sortOrder === 'asc' ? <SortAsc size={16} strokeWidth={2.5} /> : <SortDesc size={16} strokeWidth={2.5} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="luxe-card overflow-hidden flex flex-col">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
             <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
             <p className="text-sm font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading Inquiries...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
            <CalendarCheck size={48} className="text-slate-200" />
            <p className="text-lg font-bold text-slate-400">No inquiries found</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {paginatedRequests.map((request, index) => {
              const status = getStatusBadge(request.status);
              const SIcon = status.icon;

              let showHeader = false;
              let headerText = '';
              
              if (sortBy === 'created_at') {
                const dateStr = request.created_at ? format(new Date(request.created_at), 'MMM d, yyyy') : 'Unknown Date';
                const prevDateStr = index > 0 && paginatedRequests[index - 1]?.created_at 
                  ? format(new Date(paginatedRequests[index - 1]?.created_at as string), 'MMM d, yyyy') 
                  : null;
                showHeader = dateStr !== prevDateStr;
                headerText = dateStr;
              } else if (sortBy === 'event_date') {
                const dateStr = request.event_date ? format(new Date(request.event_date), 'MMM d, yyyy') : 'TBD';
                const prevDateStr = index > 0 && paginatedRequests[index - 1]?.event_date 
                  ? format(new Date(paginatedRequests[index - 1]?.event_date as string), 'MMM d, yyyy') 
                  : null;
                showHeader = dateStr !== prevDateStr;
                headerText = dateStr;
              }

              return (
                <div key={request.id} className="flex flex-col">
                  {showHeader && (
                    <div className="bg-slate-100/80 backdrop-blur-sm px-6 py-2 text-xs font-bold text-slate-600 uppercase tracking-widest sticky top-0 z-10 shadow-sm border-b border-slate-200 flex items-center justify-between mt-4 mb-2 first:mt-0 rounded-t-xl">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-slate-400" />
                        {sortBy === 'event_date' ? 'Event Date: ' : ''}{headerText}
                      </div>
                      <button 
                        onClick={() => handleExportDay(headerText)}
                        className="flex items-center gap-2 text-[9px] font-black text-slate-500 hover:text-emerald-600 uppercase tracking-widest transition-colors bg-white px-3 py-1.5 rounded-lg shadow-sm border border-slate-200 hover:border-emerald-200"
                      >
                        <Download size={12} /> Download XLS
                      </button>
                    </div>
                  )}
                  <div
                    className="flex flex-col sm:flex-row sm:items-center gap-4 px-6 py-3 hover:bg-white hover:shadow-lg transition-all duration-300 cursor-pointer group rounded-[16px] mb-2 border border-transparent hover:border-slate-200 bg-white shadow-sm"
                    onClick={() => { setSelectedRequest(request); setDetailOpen(true); }}
                  >
                    <div className="flex items-center gap-4 w-[250px] shrink-0">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-sky-50 group-hover:text-sky-600 transition-colors">
                        <User size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{request.client_name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {request.client_email && request.client_email !== 'N/A' 
                            ? request.client_email 
                            : (request.client_phone && request.client_phone !== 'N/A' ? `📞 ${request.client_phone}` : 'No email')}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1 flex items-center gap-4 sm:gap-8">
                       <div className="hidden sm:block min-w-[120px]">
                         <span className={cn("px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider block text-center", status.bg, status.text)}>
                           {request.status}
                         </span>
                       </div>
                       
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-700 truncate">{request.artists?.name || 'Any Artist'}</p>
                          <p className="text-xs font-medium text-slate-400 uppercase tracking-widest flex items-center gap-1.5 flex-wrap">
                            <span>{request.artists?.category || 'General'}</span>
                            {(() => {
                              const displayLoc = (request.venue && request.venue !== 'TBD' && request.venue !== 'N/A')
                                ? request.venue
                                : (request.detected_location && request.detected_location !== 'N/A' ? request.detected_location : null);
                              if (!displayLoc) return null;
                              return (
                                <span className="text-slate-500 font-semibold truncate max-w-[180px] normal-case">
                                  • 📍 {displayLoc}
                                </span>
                              );
                            })()}
                          </p>
                        </div>

                        <div className="hidden md:flex items-center gap-1.5 shrink-0">
                          {(() => {
                            const channel = getLeadSourceBadge(request);
                            return (
                              <span className={cn("px-2 py-0.5 rounded-full text-[9px] font-extrabold border inline-flex items-center gap-1 shadow-sm", channel.bg, channel.text, channel.border)}>
                                {channel.label}
                              </span>
                            );
                          })()}
                          {((request.latitude && request.longitude) || (request.detected_location && request.detected_location !== 'N/A')) && (
                            <span className="hidden xl:inline-flex px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-slate-50 text-slate-600 border border-slate-200 items-center gap-1">
                              📍 Geo
                            </span>
                          )}
                        </div>

                       <div className="hidden sm:block min-w-[100px] text-right">
                         <p className="text-xs font-bold text-slate-900 tracking-tight">₹{request.budget ? Number(request.budget).toLocaleString('en-IN') : '0'}</p>
                         <p className="text-[10px] font-bold text-slate-400 uppercase">Budget</p>
                       </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {requests.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-slate-200/80 bg-slate-50/90 gap-4 rounded-b-xl">
            <div className="flex items-center gap-3 text-xs font-medium text-slate-600 flex-wrap">
              <span>
                Showing <strong className="font-bold text-slate-900">{requests.length === 0 ? 0 : (currentPage - 1) * (itemsPerPage === -1 ? requests.length : itemsPerPage) + 1}</strong>–<strong className="font-bold text-slate-900">{Math.min(currentPage * (itemsPerPage === -1 ? requests.length : itemsPerPage), requests.length)}</strong> of <strong className="font-bold text-slate-900">{requests.length}</strong> inquiries
              </span>
              <div className="h-4 w-px bg-slate-300 hidden sm:block" />
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Per page:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer shadow-sm"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={-1}>All</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1 || itemsPerPage === -1}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95"
              >
                <ChevronLeft size={16} /> Previous
              </button>

              {itemsPerPage !== -1 && totalPages > 1 && (
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                    .map((page, idx, arr) => {
                      const prevPage = arr[idx - 1];
                      const showEllipsis = prevPage && page - prevPage > 1;
                      return (
                        <div key={page} className="flex items-center gap-1">
                          {showEllipsis && <span className="text-slate-400 text-xs px-1">...</span>}
                          <button
                            onClick={() => setCurrentPage(page)}
                            className={cn(
                              "w-8 h-8 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center",
                              currentPage === page
                                ? "bg-sky-600 text-white shadow-sky-500/20"
                                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                            )}
                          >
                            {page}
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || itemsPerPage === -1}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95"
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl rounded-[32px] border-none shadow-2xl p-0 max-h-[90dvh] overflow-y-auto">
          {exportMode !== 'select' && (
            <button 
              onClick={() => setExportMode('select')}
              className="absolute left-6 top-6 p-2 rounded-full hover:bg-slate-100 transition-all text-slate-400 hover:text-slate-600"
            >
              <ArrowLeft size={20} />
            </button>
          )}

          {selectedRequest && (
            <>
              <div className="bg-slate-900 p-8 text-white relative rounded-t-[32px]">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                 <DialogTitle className="text-2xl font-black mb-1">Inquiry Details</DialogTitle>
                 <DialogDescription className="text-slate-400 font-medium font-display">Manage the client's direct booking request.</DialogDescription>
              </div>

              <div className="p-8 space-y-6">
                 <div className="grid grid-cols-2 gap-6">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Client Contact</p>
                       <p className="text-sm font-bold text-slate-900 mb-1">{selectedRequest.client_name}</p>
                       <p className="text-xs text-slate-500 flex items-center gap-2 mb-1"><Mail size={12} /> {selectedRequest.client_email}</p>
                       <p className="text-xs text-slate-500 flex items-center gap-2 mb-1"><Phone size={12} /> {selectedRequest.client_phone || 'N/A'}</p>
                       {selectedRequest.ip_address && (
                         <p className="text-[10px] font-semibold text-slate-400 mt-1">🌐 IP: {selectedRequest.ip_address}</p>
                       )}
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Artist Selection</p>
                       <p className="text-sm font-bold text-slate-900 mb-1">{selectedRequest.artists?.name || 'Any Available'}</p>
                       <p className="text-xs text-sky-600 font-bold uppercase tracking-wider">{selectedRequest.artists?.category || 'General'}</p>
                    </div>
                 </div>

                 <div className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Calendar size={14} /> Event Info</h3>
                    <div className="grid grid-cols-2 gap-y-4">
                       <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Type</p>
                          <p className="text-sm font-bold text-slate-700">{selectedRequest.event_type || 'N/A'}</p>
                       </div>
                       <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Date & Time</p>
                          <p className="text-sm font-bold text-slate-700">{selectedRequest.event_date || 'TBD'} {selectedRequest.event_time || ''}</p>
                       </div>
                       <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Budget</p>
                          <p className="text-sm font-extrabold text-emerald-600">₹{selectedRequest.budget ? Number(selectedRequest.budget).toLocaleString('en-IN') : 'N/A'}</p>
                       </div>
                       <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Lead Channel</p>
                          {(() => {
                             const channel = getLeadSourceBadge(selectedRequest);
                             return (
                               <span className={cn("px-2.5 py-1 rounded-md text-[11px] font-extrabold border inline-flex items-center gap-1 shadow-sm", channel.bg, channel.text, channel.border)}>
                                 {channel.label}
                               </span>
                             );
                          })()}
                       </div>
                       <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Source Form</p>
                          <p className="text-xs font-bold text-slate-700 uppercase truncate max-w-[200px]" title={selectedRequest.source_form || selectedRequest.booking_source || 'Client Direct'}>
                            {selectedRequest.source_form || selectedRequest.booking_source || 'Client Direct'}
                          </p>
                       </div>
                        <div className="col-span-2">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Venue</p>
                           <p className="text-xs font-medium text-slate-600 flex items-center gap-2"><MapPin size={12} /> {selectedRequest.venue || 'TBD'}</p>
                        </div>
                        {(selectedRequest.latitude || selectedRequest.longitude || selectedRequest.detected_location) && (
                          <div className="col-span-2 pt-3 border-t border-slate-200/60 mt-2 bg-emerald-50/40 p-3 rounded-xl border border-emerald-100">
                             <p className="text-[10px] font-black text-emerald-700 uppercase tracking-wider mb-1 flex items-center gap-1"><MapPin size={12} className="text-emerald-600" /> Captured Geolocation</p>
                             {selectedRequest.detected_location && (
                               <p className="text-xs font-semibold text-slate-800 mb-1">📍 {selectedRequest.detected_location}</p>
                             )}
                             {selectedRequest.latitude && selectedRequest.longitude && (
                               <a 
                                 href={`https://www.google.com/maps?q=${selectedRequest.latitude},${selectedRequest.longitude}`} 
                                 target="_blank" 
                                 rel="noopener noreferrer"
                                 className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline inline-flex items-center gap-1 bg-white px-3 py-1 rounded-lg border border-sky-200 shadow-sm mt-1"
                               >
                                 🗺️ View on Google Maps ({selectedRequest.latitude}, {selectedRequest.longitude})
                               </a>
                             )}
                          </div>
                        )}
                    </div>
                 </div>

                 {selectedRequest.notes && (
                    <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
                       <p className="text-[10px] font-black text-amber-600 uppercase mb-2">Client Message</p>
                       <p className="text-[13px] text-slate-700 font-medium leading-relaxed italic">"{selectedRequest.notes}"</p>
                    </div>
                 )}

                 <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      {selectedRequest.client_phone && (
                        <a
                          href={`https://wa.me/${String(selectedRequest.client_phone).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                            [
                              `Hello ${selectedRequest.client_name || 'Event Host'}! 👋`,
                              ``,
                              `Thank you for contacting *Magnevents*! Regarding your live artist booking inquiry:`,
                              ``,
                              `📋 *EVENT & BOOKING DETAILS:*`,
                              `━━━━━━━━━━━━━━━━━━━━`,
                              `🎭 *Requirement:* ${selectedRequest.artists?.name ? `Artist (${selectedRequest.artists.name})` : (selectedRequest.event_type || 'Live Performer')}`,
                              `🎪 *Event Type:* ${selectedRequest.event_type || 'Event Booking'}`,
                              `📅 *Date:* ${selectedRequest.event_date ? new Date(selectedRequest.event_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'To be decided'}`,
                              ...(selectedRequest.venue ? [`📍 *Venue/City:* ${selectedRequest.venue}`] : []),
                              `💰 *Budget:* ${selectedRequest.budget ? (typeof selectedRequest.budget === 'number' ? `₹${selectedRequest.budget.toLocaleString('en-IN')}` : selectedRequest.budget) : 'To be discussed'}`,
                              ...(selectedRequest.id ? [`🔖 *Ref ID:* ${selectedRequest.id.slice(0, 8).toUpperCase()}`] : []),
                              ...(selectedRequest.notes ? [`📝 *Note:* "${selectedRequest.notes.length > 100 ? selectedRequest.notes.slice(0, 100) + '...' : selectedRequest.notes}"`] : []),
                              `━━━━━━━━━━━━━━━━━━━━`,
                              `We have verified top available performers matching your exact date and budget. Would you like to review their live performance video showreels and finalized quotes on WhatsApp?`
                            ].join('\n')
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-6 h-11 rounded-xl bg-[#25D366] text-white font-bold text-xs uppercase tracking-widest hover:bg-[#20b858] transition-all flex items-center gap-2"
                        >
                          <Phone size={16} /> <span>WhatsApp Chat</span>
                        </a>
                      )}
                      <button
                        onClick={() => {
                          setEmailSubject('Update on your Magnevents Request');
                          setEmailMessage('');
                          setDetailOpen(false);
                          setEmailModalOpen(true);
                        }}
                        className="px-6 h-11 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2"
                      >
                        <Mail size={16} /> <span>Custom Reply</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => handleUpdateStatus(selectedRequest.id, 'confirmed')}
                        className="px-6 h-11 rounded-xl bg-sky-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-sky-700 transition-all"
                      >
                        ✅ Confirm &amp; Move to Bookings
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(selectedRequest.id, 'cancelled')}
                        className="px-6 h-11 rounded-xl bg-white border border-slate-200 text-slate-400 font-bold text-xs uppercase tracking-widest hover:text-rose-500 hover:border-rose-200 transition-all"
                      >
                        Archive / Cancel
                      </button>
                      <button
                        onClick={() => setDeleteModalOpen(true)}
                        className="p-3 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                 </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl p-0 max-h-[90dvh] overflow-y-auto">
          <div className="bg-slate-900 p-8 text-white relative text-center rounded-t-[32px]">
            <div className="mx-auto w-16 h-16 bg-rose-500/20 rounded-full flex items-center justify-center mb-4">
              <Trash2 size={32} className="text-rose-500" />
            </div>
            <DialogTitle className="text-2xl font-black mb-2">Delete Options</DialogTitle>
            <DialogDescription className="text-slate-300 font-medium">
              Would you like to delete just this request or clear all client requests?
            </DialogDescription>
          </div>
          <div className="p-8 bg-slate-50 flex flex-col gap-3">
            <button onClick={handleDeleteSingle} className="w-full h-11 rounded-xl bg-rose-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-rose-700 transition-all flex items-center justify-center gap-2">
              <Trash2 size={16} /> Delete This Request
            </button>
            <button onClick={async () => { if(await confirmAction('Admin Verification Required', 'Are you absolutely sure you want to delete ALL client requests? This cannot be undone.', 'danger')) handleDeleteAll(); }} className="w-full h-11 rounded-xl bg-black text-white font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
              <AlertCircle size={16} /> Delete All Requests
            </button>
            <button onClick={() => setDeleteModalOpen(false)} className="mt-2 w-full h-11 rounded-xl bg-white border border-slate-200 text-slate-500 font-bold text-xs uppercase tracking-widest hover:bg-slate-100 transition-all">
              Cancel
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={emailModalOpen} onOpenChange={setEmailModalOpen}>
        <DialogContent className="max-w-2xl rounded-[32px] border-none shadow-2xl p-0 max-h-[90dvh] overflow-y-auto">
          {selectedRequest && (
            <>
              <div className="bg-indigo-900 p-8 text-white relative rounded-t-[32px]">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/30 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                 <DialogTitle className="text-2xl font-black mb-1">Custom Reply</DialogTitle>
                 <DialogDescription className="text-indigo-200 font-medium font-display">Send a custom email directly to {selectedRequest.client_name}.</DialogDescription>
              </div>
              <div className="p-8 space-y-6">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">To</label>
                  <input type="text" disabled value={selectedRequest.client_email} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500 font-medium" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Subject</label>
                  <input type="text" value={emailSubject} onChange={e => setEmailSubject(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Message</label>
                  <textarea rows={6} value={emailMessage} onChange={e => setEmailMessage(e.target.value)} placeholder="Type your custom email here..." className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"></textarea>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button onClick={() => setEmailModalOpen(false)} className="px-6 h-11 rounded-xl bg-white border border-slate-200 text-slate-500 font-bold text-xs uppercase tracking-widest hover:bg-slate-50 transition-all">
                    Cancel
                  </button>
                  <button onClick={handleInitiateSend} disabled={sendingEmail} className="px-6 h-11 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                    {sendingEmail ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : <><Mail size={16} /> Send Email</>}
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
        <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl p-0 max-h-[90dvh] overflow-y-auto">
          <div className="bg-slate-900 p-8 text-white relative text-center rounded-t-[32px]">
            <div className="mx-auto w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={32} className="text-amber-500" />
            </div>
            <DialogTitle className="text-2xl font-black mb-2">Confirm Action</DialogTitle>
            <DialogDescription className="text-slate-300 font-medium">
              Are you sure you want to send this email to {selectedRequest?.client_email}?
            </DialogDescription>
          </div>
          <div className="p-8 bg-slate-50 flex justify-center gap-4">
            <button onClick={() => setConfirmModalOpen(false)} className="px-6 h-11 rounded-xl bg-white border border-slate-200 text-slate-500 font-bold text-xs uppercase tracking-widest hover:bg-slate-100 transition-all">
              Cancel
            </button>
            <button onClick={handleSendCustomEmail} disabled={sendingEmail} className="px-6 h-11 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
              {sendingEmail ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : <><Mail size={16} /> Yes, Send Email</>}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={exportModalOpen} onOpenChange={(open) => { setExportModalOpen(open); if(!open) setExportMode('select'); }}>
        <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl p-0 max-h-[90dvh] overflow-y-auto">
          <div className="bg-emerald-600 p-8 text-white relative text-center">
            <div className="mx-auto w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-4">
              <Download size={32} className="text-white" />
            </div>
            <DialogTitle className="text-2xl font-black mb-2">Export Requests</DialogTitle>
            <DialogDescription className="text-emerald-100 font-medium">
              {exportMode === 'select' ? 'Select how you want to export client request data.' : 'Select the dates to download client request details.'}
            </DialogDescription>
          </div>
          <div className="p-8 bg-slate-50 flex flex-col gap-4">
            {exportMode === 'select' ? (
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => setExportMode('single')}
                  className="w-full h-14 rounded-xl bg-white border-2 border-slate-200 text-slate-700 font-bold text-sm hover:border-emerald-500 hover:text-emerald-600 transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <Calendar size={18} /> Date Wise
                </button>
                <button 
                  onClick={() => setExportMode('range')}
                  className="w-full h-14 rounded-xl bg-white border-2 border-slate-200 text-slate-700 font-bold text-sm hover:border-emerald-500 hover:text-emerald-600 transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <Clock size={18} /> Date Range Wise
                </button>
                
                <div className="relative flex items-center py-2">
                  <div className="flex-grow border-t border-slate-200"></div>
                  <span className="flex-shrink-0 mx-4 text-slate-400 text-xs font-bold uppercase tracking-widest">Or</span>
                  <div className="flex-grow border-t border-slate-200"></div>
                </div>

                <div className="flex gap-4 w-full">
                  <button 
                    onClick={() => setExportMode('today')}
                    className="w-full h-11 rounded-xl bg-sky-600 text-white font-bold text-[10px] uppercase tracking-widest hover:bg-sky-700 transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    Today's Data
                  </button>
                  <button 
                    onClick={() => setExportMode('all')}
                    className="w-full h-11 rounded-xl bg-indigo-600 text-white font-bold text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    All Data
                  </button>
                </div>
              </div>
            ) : exportMode === 'range' ? (
              <>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Start Date</label>
                  <input 
                    type="date" 
                    value={exportStartDate} 
                    onChange={e => setExportStartDate(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700"
                  />
                </div>
                <div className="flex flex-col gap-2 mb-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">End Date</label>
                  <input 
                    type="date" 
                    value={exportEndDate} 
                    onChange={e => setExportEndDate(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700"
                  />
                </div>
                <div className="flex flex-col gap-2 mb-4">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Status Filter</label>
                  <select
                    value={exportFilterType}
                    onChange={(e) => setExportFilterType(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Archived</option>
                  </select>
                </div>
                <button 
                  onClick={handleExportRange}
                  className="w-full h-11 rounded-xl bg-emerald-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25"
                >
                  <Download size={16} /> Download Range
                </button>
              </>
            ) : exportMode === 'single' ? (
              <>
                <div className="flex flex-col gap-2 mb-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Select Date</label>
                  <input 
                    type="date" 
                    value={exportSingleDate} 
                    onChange={e => setExportSingleDate(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700"
                  />
                </div>
                <div className="flex flex-col gap-2 mb-4">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Status Filter</label>
                  <select
                    value={exportFilterType}
                    onChange={(e) => setExportFilterType(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Archived</option>
                  </select>
                </div>
                <button 
                  onClick={() => {
                    if(!exportSingleDate) {
                       toast({ variant: 'destructive', title: 'Error', description: 'Please select a date.' });
                       return;
                    }
                    handleExportDay(exportSingleDate);
                  }}
                  className="w-full h-11 rounded-xl bg-emerald-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25"
                >
                  <Download size={16} /> Download Date
                </button>
              </>
            ) : exportMode === 'today' ? (
              <>
                <div className="flex flex-col gap-2 mb-4">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Status Filter</label>
                  <select
                    value={exportFilterType}
                    onChange={(e) => setExportFilterType(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Archived</option>
                  </select>
                </div>
                <button 
                  onClick={handleExportTodayData}
                  className="w-full h-11 rounded-xl bg-sky-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-sky-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25"
                >
                  <Download size={16} /> Download Today
                </button>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-2 mb-4">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Status Filter</label>
                  <select
                    value={exportFilterType}
                    onChange={(e) => setExportFilterType(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Archived</option>
                  </select>
                </div>
                <button 
                  onClick={handleExportAllData}
                  className="w-full h-11 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
                >
                  <Download size={16} /> Download All
                </button>
              </>
            )}

            <button 
              onClick={() => {
                if (exportMode !== 'select') setExportMode('select');
                else setExportModalOpen(false);
              }} 
              className="mt-1 w-full h-11 rounded-xl bg-white border border-slate-200 text-slate-500 font-bold text-xs uppercase tracking-widest hover:bg-slate-100 transition-all"
            >
              {exportMode === 'select' ? 'Cancel' : <><ArrowLeft size={16} /> Back to Options</>}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

