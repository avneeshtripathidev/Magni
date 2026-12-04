"use client";

import React, { useState, useEffect } from 'react';
import { ModalPortal } from '../shared/ModalPortal';
import { useArtistAuth } from '../../lib/auth/authContext';
import { EventVerificationRecord } from '../../types/eventVerification';
import {
  Building,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

interface EventKYCModalProps {
  isOpen: boolean;
  onClose: () => void;
  event?: EventVerificationRecord | null;
  onSuccess?: () => void;
}

export function EventKYCModal({
  isOpen,
  onClose,
  event,
  onSuccess,
}: EventKYCModalProps) {
  const { artist } = useArtistAuth();

  const [formData, setFormData] = useState({
    bank_holder: '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    upi_id: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let bankData: any = {};
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('magnevents_artist_bank_details');
        if (raw) bankData = JSON.parse(raw);
      } catch {}
    }

    setFormData({
      bank_holder: bankData.account_holder || artist?.name || '',
      bank_name: bankData.bank_name || '',
      account_number: bankData.account_number || '',
      ifsc_code: bankData.ifsc_code || '',
      upi_id: bankData.upi_id || '',
    });
    setError(null);
    setSuccess(false);
  }, [isOpen, artist]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.upi_id.trim() && (!formData.account_number.trim() || !formData.ifsc_code.trim())) {
      setError('Please enter either your UPI ID or Bank Account & IFSC details for payouts.');
      return;
    }

    setSubmitting(true);

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'magnevents_artist_bank_details',
          JSON.stringify({
            account_holder: formData.bank_holder,
            bank_name: formData.bank_name,
            account_number: formData.account_number,
            ifsc_code: formData.ifsc_code.toUpperCase(),
            upi_id: formData.upi_id,
          })
        );
      }

      setSuccess(true);
      if (onSuccess) onSuccess();
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to save payout details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between flex-shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Event Payout Setup
              </span>
              {event && <span className="text-xs font-mono text-white/60">#{event.booking_id}</span>}
            </div>
            <h3 className="text-base sm:text-lg font-black tracking-tight">
              Bank &amp; UPI Settlement Details
            </h3>
            {event && (
              <p className="text-xs text-sky-200 font-medium">
                For: {event.event_title} ({event.city} • {event.event_date})
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Settlement payout details saved successfully!</span>
            </div>
          )}

          <form id="payout-modal-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                  <Building className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Bank &amp; UPI Payout Details
                  </h4>
                  <p className="text-[11px] text-slate-500">Where you want direct event payouts settled</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Account Holder Name</label>
                  <input
                    type="text"
                    value={formData.bank_holder}
                    onChange={(e) => setFormData({ ...formData, bank_holder: e.target.value })}
                    placeholder="Name on bank account"
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Bank Name</label>
                  <input
                    type="text"
                    value={formData.bank_name}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    placeholder="e.g. HDFC Bank, ICICI Bank"
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Account Number</label>
                  <input
                    type="text"
                    value={formData.account_number}
                    onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                    placeholder="Bank account number"
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">IFSC Code</label>
                  <input
                    type="text"
                    value={formData.ifsc_code}
                    onChange={(e) => setFormData({ ...formData, ifsc_code: e.target.value.toUpperCase() })}
                    placeholder="e.g. HDFC0001024"
                    className="form-input uppercase font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="form-label">UPI ID (Optional — for instant settlements)</label>
                  <input
                    type="text"
                    value={formData.upi_id}
                    onChange={(e) => setFormData({ ...formData, upi_id: e.target.value })}
                    placeholder="e.g. performer@okhdfcbank"
                    className="form-input"
                  />
                </div>
              </div>
            </div>
          </form>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary px-4 py-2 text-xs"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="payout-modal-form"
            disabled={submitting || success}
            className="h-10 px-6 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Payout Details...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Payout Details</span>
              </>
            )}
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}
