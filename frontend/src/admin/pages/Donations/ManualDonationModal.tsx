import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, IndianRupee, User, Mail, Phone } from 'lucide-react';
import { AdminCampaign, adminApi } from '../../api/adminApi';

const CATEGORIES = [
  'Education',
  'Healthcare',
  'Child Welfare',
  'Food Distribution',
  'Women Empowerment',
  'Community Development',
];

interface ManualDonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  campaigns?: AdminCampaign[];
  defaultCampaignId?: string | null;
}

export const ManualDonationModal: React.FC<ManualDonationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  campaigns = [],
  defaultCampaignId,
}) => {
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'cash' | 'bank_transfer' | 'cheque'>('cash');
  const [campaignId, setCampaignId] = useState<string>(defaultCampaignId || '');
  const [category, setCategory] = useState<string>('Healthcare');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setCampaignId(defaultCampaignId || campaigns[0]?.id || '');
      const selectedCmp = campaigns.find((c) => c.id === (defaultCampaignId || campaigns[0]?.id));
      if (selectedCmp?.category) {
        setCategory(selectedCmp.category);
      }
    }
  }, [isOpen, defaultCampaignId, campaigns]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount);
    if ((!isAnonymous && !donorName.trim()) || !donorEmail.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please provide a valid donor name (or mark anonymous), email, and amount.');
      return;
    }

    try {
      setIsSubmitting(true);
      await adminApi.createManualDonation({
        donor_name: isAnonymous ? 'Anonymous Donor' : donorName.trim(),
        donor_email: donorEmail.trim(),
        donor_phone: donorPhone.trim() || undefined,
        amount: parsedAmount,
        currency: 'INR',
        method,
        campaign_id: campaignId || null,
        category,
        is_anonymous: isAnonymous,
        notes: notes.trim() || undefined,
      });

      setDonorName('');
      setDonorEmail('');
      setDonorPhone('');
      setAmount('');
      setNotes('');
      setIsAnonymous(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Failed to create donation:', err);
      setError(err?.response?.data?.error?.message || 'Failed to record manual donation.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D8C3A5]/15 border border-[#D8C3A5]/35 text-[#D8C3A5]">
                <IndianRupee className="h-5 w-5" />
              </div>
              <div>
                <h3
                  className="text-base font-bold text-[#E9DDCA]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Record Manual Donation
                </h3>
                <p className="text-[11px] text-[#8EA39D]">
                  Direct cash, cheque, or bank transfer contribution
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

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {error && (
              <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-200 text-xs">
                {error}
              </div>
            )}

            {/* Donor Name + Anonymous */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[#CFCAC0] font-medium">
                  Donor Name {!isAnonymous && '*'}
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#8EA39D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#263D38] bg-[#091719] accent-[#D8C3A5]"
                  />
                  <span>Anonymous Donor</span>
                </label>
              </div>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8EA39D]" />
                <input
                  type="text"
                  required={!isAnonymous}
                  disabled={isAnonymous}
                  value={isAnonymous ? 'Anonymous Donor' : donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-[#CFCAC0] placeholder-[#8EA39D]/60 focus:border-[#D8C3A5] focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            {/* Donor Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8EA39D]" />
                  <input
                    type="email"
                    required
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    placeholder="donor@organization.org"
                    className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-[#CFCAC0] placeholder-[#8EA39D]/60 focus:border-[#D8C3A5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Phone (Optional)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8EA39D]" />
                  <input
                    type="tel"
                    value={donorPhone}
                    onChange={(e) => setDonorPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-[#CFCAC0] placeholder-[#8EA39D]/60 focus:border-[#D8C3A5] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Campaign & Cause Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Campaign
                </label>
                <select
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                >
                  <option value="">General Fund</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Cause Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Amount & Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Amount (INR) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-[#D8C3A5]">
                    ₹
                  </span>
                  <input
                    type="number"
                    required
                    min="1"
                    step="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="5000"
                    className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-8 pr-3 text-[#CFCAC0] placeholder-[#8EA39D]/60 focus:border-[#D8C3A5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Payment Method *
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as any)}
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                >
                  <option value="cash">Cash in Hand</option>
                  <option value="bank_transfer">Direct Bank Transfer / NEFT</option>
                  <option value="cheque">Bank Cheque / DD</option>
                </select>
              </div>
            </div>

            {/* Internal Notes */}
            <div>
              <label className="block text-[#CFCAC0] font-medium mb-1">
                Internal Remarks / Reference Number
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Cheque #49281, SBI Bhubaneswar branch"
                className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] placeholder-[#8EA39D]/60 focus:border-[#D8C3A5] focus:outline-none"
              />
            </div>

            {/* Buttons */}
            <div className="pt-3 flex justify-end gap-3 border-t border-[#263D38]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#263D38] bg-[#091719] px-4 py-2 font-medium text-[#8EA39D] hover:text-[#CFCAC0] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-[#D8C3A5] px-5 py-2 font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Recording...' : 'Save & Issue Receipt'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
