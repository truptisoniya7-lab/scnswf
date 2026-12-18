import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, IndianRupee, Send, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AdminDonation, adminApi } from '../../api/adminApi';
import { StatusPill } from '../../components/StatusPill';

interface DonationDetailModalProps {
  donation: AdminDonation | null;
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export const DonationDetailModal: React.FC<DonationDetailModalProps> = ({
  donation,
  isOpen,
  onClose,
  onRefresh,
}) => {
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  if (!isOpen || !donation) return null;

  const handleResendReceipt = async () => {
    try {
      setIsResending(true);
      await adminApi.resendDonationReceipt(donation.id);
      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 3500);
    } catch (err) {
      console.error('Failed to resend receipt:', err);
      alert('Failed to resend receipt.');
    } finally {
      setIsResending(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    const confirm = window.confirm(`Change donation status to "${status}"?`);
    if (!confirm) return;

    try {
      await adminApi.updateDonationStatus(donation.id, status);
      onRefresh();
      onClose();
    } catch (err: any) {
      console.error('Failed to update status:', err);
      alert(err?.response?.data?.error?.message || 'Unable to update donation status.');
    }
  };

  const displayName = donation.is_anonymous
    ? 'Anonymous Donor'
    : donation.donor_name || 'Supporter';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className="relative w-full max-w-lg overflow-hidden rounded-xl border border-[#263D38] bg-[#122526] shadow-2xl z-10 text-[#CFCAC0]"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#263D38] bg-[#0B1D1F]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D8C3A5]/15 border border-[#D8C3A5]/35 text-[#D8C3A5]">
                <IndianRupee className="h-5 w-5" />
              </div>
              <div>
                <h3
                  className="text-base font-bold text-[#E9DDCA]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Donation Record
                </h3>
                <p className="text-[11px] font-mono text-[#8EA39D]">
                  {donation.payment_mode === 'test' && 'TEST • '}
                  {donation.receipt_number || donation.id}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#8EA39D] hover:text-[#CFCAC0] hover:bg-[#1B3633] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-4 text-xs">
            {/* Amount Banner */}
            <div className="rounded-xl border border-[#263D38] bg-[#091719] p-4 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase font-semibold tracking-wider text-[#8EA39D]">
                  Total Contribution
                </div>
                <div
                  className="text-2xl font-bold text-[#E9DDCA] mt-0.5 tabular-nums"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  ₹{Number(donation.amount).toLocaleString('en-IN')}
                </div>
              </div>
              <StatusPill status={donation.status} />
            </div>

            {donation.is_anonymous && (
              <div className="flex items-center gap-2 rounded-lg border border-[#D8C3A5]/30 bg-[#D8C3A5]/10 px-3 py-2 text-[11px] text-[#E9DDCA]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>Donor opted for anonymity. Public identity is protected.</span>
              </div>
            )}

            {/* Donor info */}
            <div className="rounded-xl border border-[#263D38] bg-[#091719] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[#8EA39D]">Donor Name</span>
                <span className="font-semibold text-[#CFCAC0]">{displayName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8EA39D]">Donor Email</span>
                <span className="font-semibold text-[#CFCAC0]">
                  {donation.is_anonymous ? 'Protected (Anonymous)' : donation.donor_email || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8EA39D]">Phone</span>
                <span className="font-semibold text-[#CFCAC0]">
                  {donation.is_anonymous ? '—' : donation.donor_phone || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8EA39D]">Cause Category</span>
                <span className="font-medium text-[#E9DDCA]">
                  {donation.category || 'General Welfare'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8EA39D]">Payment Method</span>
                <span className="font-semibold text-[#D8C3A5] capitalize">
                  {donation.method || 'Online'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8EA39D]">Receipt Date</span>
                <span className="text-[#CFCAC0]/80">
                  {new Date(donation.created_at).toLocaleString('en-IN')}
                </span>
              </div>
              {donation.notes && (
                <div className="pt-2 border-t border-[#263D38]">
                  <div className="text-[#8EA39D] mb-1">Remarks</div>
                  <div className="text-[#CFCAC0]/90">{donation.notes}</div>
                </div>
              )}
            </div>

            {resendSuccess && (
              <div className="flex items-center gap-2 p-3 rounded-lg border border-[#D8C3A5]/35 bg-[#D8C3A5]/15 text-[#D8C3A5] text-xs font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Receipt email sent successfully!</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-[#263D38] bg-[#0B1D1F] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {donation.status !== 'refunded' && (
                <button
                  type="button"
                  onClick={() => handleStatusChange('refunded')}
                  className="rounded-lg border border-[#263D38] bg-[#091719] px-3 py-1.5 text-xs font-semibold text-[#8EA39D] hover:text-[#CFCAC0] hover:border-[#D8C3A5]/40 transition-colors cursor-pointer"
                >
                  Mark Refunded
                </button>
              )}
            </div>

            {donation.donor_email && (
              <button
                type="button"
                onClick={handleResendReceipt}
                disabled={isResending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8C3A5] px-4 py-2 text-xs font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isResending ? 'Sending...' : 'Resend Receipt Email'}</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
