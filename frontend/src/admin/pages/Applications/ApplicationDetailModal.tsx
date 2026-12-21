import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Mail,
  Phone,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  Send,
  Download,
  UserCheck,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { AdminApplication, AdminUser, adminApi } from '../../api/adminApi';
import { StatusPill } from '../../components/StatusPill';
import { ConfirmDialog } from '../../components/ConfirmDialog';

interface ApplicationDetailModalProps {
  application: AdminApplication | null;
  staffList?: AdminUser[];
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export const ApplicationDetailModal: React.FC<ApplicationDetailModalProps> = ({
  application,
  staffList = [],
  isOpen,
  onClose,
  onRefresh,
}) => {
  const [liveApp, setLiveApp] = useState<AdminApplication | null>(application);
  const [newNote, setNewNote] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [startDate, setStartDate] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10));

  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    action: () => Promise<void>;
    isDestructive: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    action: async () => {},
    isDestructive: false,
  });

  useEffect(() => {
    setLiveApp(application);
    setShowRejectInput(false);
    setRejectReason('');
    setNewNote('');
  }, [application, isOpen]);

  if (!isOpen || !liveApp) return null;

  const refreshDetail = async () => {
    try {
      const fresh = await adminApi.getApplication(liveApp.id);
      setLiveApp(fresh);
    } catch {
      // ignore
    }
    onRefresh();
    window.dispatchEvent(new Event('adminDataChanged'));
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    try {
      setIsSubmittingNote(true);
      await adminApi.addApplicationNote(liveApp.id, newNote.trim());
      setNewNote('');
      await refreshDetail();
    } catch (err) {
      console.error('Failed to add note:', err);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleAssignReviewer = async (reviewerEmail: string) => {
    if (!reviewerEmail) return;
    const staffMember = staffList.find((s) => s.email === reviewerEmail);
    const reviewerName = staffMember
      ? `${staffMember.firstName || ''} ${staffMember.lastName || ''}`.trim() || staffMember.name || staffMember.email
      : reviewerEmail;

    try {
      setIsAssigning(true);
      await adminApi.assignApplicationReviewer(liveApp.id, reviewerEmail, reviewerName);
      await refreshDetail();
    } catch (err) {
      console.error('Failed to assign reviewer:', err);
    } finally {
      setIsAssigning(false);
    }
  };

  const handleStatusChange = (status: 'approved' | 'rejected' | 'under_review') => {
    if (status === 'rejected' && !showRejectInput) {
      setShowRejectInput(true);
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title: `${status === 'approved' ? 'Approve' : status === 'rejected' ? 'Reject' : 'Mark Under Review'}`,
      message: `Change ${liveApp.applicantName}'s application status to "${status.replace('_', ' ')}"?${
        status === 'approved' || status === 'rejected'
          ? ` An automated email notification will be sent to ${liveApp.email}.`
          : ''
      }`,
      isDestructive: status === 'rejected',
      action: async () => {
        await adminApi.updateApplicationStatus(
          liveApp.id,
          status,
          status === 'rejected' && rejectReason.trim() ? rejectReason.trim() : undefined,
          status === 'approved' ? startDate : undefined
        );
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        setShowRejectInput(false);
        setRejectReason('');
        await refreshDetail();
      },
    });
  };

  const timeline =
    liveApp.statusHistory && liveApp.statusHistory.length > 0
      ? liveApp.statusHistory
      : [
          {
            status: liveApp.status || 'pending',
            changedBy: liveApp.email,
            reason: 'Application submitted',
            at: liveApp.submittedAt,
          },
        ];

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Side Drawer Panel */}
          <div className="fixed inset-y-0 right-0 flex max-w-full pl-8">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="w-screen max-w-lg bg-[#122526] border-l border-[#263D38] shadow-2xl flex flex-col text-[#CFCAC0]"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between px-6 py-4 border-b border-[#263D38] bg-[#0B1D1F]">
                <div className="space-y-1.5 pr-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className="text-base font-bold text-[#E9DDCA]"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {liveApp.applicantName}
                    </h3>
                    <span className="inline-flex items-center rounded-full border border-[#263D38] bg-[#172D2C] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#E9DDCA]">
                      {liveApp.type}
                    </span>
                    {liveApp.isDuplicate && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E9DDCA]/35 bg-[#E9DDCA]/12 px-2 py-0.5 text-[10px] font-semibold text-[#E9DDCA]">
                        <AlertTriangle className="h-3 w-3" /> Duplicate
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#8EA39D]">
                    <StatusPill status={liveApp.status} size="sm" />
                    <span className="inline-flex items-center gap-1" title={new Date(liveApp.submittedAt).toLocaleString()}>
                      <Calendar className="h-3 w-3 text-[#D8C3A5]" />
                      {new Date(liveApp.submittedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="rounded-lg p-1.5 text-[#8EA39D] hover:text-[#CFCAC0] hover:bg-[#1B3633] transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
                {/* Contact & Reviewer Card */}
                <div className="rounded-xl border border-[#263D38] bg-[#091719] p-4 space-y-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mail className="h-4 w-4 text-[#D8C3A5] shrink-0" />
                    <span className="text-[#CFCAC0] truncate">{liveApp.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-[#D8C3A5] shrink-0" />
                    <span className="text-[#CFCAC0]">{liveApp.phone || 'No phone provided'}</span>
                  </div>

                  {/* Assign Reviewer Selector */}
                  <div className="pt-2 border-t border-[#263D38] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[#8EA39D]">
                      <UserCheck className="h-4 w-4 text-[#D8C3A5] shrink-0" />
                      <span className="font-medium">Reviewer</span>
                    </div>
                    <select
                      value={liveApp.reviewerId || ''}
                      disabled={isAssigning}
                      onChange={(e) => handleAssignReviewer(e.target.value)}
                      aria-label="Assign reviewer"
                      className="rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1.5 text-xs text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none cursor-pointer disabled:opacity-50"
                    >
                      <option value="">Unassigned</option>
                      {staffList.map((s) => {
                        const name = `${s.firstName || ''} ${s.lastName || ''}`.trim() || s.name || s.email;
                        return (
                          <option key={s.id} value={s.email} className="bg-[#122526]">
                            {name} ({s.email})
                          </option>
                        );
                      })}
                      {liveApp.reviewerId &&
                        !staffList.some((s) => s.email === liveApp.reviewerId) && (
                          <option value={liveApp.reviewerId} className="bg-[#122526]">
                            {liveApp.reviewerName || liveApp.reviewerId}
                          </option>
                        )}
                    </select>
                  </div>
                </div>

                {/* Submitted Answers / Details */}
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-semibold text-[#8EA39D] uppercase tracking-wider">
                    Applicant Answers
                  </h4>
                  <div className="rounded-xl border border-[#263D38] bg-[#091719] p-4 space-y-3">
                    {Object.entries(liveApp.details || {}).map(([key, val]) => (
                      <div key={key} className="border-b border-[#263D38] pb-2.5 last:border-0 last:pb-0">
                        <div className="text-[10px] text-[#BDA98C] uppercase font-semibold tracking-wider">
                          {key.replace(/_/g, ' ')}
                        </div>
                        <div className="text-[#CFCAC0] mt-1 whitespace-pre-wrap leading-relaxed">
                          {typeof val === 'string' && val.startsWith('http') && val.includes('resume') ? (
                            <a
                              href={val}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[#E9DDCA] hover:underline font-medium"
                            >
                              <Download className="h-3.5 w-3.5" /> View Resume
                            </a>
                          ) : (
                            String(val || '—')
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Timeline / Status Audit Trail */}
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-semibold text-[#8EA39D] uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#D8C3A5]" /> Status Timeline
                  </h4>
                  <div className="rounded-xl border border-[#263D38] bg-[#091719] p-4">
                    <ol className="relative border-l border-[#263D38] ml-2 space-y-4">
                      {timeline.map((h, i) => (
                        <li key={i} className="ml-4">
                          <span
                            className={`absolute -left-1.5 mt-1 h-3 w-3 rounded-full border border-[#091719] ${
                              h.status === 'approved'
                                ? 'bg-[#D8C3A5]'
                                : h.status === 'rejected'
                                  ? 'bg-[#D97870]'
                                  : 'bg-[#E9DDCA]'
                            }`}
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold capitalize text-[#CFCAC0]">
                              {h.status.replace(/_/g, ' ')}
                            </span>
                            <span
                              className="text-[10px] text-[#BDA98C]"
                              title={new Date(h.at).toLocaleString()}
                            >
                              {new Date(h.at).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#8EA39D] mt-0.5">
                            by {h.changedBy}
                          </div>
                          {h.reason && (
                            <div className="mt-1 rounded-md bg-[#122526] border border-[#263D38] px-2.5 py-1.5 text-[11px] text-[#CFCAC0]">
                              {h.reason}
                            </div>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* Internal Reviewer Notes */}
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-semibold text-[#8EA39D] uppercase tracking-wider flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-[#D8C3A5]" /> Internal Notes ({liveApp.notes?.length || 0})
                  </h4>

                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {liveApp.notes && liveApp.notes.length > 0 ? (
                      liveApp.notes.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-lg border border-[#263D38] bg-[#091719] p-3"
                        >
                          <div className="flex justify-between text-[10px] text-[#8EA39D] mb-1">
                            <span className="font-semibold text-[#E9DDCA]">
                              {n.authorName}
                            </span>
                            <span>{new Date(n.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="text-[#CFCAC0] text-xs">{n.text}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-[#BDA98C] italic">No internal notes yet.</p>
                    )}
                  </div>

                  {/* Add Note Form */}
                  <form onSubmit={handleAddNote} className="flex gap-2">
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Write a reviewer note..."
                      className="flex-1 rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-xs text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D8C3A5] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingNote || !newNote.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8C3A5] px-3 py-2 text-xs font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Post</span>
                    </button>
                  </form>
                </div>

                {/* Rejection reason box */}
                {showRejectInput && (
                  <div className="p-4 rounded-xl border border-[#D97870]/35 bg-[#D97870]/10 space-y-2.5">
                    <label className="text-xs font-semibold text-[#CFCAC0] block">
                      Reason for rejection (optional, included in email if provided):
                    </label>
                    <textarea
                      rows={3}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="e.g. Positions for this session have been filled..."
                      className="w-full rounded-lg border border-[#D97870]/35 bg-[#091719] p-2.5 text-xs text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D97870] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRejectInput(false)}
                        className="px-3 py-1.5 text-xs font-medium text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange('rejected')}
                        className="rounded-lg bg-[#D97870] px-3 py-1.5 text-xs font-bold text-[#091719] hover:bg-[#e38c85] cursor-pointer"
                      >
                        Confirm Rejection
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Footer Action Buttons */}
              {!showRejectInput && (
                <div className="p-4 border-t border-[#263D38] bg-[#0B1D1F] flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[11px] text-[#8EA39D]">
                    Start date
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg border border-[#263D38] bg-[#122526] px-2 py-1.5 text-xs text-[#CFCAC0]" />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('under_review')}
                    className="rounded-lg border border-[#263D38] bg-[#122526] px-3 py-2 text-xs font-medium text-[#CFCAC0] hover:border-[#D8C3A5]/55 hover:bg-[#1B3633] transition-colors cursor-pointer"
                  >
                    Mark Under Review
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStatusChange('rejected')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97870]/35 bg-[#D97870]/12 px-3.5 py-2 text-xs font-semibold text-[#D97870] hover:bg-[#D97870]/22 transition-colors cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" /> Reject
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange('approved')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8C3A5] px-4 py-2 text-xs font-bold text-[#091719] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <CheckCircle className="h-4 w-4" /> Approve
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        isDestructive={confirmDialog.isDestructive}
        onConfirm={confirmDialog.action}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />
    </>
  );
};
