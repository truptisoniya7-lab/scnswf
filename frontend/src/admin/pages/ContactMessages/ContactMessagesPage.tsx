import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox, RefreshCw } from 'lucide-react';
import apiClient from '../../../api/client';
import { usePermissions } from '../../hooks/usePermissions';

type MessageStatus = 'new' | 'read' | 'responded';
type ContactMessage = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: MessageStatus;
  created_at: string;
};

const statusLabels = { new: 'New', read: 'Read', responded: 'Responded' } as const;
const statusStyles = {
  new: 'bg-[#D8C3A5]/18 text-[#F2D5AB]',
  read: 'bg-[#263D38] text-[#CBDFD6]',
  responded: 'bg-[#214639] text-[#BFEBD6]',
};
const control = 'rounded-lg border border-[#3B544E] bg-[#102324] px-3 py-2 text-sm text-[#E9DDCA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8C3A5]';
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});
function receivedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : dateFormat.format(date) + ' IST';
}

export default function ContactMessagesPage() {
  const { user } = usePermissions();
  const queryClient = useQueryClient();
  const queryKey = ['admin', 'contact-messages', user?.email] as const;
  const [filter, setFilter] = useState<'all' | MessageStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const messages = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<{ data: ContactMessage[] }>('/admin/contact/', { signal });
      return response.data.data;
    },
    refetchInterval: 30_000,
    retry: false,
  });

  const changeStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: MessageStatus }) => {
      await apiClient.patch('/admin/contact/' + encodeURIComponent(id) + '/status', { status });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  const sorted = [...(messages.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const visible = filter === 'all' ? sorted : sorted.filter((item) => item.status === filter);
  const selected = visible.find((item) => item.id === selectedId);
  const newCount = sorted.filter((item) => item.status === 'new').length;

  return (
    <section aria-labelledby="contact-inbox-title" className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="contact-inbox-title" className="flex items-center gap-2 text-2xl font-bold text-[#E9DDCA]">
            <Inbox aria-hidden="true" className="size-6 text-[#D8C3A5]" /> Contact Messages
          </h1>
          <p className="mt-1 text-sm text-[#A9BEB8]">Inquiries submitted through the website contact form.</p>
        </div>
        <button type="button" onClick={() => void messages.refetch()} disabled={messages.isFetching}
          className={control + ' inline-flex items-center gap-2 disabled:opacity-60'}>
          <RefreshCw aria-hidden="true" className={'size-4' + (messages.isFetching ? ' motion-safe:animate-spin' : '')} />
          Refresh
        </button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#263D38] py-3">
        {messages.data && <span className="text-sm text-[#A9BEB8]">{sorted.length} total · {newCount} new</span>}
        <label className="flex items-center gap-2 text-sm">
          Filter by status
          <select value={filter} className={control} onChange={(event) => {
            setFilter(event.target.value as typeof filter);
            setSelectedId(null);
            changeStatus.reset();
          }}>
            <option value="all">All messages</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {messages.isPending && <p role="status">Loading contact messages…</p>}
      {messages.isError && <p role="alert" className="rounded-lg border border-[#774843] p-4 text-[#F8C5BC]">
        Could not {messages.data ? 'refresh' : 'load'} contact messages. Select Refresh to try again.
      </p>}
      {messages.data && visible.length === 0 && <p className="rounded-xl border border-[#263D38] bg-[#102324] p-5">
        {filter === 'all' ? 'No contact messages yet.' : 'No messages match this status.'}
      </p>}
      {visible.length > 0 && <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ul aria-label="Contact message list" className="min-w-0 divide-y divide-[#263D38] overflow-hidden rounded-xl border border-[#263D38] bg-[#102324]">
          {visible.map((item) => <li key={item.id}>
            <button type="button" aria-pressed={selectedId === item.id} onClick={() => {
              setSelectedId(item.id);
              changeStatus.reset();
            }} className={'flex w-full flex-wrap items-start justify-between gap-2 px-4 py-3 text-left hover:bg-[#1B3633] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#D8C3A5]' + (selectedId === item.id ? ' bg-[#1B3633]' : '')}>
              <span className="min-w-0 flex-1 break-words">
                <span className="block font-semibold text-[#E9DDCA]">{item.subject}</span>
                <span className="block text-sm text-[#A9BEB8]">{item.first_name} {item.last_name}</span>
                <span className="block text-xs text-[#A9BEB8]">{receivedAt(item.created_at)}</span>
              </span>
              <span className={'rounded-full px-2 py-1 text-xs font-semibold ' + statusStyles[item.status]}>{statusLabels[item.status]}</span>
            </button>
            {selected?.id === item.id && <div className="border-t border-[#263D38] xl:hidden">
              <MessageDetails item={selected} saving={changeStatus.isPending} failed={changeStatus.isError}
                onChange={(status) => changeStatus.mutate({ id: selected.id, status })} />
            </div>}
          </li>)}
        </ul>
        <div className="hidden min-w-0 rounded-xl border border-[#263D38] bg-[#102324] xl:block">
          {selected ? <MessageDetails item={selected} saving={changeStatus.isPending} failed={changeStatus.isError}
            onChange={(status) => changeStatus.mutate({ id: selected.id, status })} />
            : <p className="p-5 text-sm text-[#A9BEB8]">Select a message to read it.</p>}
        </div>
      </div>}
    </section>
  );
}

function MessageDetails({ item, saving, failed, onChange }: {
  item: ContactMessage;
  saving: boolean;
  failed: boolean;
  onChange: (status: MessageStatus) => void;
}) {
  return (
    <article className="space-y-4 break-words p-4 sm:p-5">
      <h2 className="text-lg font-bold text-[#E9DDCA]">{item.subject}</h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-[#A9BEB8]">From</dt><dd>{item.first_name} {item.last_name}</dd></div>
        <div><dt className="text-[#A9BEB8]">Received</dt><dd>{receivedAt(item.created_at)}</dd></div>
        <div className="min-w-0"><dt className="text-[#A9BEB8]">Email</dt><dd>{item.email}</dd></div>
        <div><dt className="text-[#A9BEB8]">Phone</dt><dd>{item.phone}</dd></div>
        <div className="min-w-0 sm:col-span-2"><dt className="text-[#A9BEB8]">Reference ID</dt><dd>{item.id}</dd></div>
      </dl>
      <p className="whitespace-pre-wrap rounded-lg border border-[#263D38] bg-[#0A191A] p-4 text-sm leading-relaxed text-[#E9DDCA]">{item.message}</p>
      <label className="flex flex-wrap items-center gap-2 text-sm">
        Message status
        <select className={control} disabled={saving} value={item.status}
          onChange={(event) => onChange(event.target.value as MessageStatus)}>
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <p className="text-xs text-[#A9BEB8]">Changing the status does not send an email.</p>
      {saving && <p role="status" className="text-sm">Saving status…</p>}
      {failed && <p role="alert" className="text-sm text-[#F8C5BC]">Could not update the status. Please try again.</p>}
    </article>
  );
}
