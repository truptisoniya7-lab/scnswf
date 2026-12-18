import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Target, Calendar } from 'lucide-react';
import { AdminCampaign, adminApi } from '../../api/adminApi';

const CATEGORIES = [
  'Education',
  'Healthcare',
  'Child Welfare',
  'Food Distribution',
  'Women Empowerment',
  'Community Development',
];

interface CampaignModalProps {
  isOpen: boolean;
  campaign?: AdminCampaign | null;
  onClose: () => void;
  onSuccess: (saved: AdminCampaign) => void;
}

export const CampaignModal: React.FC<CampaignModalProps> = ({
  isOpen,
  campaign,
  onClose,
  onSuccess,
}) => {
  const isEditing = Boolean(campaign);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Healthcare');
  const [targetAmount, setTargetAmount] = useState('500000');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<'active' | 'paused' | 'completed'>('active');
  const [isFeatured, setIsFeatured] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (campaign) {
      setTitle(campaign.title);
      setDescription(campaign.description);
      setCategory(campaign.category || 'Healthcare');
      setTargetAmount(String(campaign.target_amount || 500000));
      setStartDate(campaign.start_date ? campaign.start_date.slice(0, 10) : '');
      setEndDate(campaign.end_date ? campaign.end_date.slice(0, 10) : '');
      setStatus(campaign.status || 'active');
      setIsFeatured(Boolean(campaign.is_featured));
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const nextQuarter = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      setTitle('');
      setDescription('');
      setCategory('Healthcare');
      setTargetAmount('500000');
      setStartDate(today);
      setEndDate(nextQuarter);
      setStatus('active');
      setIsFeatured(true);
    }
  }, [isOpen, campaign]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedTarget = parseFloat(targetAmount);
    if (!title.trim() || title.trim().length < 3) {
      setError('Campaign title must be at least 3 characters.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setError('Campaign description must be at least 10 characters.');
      return;
    }
    if (Number.isNaN(parsedTarget) || parsedTarget <= 0) {
      setError('Please enter a valid positive fundraising target.');
      return;
    }
    if (!startDate || !endDate || new Date(endDate) < new Date(startDate)) {
      setError('End date must be on or after the start date.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        target_amount: parsedTarget,
        start_date: new Date(startDate).toISOString(),
        end_date: new Date(`${endDate}T23:59:59.000Z`).toISOString(),
        status,
        is_featured: isFeatured,
      };

      const saved = isEditing && campaign
        ? await adminApi.updateCampaign(campaign.id, payload)
        : await adminApi.createCampaign(payload);

      onSuccess(saved);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to save campaign.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className="relative w-full max-w-lg overflow-hidden rounded-xl border border-[#263D38] bg-[#122526] shadow-2xl z-10 text-[#CFCAC0]"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#263D38] bg-[#0B1D1F]">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D8C3A5]/15 border border-[#D8C3A5]/35 text-[#D8C3A5]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3
                  className="text-base font-bold text-[#E9DDCA]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {isEditing ? 'Edit Fundraising Campaign' : 'Create New Campaign'}
                </h3>
                <p className="text-[11px] text-[#8EA39D]">
                  Configure target goal, cause category, and campaign timeline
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

          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {error && (
              <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[#CFCAC0] font-medium mb-1">Campaign Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Together, We Can Build a Better Tomorrow."
                className="w-full rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-[#CFCAC0] placeholder-[#8EA39D]/60 focus:border-[#D8C3A5] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[#CFCAC0] font-medium mb-1">Description *</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the beneficiaries, purpose, and field impact..."
                className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] placeholder-[#8EA39D]/60 focus:border-[#D8C3A5] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">Cause Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Target Amount (INR) *
                </label>
                <div className="relative">
                  <Target className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#D8C3A5]" />
                  <input
                    type="number"
                    required
                    min="100"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">Start Date *</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#D8C3A5]" />
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none [color-scheme:dark]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">End Date *</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#D8C3A5]" />
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 pt-4 cursor-pointer select-none text-[#CFCAC0]">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-[#263D38] bg-[#091719] accent-[#D8C3A5]"
                />
                <span>Set as Featured Campaign</span>
              </label>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-[#263D38]">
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
                {isSubmitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Campaign Changes'
                    : 'Launch Campaign'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
