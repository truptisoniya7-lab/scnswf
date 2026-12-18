import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Layers,
  CheckCircle2,
  FileEdit,
  Image as ImageIcon,
  Eye,
  X,
} from 'lucide-react';
import { DataTable, Column } from '../../components/DataTable';
import { FilterBar } from '../../components/FilterBar';
import { StatusPill } from '../../components/StatusPill';
import { StatCard } from '../../components/StatCard';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { AdminPageHeader, AdminErrorBanner, AdminToast } from '../../components/AdminUi';
import { usePermissions } from '../../hooks/usePermissions';
import { adminApi } from '../../api/adminApi';

type ContentType = 'programs' | 'events' | 'gallery' | 'stories';

export default function ContentPage() {
  const { isSuperadmin } = usePermissions();
  const [activeType, setActiveType] = useState<ContentType>('programs');
  const [items, setItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Search & status filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Preview modal
  const [previewItem, setPreviewItem] = useState<any | null>(null);

  // New item modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('published');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete confirm dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    id: string;
    title: string;
  }>({
    isOpen: false,
    id: '',
    title: '',
  });

  const fetchContent = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await adminApi.listContent(activeType);
      setItems(data || []);
    } catch (err: any) {
      console.error('Failed to load content:', err);
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to fetch content from database.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeType]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const handleDelete = async () => {
    try {
      await adminApi.deleteContent(activeType, confirmDialog.id);
      setConfirmDialog({ isOpen: false, id: '', title: '' });
      setToast('Content item deleted.');
      fetchContent();
    } catch (err) {
      console.error('Failed to delete content:', err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      setIsSubmitting(true);
      const autoSlug = slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const fallbackImage =
        activeType === 'stories'
          ? 'https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?auto=format&fit=crop&w=1200&q=80'
          : 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=1200&q=80';
      const resolvedImage = coverImageUrl.trim() || fallbackImage;

      let payload: any = {
        title: title.trim(),
        status,
      };

      if (activeType === 'programs') {
        payload = {
          ...payload,
          slug: autoSlug,
          summary: description.slice(0, 150),
          description,
          problem_addressed: 'Health disparities in underserved communities.',
          geographical_coverage: 'Odisha and eastern districts',
          cover_image_url: resolvedImage,
          display_order: items.length + 1,
        };
      } else if (activeType === 'events') {
        payload = {
          ...payload,
          slug: autoSlug,
          description,
          location: 'Bhubaneswar, Odisha',
          cover_image_url: resolvedImage,
          start_datetime: new Date().toISOString(),
          end_datetime: new Date(Date.now() + 86400000).toISOString(),
        };
      } else if (activeType === 'gallery') {
        payload = {
          ...payload,
          description,
          cover_image_url: resolvedImage,
        };
      } else if (activeType === 'stories') {
        payload = {
          ...payload,
          slug: autoSlug,
          summary: description.slice(0, 150),
          body: description,
          published_at: new Date().toISOString(),
          cover_image_url: resolvedImage,
        };
      }

      await adminApi.createContent(activeType, payload);
      setIsAddModalOpen(false);
      setTitle('');
      setDescription('');
      setSlug('');
      setCoverImageUrl('');
      setToast('Content item published.');
      fetchContent();
    } catch (err) {
      console.error('Failed to create content item:', err);
      alert('Failed to create content item.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const publishedCount = items.filter((i) => (i.status || 'published') === 'published').length;
  const draftCount = items.filter((i) => i.status === 'draft').length;
  const withImageCount = items.filter((i) => Boolean(i.cover_image_url)).length;

  const filteredItems = items.filter((item) => {
    if (statusFilter && (item.status || 'published') !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.slug || '').toLowerCase().includes(q) ||
        (item.description || item.summary || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const columns: Column<any>[] = [
    {
      header: 'Content',
      cell: (row) => (
        <div className="flex items-center gap-3">
          {row.cover_image_url ? (
            <img
              src={row.cover_image_url}
              alt={row.title}
              className="h-9 w-12 rounded-md object-cover border border-[#263D38] shrink-0"
            />
          ) : (
            <div className="flex h-9 w-12 shrink-0 items-center justify-center rounded-md border border-[#263D38] bg-[#091719] text-[#BDA98C]">
              <ImageIcon className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="font-semibold text-[#CFCAC0] truncate max-w-md">{row.title}</div>
            {row.slug && <div className="text-[10px] text-[#BDA98C] font-mono">/{row.slug}</div>}
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusPill status={row.status || 'published'} size="sm" />,
    },
    {
      header: 'Created',
      cell: (row) => (
        <span className="text-[#8EA39D] text-xs">
          {new Date(row.created_at || row.createdAt || Date.now()).toLocaleDateString('en-IN')}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'w-24 text-right',
      cell: (row: any) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setPreviewItem(row)}
            title="Preview item"
            className="rounded-md p-1.5 text-[#8EA39D] hover:text-[#E9DDCA] hover:bg-[#1B3633] transition-colors cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          {isSuperadmin && (
            <button
              type="button"
              onClick={() =>
                setConfirmDialog({
                  isOpen: true,
                  id: row.id,
                  title: row.title,
                })
              }
              className="rounded-md p-1.5 text-[#8EA39D] hover:text-[#D97870] hover:bg-[#D97870]/12 transition-colors cursor-pointer"
              title="Delete item"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Website Content Management"
        subtitle="Publish and organize healthcare programs, community events, gallery albums, and impact stories"
        actions={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8C3A5] px-3.5 py-2 text-xs font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New {activeType === 'stories' ? 'Story' : activeType.slice(0, -1)}</span>
          </button>
        }
      />

      {error && (
        <AdminErrorBanner
          message={`Failed to load content: ${error}`}
          onRetry={fetchContent}
        />
      )}

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Items"
          value={items.length}
          subtitle={`In ${activeType}`}
          icon={Layers}
          accentColor="gold"
        />
        <StatCard
          title="Published Content"
          value={publishedCount}
          subtitle="Live on public website"
          icon={CheckCircle2}
          accentColor="emerald"
        />
        <StatCard
          title="Draft Content"
          value={draftCount}
          subtitle="Awaiting publication"
          icon={FileEdit}
          accentColor="amber"
        />
        <StatCard
          title="Media Assets"
          value={withImageCount}
          subtitle="Items with cover imagery"
          icon={ImageIcon}
          accentColor="neutral"
        />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#263D38] gap-4 sm:gap-6 text-xs font-semibold overflow-x-auto whitespace-nowrap">
        {(['programs', 'events', 'gallery', 'stories'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => {
              setActiveType(type);
              setSearch('');
              setStatusFilter('');
            }}
            className={`pb-3 capitalize transition-colors cursor-pointer ${
              activeType === type
                ? 'border-b-2 border-[#D8C3A5] text-[#E9DDCA]'
                : 'text-[#8EA39D] hover:text-[#CFCAC0]'
            }`}
          >
            {type === 'stories' ? 'Impact Stories' : type}
          </button>
        ))}
      </div>

      {/* Search & Status Filter */}
      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={`Search ${activeType}...`}
        dropdowns={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'Published', value: 'published' },
              { label: 'Draft', value: 'draft' },
            ],
          },
        ]}
      />

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredItems}
        isLoading={isLoading}
        onRowClick={(row) => setPreviewItem(row)}
        emptyMessage={`No ${activeType} found.`}
        emptyDescription="Create a new entry or adjust your active filters."
      />

      {/* Create Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl border border-[#263D38] bg-[#122526] shadow-2xl p-5 sm:p-6 text-[#CFCAC0] text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#263D38] pb-3">
              <h3
                className="text-base font-bold text-[#E9DDCA] capitalize"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Add New {activeType === 'stories' ? 'Story' : activeType.slice(0, -1)}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter title..."
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D8C3A5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Slug (Optional)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D8C3A5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D8C3A5] focus:outline-none"
                />
                {coverImageUrl.trim() && (
                  <img
                    src={coverImageUrl}
                    alt="Cover preview"
                    className="mt-2 h-28 w-full object-cover rounded-lg border border-[#263D38]"
                  />
                )}
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Description / Content
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed description..."
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D8C3A5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  Publishing Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                >
                  <option value="published">Published (Visible on site)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-[#263D38]">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#263D38] bg-[#0B1D1F] text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#D8C3A5] text-[#091719] font-bold hover:bg-[#E9DDCA] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Create Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview / Image Inspector Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-xl border border-[#263D38] bg-[#122526] shadow-2xl overflow-hidden text-[#CFCAC0] text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            {previewItem.cover_image_url && (
              <img
                src={previewItem.cover_image_url}
                alt={previewItem.title}
                className="h-48 w-full object-cover border-b border-[#263D38]"
              />
            )}
            <div className="p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3
                    className="text-lg font-bold text-[#E9DDCA]"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {previewItem.title}
                  </h3>
                  {previewItem.slug && (
                    <div className="text-[11px] font-mono text-[#E9DDCA] mt-0.5">
                      /{previewItem.slug}
                    </div>
                  )}
                </div>
                <StatusPill status={previewItem.status || 'published'} size="sm" />
              </div>

              <p className="text-[#8EA39D] leading-relaxed whitespace-pre-wrap">
                {previewItem.description || previewItem.body || previewItem.summary || 'No description provided.'}
              </p>

              <div className="pt-3 border-t border-[#263D38] flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-lg border border-[#263D38] bg-[#0B1D1F] px-4 py-2 text-xs font-medium text-[#CFCAC0] hover:border-[#D8C3A5]/55 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title="Delete Content Item"
        message={`Are you sure you want to permanently delete "${confirmDialog.title}"?`}
        isDestructive={true}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDialog({ isOpen: false, id: '', title: '' })}
      />

      <AdminToast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
