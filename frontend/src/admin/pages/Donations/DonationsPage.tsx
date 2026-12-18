import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Edit3,
  Pause,
  Play,
  GraduationCap,
  HeartPulse,
  Baby,
  Utensils,
  Sparkles,
  Building2,
  Users,
  AlertCircle,
  RefreshCw,
  Check,
  Clock,
  Zap,
  HeartHandshake,
  ListFilter,
  IndianRupee,
} from 'lucide-react';
import {
  adminApi,
  AdminCampaign,
  AdminDonation,
  FundraisingDashboardData,
} from '../../api/adminApi';
import { usePermissions } from '../../hooks/usePermissions';
import { CircularProgressRing } from './components/CircularProgressRing';
import { CampaignCountdown } from './components/CampaignCountdown';
import { FundraisingTrendChart } from './components/FundraisingTrendChart';
import { DonationsLedgerSection } from './components/DonationsLedgerSection';
import { ManualDonationModal } from './ManualDonationModal';
import { DonationDetailModal } from './DonationDetailModal';
import { CampaignModal } from './CampaignModal';

const CATEGORY_META: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; barColor: string; iconColor: string }
> = {
  Education: { icon: GraduationCap, barColor: '#D8C3A5', iconColor: '#E9DDCA' },
  Healthcare: { icon: HeartPulse, barColor: '#36BFA0', iconColor: '#36BFA0' },
  'Child Welfare': { icon: Baby, barColor: '#BDA98C', iconColor: '#D8C3A5' },
  'Food Distribution': { icon: Utensils, barColor: '#E9DDCA', iconColor: '#D8C3A5' },
  'Women Empowerment': { icon: Sparkles, barColor: '#78B8A8', iconColor: '#78B8A8' },
  'Community Development': { icon: Building2, barColor: '#36BFA0', iconColor: '#78B8A8' },
};

const AVATAR_TONES = [
  'bg-[#172D2C] text-[#E9DDCA] border-[#263D38]',
  'bg-[#142827] text-[#36BFA0] border-[#263D38]',
  'bg-[#172D2C] text-[#D8C3A5] border-[#263D38]',
  'bg-[#1B3633] text-[#78B8A8] border-[#263D38]',
];

function formatRelativeTime(isoDate: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getInitials(name: string, isAnonymous?: boolean): string {
  if (isAnonymous) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function renderEditorialTitle(title: string) {
  const words = title.trim().split(/\s+/);
  if (words.length <= 1) {
    return <span className="italic text-[#D8C3A5]">{title}</span>;
  }
  const splitAt = words.length > 3 ? words.length - 2 : words.length - 1;
  const lead = words.slice(0, splitAt).join(' ');
  const highlight = words.slice(splitAt).join(' ');
  return (
    <>
      {lead}{' '}
      <span className="italic font-medium text-[#D8C3A5]">{highlight}</span>
    </>
  );
}

function computeRemainingDuration(endDate?: string, status?: string): string {
  if (status === 'paused') return 'Paused';
  if (!endDate) return 'Ongoing';
  const diff = new Date(endDate).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) return 'Ended';
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return `${days} ${days === 1 ? 'day' : 'days'} left`;
}

export default function DonationsPage() {
  const { can } = usePermissions();
  const canCreate = can('donations.create');
  const canEdit = can('donations.edit');

  // Dashboard analytics state
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('all');
  const [chartRange, setChartRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [chartStartDate, setChartStartDate] = useState<string>('');
  const [chartEndDate, setChartEndDate] = useState<string>('');
  const [dashboard, setDashboard] = useState<FundraisingDashboardData | null>(null);
  const [isDashLoading, setIsDashLoading] = useState<boolean>(true);
  const [dashError, setDashError] = useState<string | null>(null);

  // Ledger state
  const [donations, setDonations] = useState<AdminDonation[]>([]);
  const [totalDonations, setTotalDonations] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const pageSize = 15;
  const [isLedgerLoading, setIsLedgerLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [ledgerCampaignFilter, setLedgerCampaignFilter] = useState<string>('all');
  const [ledgerStartDate, setLedgerStartDate] = useState<string>('');
  const [ledgerEndDate, setLedgerEndDate] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Modals
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState<AdminDonation | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<AdminCampaign | null>(null);
  const [isTogglingCampaign, setIsTogglingCampaign] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      setIsDashLoading(true);
      setDashError(null);
      const data = await adminApi.getFundraisingDashboard({
        campaignId: selectedCampaignId !== 'all' ? selectedCampaignId : undefined,
        range: chartRange,
        startDate: chartStartDate || undefined,
        endDate: chartEndDate || undefined,
      });
      setDashboard(data);
    } catch (err: any) {
      console.error('Failed to load fundraising dashboard:', err);
      setDashError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to load fundraising analytics.'
      );
    } finally {
      setIsDashLoading(false);
    }
  }, [selectedCampaignId, chartRange, chartStartDate, chartEndDate]);

  const fetchLedger = useCallback(async () => {
    try {
      setIsLedgerLoading(true);
      const res = await adminApi.listDonations({
        status: statusFilter || undefined,
        campaignId: ledgerCampaignFilter !== 'all' ? ledgerCampaignFilter : undefined,
        startDate: ledgerStartDate || undefined,
        endDate: ledgerEndDate || undefined,
        q: search || undefined,
        page,
        pageSize,
      });
      setDonations(res.data || []);
      setTotalDonations(res.meta?.count || 0);
    } catch (err) {
      console.error('Failed to load donations ledger:', err);
    } finally {
      setIsLedgerLoading(false);
    }
  }, [page, pageSize, statusFilter, ledgerCampaignFilter, ledgerStartDate, ledgerEndDate, search]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger]);

  const refreshAll = () => {
    fetchDashboard();
    fetchLedger();
  };

  const handleToggleCampaignStatus = async () => {
    const targetCampaign = dashboard?.activeCampaign;
    if (!targetCampaign) return;
    try {
      setIsTogglingCampaign(true);
      await adminApi.toggleCampaignStatus(targetCampaign.id);
      await fetchDashboard();
    } catch (err) {
      console.error('Failed to toggle campaign status:', err);
      alert('Unable to update campaign status.');
    } finally {
      setIsTogglingCampaign(false);
    }
  };

  const handleOpenInspectDonation = async (id: string) => {
    const inLedger = donations.find((d) => d.id === id);
    if (inLedger) {
      setSelectedDonation(inLedger);
      setIsDetailModalOpen(true);
      return;
    }
    try {
      const full = await adminApi.getDonation(id);
      setSelectedDonation(full);
      setIsDetailModalOpen(true);
    } catch (err) {
      console.error('Failed to fetch donation details:', err);
    }
  };

  const scrollToLedger = () => {
    document
      .getElementById('donations-ledger-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeCampaign = dashboard?.activeCampaign || null;
  const overview = dashboard?.overview;
  const campaigns = dashboard?.campaigns || [];
  const progressClamped = Math.max(0, Math.min(100, overview?.percentageAchieved || 0));
  const topDonorAvatars = (dashboard?.topDonors || []).slice(0, 3);
  const extraDonorsCount = Math.max(0, (overview?.totalDonors || 0) - topDonorAvatars.length);

  return (
    <div className="space-y-5 text-[#CFCAC0]">
      {/* Error Banner */}
      {dashError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>Failed to load fundraising data: {dashError}</span>
          </div>
          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-100 hover:bg-rose-500/30 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      {/* ================================================================
          UNIFIED LUXURY DARK-GOLD FRAME (MATCHING REFERENCE COMPOSITION)
         ================================================================ */}
      <div
        className="overflow-hidden rounded-2xl border border-[#263D38] shadow-[0_8px_28px_rgba(0,0,0,0.35)]"
        style={{ backgroundColor: "#0A191A" }}
      >
        {/* TOP HEADER BAR */}
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-[#263D38] bg-[#0D2021] px-4 sm:px-6 py-3.5">
          {/* Left: SCNSWF Branding */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D8C3A5]/50 bg-[#D8C3A5] text-[#091719]">
              <HeartHandshake className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div
                className="text-base font-bold text-[#E9DDCA] leading-tight truncate"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                SCNSWF Admin
              </div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#8EA39D] truncate mt-0.5">
                Social Community Network for Social Welfare Foundation
              </div>
            </div>
          </div>

          {/* Right: Live Badge + Campaign Switcher + Donor Stack + Admin Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live / Paused Pill */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-widest ${
                activeCampaign?.status === 'paused'
                  ? 'border-[#D8C3A5]/40 bg-[#D8C3A5]/10 text-[#E9DDCA]'
                  : 'border-[#36BFA0]/35 bg-[#172D2C] text-[#36BFA0]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeCampaign?.status === 'paused'
                    ? 'bg-[#E9DDCA]'
                    : 'bg-[#36BFA0] animate-pulse'
                }`}
              />
              {activeCampaign?.status === 'paused'
                ? 'Paused Campaign'
                : activeCampaign?.status === 'completed'
                  ? 'Completed'
                  : 'Live Campaign'}
            </span>

            {/* Campaign Selector */}
            <select
              value={selectedCampaignId}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedCampaignId(val);
                setLedgerCampaignFilter(val);
                setPage(1);
              }}
              aria-label="Select campaign"
              className="rounded-lg border border-[#263D38] bg-[#091719] px-2.5 py-1 text-[11px] text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none max-w-[210px]"
            >
              <option value="all">Featured / All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            {/* Stacked Donor Avatars (Real DB Top Donors) */}
            {topDonorAvatars.length > 0 && (
              <div className="hidden sm:flex items-center -space-x-2 pl-1">
                {topDonorAvatars.map((d, i) => (
                  <div
                    key={`${d.rank}-${d.name}`}
                    title={d.name}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold ring-2 ring-[#0D2021] ${
                      AVATAR_TONES[i % AVATAR_TONES.length]
                    }`}
                  >
                    {getInitials(d.name, d.isAnonymous)}
                  </div>
                ))}
                {extraDonorsCount > 0 && (
                  <div className="flex h-7 min-w-[28px] px-1.5 items-center justify-center rounded-full border border-[#263D38] bg-[#122526] text-[10px] font-semibold text-[#8EA39D] ring-2 ring-[#0D2021]">
                    +{extraDonorsCount}
                  </div>
                )}
              </div>
            )}

            {/* Admin Actions */}
            <div className="flex flex-wrap items-center gap-1.5 pl-1 border-l border-[#263D38]">
              {canCreate && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCampaign(null);
                    setIsCampaignModalOpen(true);
                  }}
                  title="Create Campaign"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1 text-[11px] font-medium text-[#E9DDCA] hover:border-[#D8C3A5]/50 transition-colors cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Campaign</span>
                </button>
              )}

              {canEdit && activeCampaign && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCampaign(activeCampaign);
                      setIsCampaignModalOpen(true);
                    }}
                    title="Edit Campaign"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1 text-[11px] font-medium text-[#CFCAC0] hover:border-[#D8C3A5]/50 transition-colors cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3 text-[#D8C3A5]" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={isTogglingCampaign}
                    onClick={handleToggleCampaignStatus}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1 text-[11px] font-medium text-[#CFCAC0] hover:border-[#D8C3A5]/50 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {activeCampaign.status === 'paused' ? (
                      <>
                        <Play className="h-3 w-3 text-[#D8C3A5]" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3 w-3 text-[#E9DDCA]" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={scrollToLedger}
                className="inline-flex items-center gap-1 rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1 text-[11px] font-medium text-[#CFCAC0] hover:border-[#D8C3A5]/50 transition-colors cursor-pointer"
              >
                <ListFilter className="h-3 w-3 text-[#8EA39D]" />
                <span>View All</span>
              </button>

              {canCreate && (
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#D8C3A5] px-3 py-1 text-[11px] font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors cursor-pointer"
                >
                  <IndianRupee className="h-3 w-3" />
                  <span>Add Donation</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* THREE SEAMLESS COLUMNS WITH HAIRLINE DIVIDERS */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* ============================================================
              LEFT SIDEBAR – Cause Allocation & Live Activity
             ============================================================ */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-[#0B1D1F]/75 border-b lg:border-b-0 lg:border-r border-[#263D38] flex flex-col divide-y divide-[#263D38]">
            {/* 1. Cause Allocation */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                  Cause Allocation
                </h3>
                {dashboard && dashboard.testDonationsCount > 0 && (
                  <span
                    title="Test transactions appear in ledger only"
                    className="text-[10px] text-[#D8C3A5]"
                  >
                    {dashboard.testDonationsCount} Test Txn
                  </span>
                )}
              </div>

              {isDashLoading && !dashboard ? (
                <div className="space-y-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="h-9 rounded bg-[#122526] animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {(dashboard?.causeAllocation || []).map((cat) => {
                    const meta = CATEGORY_META[cat.category] || {
                      icon: Building2,
                      barColor: '#D8C3A5',
                      iconColor: '#E9DDCA',
                    };
                    const Icon = meta.icon;
                    return (
                      <div key={cat.category} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#263D38] bg-[#122526]"
                              style={{ color: meta.iconColor }}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="truncate font-medium text-[#CFCAC0]">
                              {cat.category}
                            </span>
                          </div>
                          <span className="shrink-0 font-semibold text-[#E9DDCA] tabular-nums">
                            {cat.percentage}%
                          </span>
                        </div>

                        <div className="h-1 w-full rounded-full bg-[#172D2C] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.min(100, cat.percentage)}%`,
                              backgroundColor: meta.barColor,
                            }}
                          />
                        </div>

                        <div className="text-right text-[10px] text-[#8EA39D] tabular-nums">
                          ₹{cat.amount.toLocaleString('en-IN')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Three Circular Progress Indicators */}
            <div className="p-4 sm:p-5">
              <div className="grid grid-cols-3 gap-2">
                <CircularProgressRing
                  percentage={dashboard?.donorRetention.returningDonorsPct || 0}
                  label="Donors Returning"
                  color="#D8C3A5"
                />
                <CircularProgressRing
                  percentage={dashboard?.donorRetention.goalReachedPct || 0}
                  label="Goal Reached"
                  color="#36BFA0"
                />
                <CircularProgressRing
                  percentage={dashboard?.donorRetention.newDonorsPct || 0}
                  label="New Donors"
                  color="#78B8A8"
                />
              </div>
            </div>

            {/* 3. Live Activity Feed */}
            <div className="p-4 sm:p-5 flex-1 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                  Live Activity
                </h3>
                <span className="h-1.5 w-1.5 rounded-full bg-[#36BFA0] animate-pulse" />
              </div>

              {isDashLoading && !dashboard ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="h-11 rounded bg-[#122526] animate-pulse" />
                  ))}
                </div>
              ) : !dashboard?.liveActivity?.length ? (
                <div className="rounded-lg border border-[#263D38] bg-[#122526]/60 p-4 text-center text-xs text-[#8EA39D]">
                  No verified live donations recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-[#263D38] max-h-[340px] overflow-y-auto pr-1">
                  {dashboard.liveActivity.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenInspectDonation(item.id)}
                      className="w-full py-2.5 first:pt-0 text-left hover:bg-[#1B3633] rounded transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-2 text-xs leading-snug">
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                            idx % 2 === 0 ? 'bg-[#D8C3A5]' : 'bg-[#D8C3A5]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-semibold text-[#CFCAC0]">
                            {item.donorName}
                          </span>{' '}
                          <span className="text-[#8EA39D]">donated</span>{' '}
                          <span className="font-semibold text-[#E9DDCA] tabular-nums">
                            ₹{item.amount.toLocaleString('en-IN')}
                          </span>{' '}
                          <span className="text-[#8EA39D]">to {item.category}</span>
                          <div className="text-[10px] text-[#BDA98C] mt-1">
                            {formatRelativeTime(item.createdAt)} • {item.campaignTitle}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* ============================================================
              CENTER STAGE – Main Campaign Overview
             ============================================================ */}
          <section className="lg:col-span-8 xl:col-span-6 p-5 sm:p-6 lg:p-7 space-y-6">
            {isDashLoading && !dashboard ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-4 w-44 rounded bg-[#122526]" />
                <div className="h-14 w-3/4 rounded bg-[#122526]" />
                <div className="h-4 w-full rounded bg-[#122526]" />
                <div className="h-16 w-full rounded bg-[#122526]" />
              </div>
            ) : (
              <>
                {/* Campaign Header + Serif Hero */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8C3A5]">
                      <span>✦</span>
                      <span>
                        {activeCampaign?.category || 'Annual Impact Campaign'} •{' '}
                        {activeCampaign
                          ? new Date(activeCampaign.start_date).getFullYear()
                          : new Date().getFullYear()}
                      </span>
                    </div>

                    {activeCampaign && (
                      <span className="text-[11px] text-[#8EA39D]">
                        {new Date(activeCampaign.start_date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        —{' '}
                        {new Date(activeCampaign.end_date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    )}
                  </div>

                  <h1
                    className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#E9DDCA] leading-[1.12] tracking-tight max-w-2xl"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {renderEditorialTitle(
                      activeCampaign?.title || 'Together, We Can Build a Better Tomorrow.'
                    )}
                  </h1>

                  <p className="text-xs sm:text-sm text-[#8EA39D] leading-relaxed max-w-xl">
                    {activeCampaign?.description ||
                      'SCNSWF community relief initiative supporting mobile medical care, child education, nutrition, and women-led livelihoods.'}
                  </p>
                </div>

                {/* Primary Hero Metric + Glowing Progress Bar */}
                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div
                      className="text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#CFCAC0] tabular-nums leading-none"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      ₹{(overview?.totalRaised || 0).toLocaleString('en-IN')}
                    </div>

                    <div className="flex items-baseline gap-2 text-xs sm:text-sm text-[#8EA39D]">
                      <span>
                        of ₹{(overview?.targetAmount || 0).toLocaleString('en-IN')} goal
                      </span>
                      <span className="font-bold text-[#E9DDCA] tabular-nums">
                        {overview?.percentageAchieved || 0}%
                      </span>
                    </div>
                  </div>

                  {/* Slim Glowing Gold Progress Bar with Leading Knob */}
                  <div className="relative h-2 w-full rounded-full bg-[#172D2C] border border-[#263D38]">
                    <div
                      className="relative h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${progressClamped}%`,
                        minWidth: progressClamped > 0 ? '10px' : '0px',
                        background:
                          'linear-gradient(90deg, #248F79 0%, #36BFA0 58%, #D8C3A5 100%)',
                      }}
                    >
                      {progressClamped > 0 && (
                        <span
                          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 h-3.5 w-3.5 rounded-full bg-[#CFCAC0] border-2 border-[#D8C3A5]"
                        />
                      )}
                    </div>
                  </div>

                  {/* Metadata Sub-row */}
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#8EA39D] pt-0.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#8EA39D]" />
                      {computeRemainingDuration(
                        activeCampaign?.end_date,
                        activeCampaign?.status
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#E9DDCA]" />
                      <strong className="font-semibold text-[#CFCAC0]">
                        {overview?.totalDonors || 0}
                      </strong>{' '}
                      donors
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-[#E9DDCA]" />
                      <strong className="font-semibold text-[#CFCAC0]">
                        ₹{(overview?.averageDonation || 0).toLocaleString('en-IN')}
                      </strong>{' '}
                      avg gift
                    </span>
                  </div>
                </div>

                {/* Four Compact Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-[#263D38] bg-[#142827] px-4 py-3.5">
                    <div
                      className="text-xl font-bold text-[#E9DDCA] tabular-nums"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      ₹{(overview?.donationsTodayAmount || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                      Today
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#263D38] bg-[#142827] px-4 py-3.5">
                    <div
                      className={`text-xl font-bold tabular-nums ${
                        (overview?.growthVsLastWeekPct || 0) >= 0
                          ? 'text-[#D8C3A5]'
                          : 'text-rose-400'
                      }`}
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {(overview?.growthVsLastWeekPct || 0) > 0 ? '+' : ''}
                      {overview?.growthVsLastWeekPct ?? 0}%
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                      Vs Last Week
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#263D38] bg-[#142827] px-4 py-3.5">
                    <div
                      className="text-xl font-bold text-[#E9DDCA] tabular-nums"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      ₹{(overview?.largestDonation?.amount || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D] truncate">
                      Largest Gift
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#263D38] bg-[#142827] px-4 py-3.5">
                    <div
                      className="text-xl font-bold text-[#D97870] tabular-nums"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {overview?.todayDonorsCount || 0}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                      Today Donors
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Fundraising Trend Chart */}
            <FundraisingTrendChart
              data={dashboard?.trendSeries || []}
              range={chartRange}
              onRangeChange={(r) => setChartRange(r)}
              startDate={chartStartDate}
              endDate={chartEndDate}
              onDateChange={(s, e) => {
                setChartStartDate(s);
                setChartEndDate(e);
              }}
              isLoading={isDashLoading && !dashboard}
            />

            {/* Recent Donations Bottom Row (Horizontal Cards) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                  Recent Donations
                </h3>
                <button
                  type="button"
                  onClick={scrollToLedger}
                  className="text-[11px] font-medium text-[#D8C3A5] hover:text-[#E9DDCA] transition-colors cursor-pointer"
                >
                  View all records →
                </button>
              </div>

              {isDashLoading && !dashboard ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-28 rounded-xl bg-[#122526] animate-pulse" />
                  ))}
                </div>
              ) : !dashboard?.recentDonations?.length ? (
                <div className="rounded-xl border border-[#263D38] bg-[#122526]/70 p-5 text-center text-xs text-[#8EA39D]">
                  Verified online or manual donations will appear here once recorded.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {dashboard.recentDonations.slice(0, 4).map((rec, i) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => handleOpenInspectDonation(rec.id)}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#263D38] bg-[#122526]/90 p-3.5 text-left hover:border-[#D8C3A5]/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between w-full">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full border text-[11px] font-bold ${
                            AVATAR_TONES[i % AVATAR_TONES.length]
                          }`}
                        >
                          {getInitials(rec.donorName, rec.isAnonymous)}
                        </div>
                        <span className="text-[10px] text-[#BDA98C]">
                          {formatRelativeTime(rec.createdAt)}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#CFCAC0] truncate">
                          {rec.donorName}
                        </div>
                        <div className="text-[10px] text-[#8EA39D] truncate mt-0.5">
                          {rec.category}
                        </div>
                      </div>

                      <div
                        className="text-base font-bold text-[#E9DDCA] tabular-nums"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        ₹{rec.amount.toLocaleString('en-IN')}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ============================================================
              RIGHT PANEL – Campaign Insights
             ============================================================ */}
          <aside className="lg:col-span-12 xl:col-span-3 bg-[#0B1D1F]/75 border-t xl:border-t-0 xl:border-l border-[#263D38] grid grid-cols-1 md:grid-cols-3 xl:grid-cols-1 divide-y md:divide-y-0 md:divide-x xl:divide-x-0 xl:divide-y divide-[#263D38]">
            {/* 1. Campaign Countdown */}
            <div className="p-4 sm:p-5">
              <CampaignCountdown
                endDate={activeCampaign?.end_date}
                status={activeCampaign?.status}
              />
            </div>

            {/* 2. Top Donors */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                  Top Donors
                </h3>
                <span className="text-[10px] text-[#BDA98C]">Ranked</span>
              </div>

              {isDashLoading && !dashboard ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div key={idx} className="h-10 rounded bg-[#122526] animate-pulse" />
                  ))}
                </div>
              ) : !dashboard?.topDonors?.length ? (
                <div className="rounded-lg border border-[#263D38] bg-[#122526]/60 p-4 text-center text-xs text-[#8EA39D]">
                  No donor leaderboard entries yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {dashboard.topDonors.map((donor, idx) => (
                    <div
                      key={`${donor.rank}-${donor.name}`}
                      className="flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-3 text-[11px] font-semibold text-[#8EA39D] tabular-nums">
                          {donor.rank}
                        </span>
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                            donor.isAnonymous
                              ? 'border-[#263D38] bg-[#122526] text-[#8EA39D]'
                              : AVATAR_TONES[idx % AVATAR_TONES.length]
                          }`}
                        >
                          {getInitials(donor.name, donor.isAnonymous)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#CFCAC0] truncate">
                            {donor.name}
                          </div>
                          <div className="text-[10px] text-[#BDA98C]">
                            {donor.donationCount}{' '}
                            {donor.donationCount === 1 ? 'donation' : 'donations'}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-[#CFCAC0] tabular-nums">
                        ₹{donor.totalAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Campaign Milestones */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
                  Campaign Milestones
                </h3>
              </div>

              <div className="space-y-3">
                {(dashboard?.milestones || []).map((m) => {
                  const isDone = m.state === 'completed';
                  const isOngoing = m.state === 'ongoing';
                  return (
                    <div
                      key={m.key}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isDone
                              ? 'bg-[#36BFA0]'
                              : isOngoing
                                ? 'bg-[#E9DDCA] animate-pulse'
                                : 'bg-[#263D38]'
                          }`}
                        />
                        <span
                          className={`truncate ${
                            isDone
                              ? 'text-[#8EA39D] line-through decoration-[#8EA39D]/60'
                              : isOngoing
                                ? 'font-semibold text-[#CFCAC0]'
                                : 'text-[#8EA39D]'
                          }`}
                        >
                          {m.label}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 tabular-nums ${
                          isDone
                            ? 'text-[#36BFA0]'
                            : isOngoing
                              ? 'text-[#E9DDCA]'
                              : 'text-[#BDA98C]'
                        }`}
                      >
                        {isDone ? (
                          <>
                            <Check className="h-3 w-3" /> Done
                          </>
                        ) : isOngoing ? (
                          'In progress'
                        ) : m.targetPct > 0 ? (
                          `₹${m.thresholdAmount.toLocaleString('en-IN')}`
                        ) : (
                          'Upcoming'
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* FULL DONATIONS LEDGER & REPORTS */}
      <DonationsLedgerSection
        donations={donations}
        total={totalDonations}
        page={page}
        pageSize={pageSize}
        isLoading={isLedgerLoading}
        campaigns={campaigns}
        dashboardData={dashboard}
        search={search}
        onSearchChange={(q) => {
          setSearch(q);
          setPage(1);
        }}
        campaignFilter={ledgerCampaignFilter}
        onCampaignFilterChange={(id) => {
          setLedgerCampaignFilter(id);
          setPage(1);
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={(st) => {
          setStatusFilter(st);
          setPage(1);
        }}
        startDate={ledgerStartDate}
        endDate={ledgerEndDate}
        onDateFilterChange={(s, e) => {
          setLedgerStartDate(s);
          setLedgerEndDate(e);
          setPage(1);
        }}
        onPageChange={(newPage) => setPage(newPage)}
        onSelectDonation={(d) => {
          setSelectedDonation(d);
          setIsDetailModalOpen(true);
        }}
        onOpenManualDonation={() => setIsManualModalOpen(true)}
        canCreateDonation={canCreate}
      />

      {/* Modals */}
      <ManualDonationModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onSuccess={refreshAll}
        campaigns={campaigns}
        defaultCampaignId={activeCampaign?.id || null}
      />

      <DonationDetailModal
        donation={selectedDonation}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onRefresh={refreshAll}
      />

      <CampaignModal
        isOpen={isCampaignModalOpen}
        campaign={editingCampaign}
        onClose={() => setIsCampaignModalOpen(false)}
        onSuccess={() => {
          fetchDashboard();
        }}
      />
    </div>
  );
}
