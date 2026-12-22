import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HeartHandshake, RefreshCw } from 'lucide-react';
import apiClient from '../../../api/client';
import { usePermissions } from '../../hooks/usePermissions';

type PartnershipRequest = {
  id: string;
  organization_name: string;
  contact_person: string;
  email: string;
  phone: string;
  partnership_type: string;
  message: string;
  status: 'new' | 'in_review' | 'accepted' | 'rejected';
  created_at: string;
};

const statusLabels = { new: 'New', in_review: 'In review', accepted: 'Accepted', rejected: 'Rejected' } as const;
const control = 'rounded-lg border border-[#3B544E] bg-[#102324] px-3 py-2 text-sm text-[#E9DDCA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8C3A5]';
function receivedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString('en-IN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  }) + ' IST';
}

export default function PartnershipRequestsPage() {
  const { user } = usePermissions();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const requests = useQuery({
    queryKey: ['admin', 'partnership-requests', user?.email],
    queryFn: async ({ signal }) => {
      const res = await apiClient.get<{ data: PartnershipRequest[] }>('/admin/partnership-requests', { signal });
      return res.data.data;
    },
    retry: false,
    refetchInterval: 30_000,
  });

  const sorted = [...(requests.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const term = search.trim().toLowerCase();
  const visible = sorted.filter(item => !term || [item.organization_name, item.contact_person, item.email, item.partnership_type]
    .some(value => value.toLowerCase().includes(term)));
  const selected = visible.find(item => item.id === selectedId);

  return (
    <section aria-labelledby="partnership-inbox-title" className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="partnership-inbox-title" className="flex items-center gap-2 text-2xl font-bold text-[#E9DDCA]">
            <HeartHandshake aria-hidden="true" className="size-6 text-[#D8C3A5]" /> Partnership Requests
          </h1>
          <p className="mt-1 text-sm text-[#A9BEB8]">Inquiries submitted through the Partner With Us form. Existing and new requests appear here.</p>
        </div>
        <button type="button" disabled={requests.isFetching} onClick={() => void requests.refetch()}
          className={control + ' inline-flex items-center gap-2 disabled:opacity-60'}>
          <RefreshCw aria-hidden="true" className={'size-4' + (requests.isFetching ? ' motion-safe:animate-spin' : '')} /> Refresh
        </button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#263D38] py-3">
        {requests.data && <span className="text-sm text-[#A9BEB8]">{sorted.length} total · {sorted.filter(item => item.status === 'new').length} new</span>}
        <input className={control + ' w-full sm:w-auto'} aria-label="Search partnership requests" placeholder="Search organization or contact" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      {requests.isPending && <p role="status">Loading partnership requests…</p>}
      {requests.isError && <p role="alert" className="rounded-lg border border-[#774843] p-4 text-[#F8C5BC]">
        Could not {requests.data ? 'refresh' : 'load'} partnership requests. Select Refresh to try again.
      </p>}
      {requests.data && visible.length === 0 && <p className="rounded-xl border border-[#263D38] bg-[#102324] p-5">
        {term ? 'No partnership requests match your search.' : 'No partnership requests yet.'}
      </p>}
      {visible.length > 0 && <ul aria-label="Partnership request list" className="min-w-0 divide-y divide-[#263D38] overflow-hidden rounded-xl border border-[#263D38] bg-[#102324]">
        {visible.map(item => <li key={item.id}>
          <button type="button" aria-expanded={selectedId === item.id} onClick={() => setSelectedId(selectedId === item.id ? null : item.id)}
            className={'flex w-full flex-wrap items-start justify-between gap-2 px-4 py-3 text-left hover:bg-[#1B3633] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#D8C3A5]' + (selectedId === item.id ? ' bg-[#1B3633]' : '')}>
            <span className="min-w-0 flex-1 break-words">
              <span className="block font-semibold text-[#E9DDCA]">{item.organization_name}</span>
              <span className="block text-sm text-[#A9BEB8]">{item.partnership_type} · {item.contact_person}</span>
              <span className="block text-xs text-[#A9BEB8]">{receivedAt(item.created_at)}</span>
            </span>
            <span className="rounded-full bg-[#D8C3A5]/18 px-2 py-1 text-xs font-semibold text-[#F2D5AB]">{statusLabels[item.status] ?? item.status}</span>
          </button>
          {selected?.id === item.id && <div className="space-y-4 border-t border-[#263D38] px-4 py-4 sm:px-5">
            <dl className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 text-sm break-words">
              <div><dt className="text-[#A9BEB8]">Contact person</dt><dd>{selected.contact_person}</dd></div>
              <div><dt className="text-[#A9BEB8]">Email</dt><dd className="break-all">{selected.email}</dd></div>
              <div><dt className="text-[#A9BEB8]">Phone</dt><dd>{selected.phone}</dd></div>
              <div><dt className="text-[#A9BEB8]">Reference ID</dt><dd className="break-all text-xs">{selected.id}</dd></div>
            </dl>
            <div><h2 className="mb-1 text-sm font-semibold text-[#E9DDCA]">Message</h2>
              <p className="whitespace-pre-wrap break-words rounded-lg bg-[#0D2021] p-3 text-sm leading-relaxed">{selected.message}</p>
            </div>
          </div>}
        </li>)}
      </ul>}
    </section>
  );
}
