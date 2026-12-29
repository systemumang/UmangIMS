import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FilePlus2,
  FileText,
  Link2,
  PackagePlus,
  Receipt,
  SearchCheck,
  Send,
  Truck,
  Boxes,
  Package,
  ArrowUpRight,
  ArrowDownLeft,
  AlertTriangle,
  Repeat2,
  Plus,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { type PendingQueueKey, pendingQueueItems } from '../Sidebar';
	import {
	  fetchQueueApprovePr,
	  fetchQueueCheckPo,
	  fetchQueueCreateGrn,
	  fetchQueueCreatePo,
	  fetchQueueEnterInvoice,
	  fetchQueueEnterCreditVoucher,
	  fetchQueueApproveInvoice,
	  fetchQueueApproveCreditVoucher,
	  fetchQueueLinkInvoiceGrn,
	  fetchQueuePayment,
	  fetchQueueCreditVoucherPayment,
	  fetchQueueTallyEntry,
	  fetchQueueQc,
		fetchQueueSendPo,
		} from '@/src/lib/queues';

type DailySectionCard = {
  key: string;
  label: string;
  color: string;
};

const dailyMasterCards: DailySectionCard[] = [
  { key: 'firms', label: 'Firms', color: 'bg-slate-700' },
  { key: 'stores', label: 'Stores', color: 'bg-blue-600' },
  { key: 'departments', label: 'Departments', color: 'bg-cyan-600' },
  { key: 'users', label: 'Users', color: 'bg-indigo-600' },
  { key: 'suppliers', label: 'Suppliers', color: 'bg-emerald-600' },
  { key: 'customers', label: 'Customers', color: 'bg-lime-600' },
  { key: 'transporters', label: 'Transporters', color: 'bg-teal-600' },
  { key: 'projects', label: 'Projects', color: 'bg-fuchsia-600' },
  { key: 'units', label: 'Units', color: 'bg-amber-500' },
  { key: 'itemCategories', label: 'Item Categories', color: 'bg-orange-500' },
  { key: 'itemNames', label: 'Item Names', color: 'bg-violet-600' },
  { key: 'specifications', label: 'Specifications', color: 'bg-rose-600' },
  { key: 'specificationValues', label: 'Specification Values', color: 'bg-purple-700' },
  { key: 'items', label: 'Stock Items', color: 'bg-sky-600' },
  { key: 'masters', label: 'Masters Total', color: 'bg-slate-800' },
];

const dailyOperationsCards: DailySectionCard[] = [
  { key: 'prs', label: 'Requisitions', color: 'bg-blue-600' },
  { key: 'pos', label: 'Purchase Orders', color: 'bg-emerald-600' },
  { key: 'grns', label: 'GRN', color: 'bg-amber-500' },
  { key: 'invoices', label: 'Invoices', color: 'bg-fuchsia-600' },
  { key: 'payments', label: 'Payments', color: 'bg-teal-600' },
  { key: 'issues', label: 'Issues', color: 'bg-sky-600' },
  { key: 'returns', label: 'Returns', color: 'bg-cyan-700' },
  { key: 'damages', label: 'Damages', color: 'bg-rose-600' },
  { key: 'transfers', label: 'Transfers', color: 'bg-indigo-700' },
  { key: 'operations', label: 'Operations Total', color: 'bg-slate-800' },
  { key: 'total', label: 'Grand Total', color: 'bg-black' },
];

function formatDDMMYYYY(d: Date) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

function isoDate(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function PowerBIDashboardView({
  onNavigatePendingQueue,
  onNewPurchaseRequest,
  onDirectPo,
  onAddCourier,
  onNavigateStock,
}: {
  onNavigatePendingQueue: (key: PendingQueueKey) => void;
  onNewPurchaseRequest: () => void;
  onDirectPo: () => void;
  onAddCourier?: () => void;
  onNavigateStock: (view: 'inventory' | 'issueMaster' | 'returnMaster' | 'damageMaster' | 'transferMaster' | 'physicalStock' | 'physicalStockMaster') => void;
}) {
  const [pendingCounts, setPendingCounts] = useState<Record<PendingQueueKey, number>>(() => ({} as any));
  const [pendingLoading, setPendingLoading] = useState(true);
  const [pendingError, setPendingError] = useState<string | null>(null);

  const dayTabs = useMemo(() => {
    const list: Array<{ iso: string; label: string }> = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      list.push({ iso: isoDate(d), label: formatDDMMYYYY(d) });
    }
    return list;
  }, []);
  const [activeDayIso, setActiveDayIso] = useState(dayTabs[0]?.iso ?? isoDate(new Date()));
  const [dailyLoading, setDailyLoading] = useState(true);
  const [dailyError, setDailyError] = useState<string | null>(null);
  const [dailyCounts, setDailyCounts] = useState<Record<string, number>>({});
  const [dailyMastersBreakdown, setDailyMastersBreakdown] = useState<Record<string, number>>({});
  const [dailyOperationsBreakdown, setDailyOperationsBreakdown] = useState<Record<string, number>>({});
  const [catalogueUrl, setCatalogueUrl] = useState<string>('');

  useEffect(() => {
    const ac = new AbortController();
    setDailyLoading(true);
    setDailyError(null);
    fetch(`/api/dashboard/activity?date=${encodeURIComponent(activeDayIso)}`, { signal: ac.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error((data as any)?.error ? String((data as any).error) : `Failed to load daily activity (${res.status})`);
        const counts = (data as any)?.counts;
        setDailyCounts(counts && typeof counts === 'object' ? counts : {});
        setDailyMastersBreakdown(counts?.mastersBreakdown && typeof counts.mastersBreakdown === 'object' ? counts.mastersBreakdown : {});
        setDailyOperationsBreakdown(counts?.operationsBreakdown && typeof counts.operationsBreakdown === 'object' ? counts.operationsBreakdown : {});
      })
      .catch((e) => {
        if (ac.signal.aborted) return;
        setDailyError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => setDailyLoading(false));
    return () => ac.abort();
  }, [activeDayIso]);

  useEffect(() => {
    const ac = new AbortController();
    setPendingLoading(true);
    setPendingError(null);

    const loadIndividually = () => Promise.all([
      fetchQueueApprovePr(undefined, ac.signal).then((rows) => ['queueApprovePr', rows.length] as const),
      fetchQueueCreatePo(undefined, ac.signal).then((rows) => ['queueCreatePo', rows.length] as const),
      fetchQueueCheckPo(undefined, ac.signal).then((rows) => ['queueCheckPo', rows.length] as const),
      fetchQueueSendPo(undefined, ac.signal).then((rows) => ['queueSendPo', rows.length] as const),
      fetchQueueCreateGrn(undefined, ac.signal).then((rows) => ['queueCreateGrn', rows.length] as const),
      fetchQueueQc(undefined, ac.signal).then((rows) => ['queueCheckQuality', rows.length] as const),
      fetchQueueEnterInvoice(undefined, ac.signal).then((rows) => ['queueEnterInvoice', rows.length] as const),
      fetchQueueEnterCreditVoucher(undefined, ac.signal).then((rows) => ['queueEnterCreditVoucher', rows.length] as const),
      fetchQueueApproveInvoice(undefined, ac.signal).then((rows) => ['queueApproveInvoice', rows.length] as const),
      fetchQueueApproveCreditVoucher(undefined, ac.signal).then((rows) => ['queueApproveCreditVoucher', rows.length] as const),
      fetchQueueTallyEntry(undefined, ac.signal).then((rows) => ['queueTallyEntry', rows.length] as const),
      fetchQueueLinkInvoiceGrn(undefined, ac.signal).then((rows) => ['queueLinkInvoiceGrn', rows.length] as const),
      fetchQueuePayment(undefined, ac.signal).then((rows) => ['queuePayment', rows.length] as const),
      fetchQueueCreditVoucherPayment(undefined, ac.signal).then((rows) => ['queueCreditVoucherPayment', rows.length] as const),
    ]).then((pairs) => {
      const next = {} as Record<PendingQueueKey, number>;
      for (const [key, count] of pairs) next[key] = count;
      return next;
    });

    // Same cached endpoint as the sidebar (one request instead of 14).
    fetch('/api/sidebar-counts', { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`sidebar-counts ${res.status}`);
        const data = await res.json();
        if (!data?.queue || typeof data.queue !== 'object') throw new Error('sidebar-counts: no queue data');
        return data.queue as Record<PendingQueueKey, number>;
      })
      .catch((e) => {
        if (ac.signal.aborted) throw e;
        return loadIndividually();
      })
      .then((next) => {
        if (ac.signal.aborted) return;
        setPendingCounts(next);
      })
      .catch((e) => {
        if (ac.signal.aborted) return;
        setPendingError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!ac.signal.aborted) setPendingLoading(false);
      });

    return () => ac.abort();
  }, []);

	  useEffect(() => {
	    // Fast path: show button even if API call is slow/blocked.
	    try {
	      const raw = localStorage.getItem('ims.settings.catalogueLink') ?? localStorage.getItem('ims.settings.catelougeLink');
	      const v = String(raw ?? '').trim();
	      if (v) setCatalogueUrl(v);
	    } catch {}

    const ac = new AbortController();
    fetch('/api/settings/links', { signal: ac.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) return;
        const rows = Array.isArray((data as any)?.links) ? ((data as any).links as any[]) : [];
	        const found = rows.find((r) => String((r as any)?.name ?? '').trim().toLowerCase() === 'catalogue');
	        const url = String(found?.link ?? '').trim();
	        setCatalogueUrl(url);
	        try {
	          if (url) {
	            localStorage.setItem('ims.settings.catalogueLink', url);
	            localStorage.setItem('ims.settings.catelougeLink', url);
	          }
	        } catch {}
      })
      .catch(() => {});
    return () => ac.abort();
  }, []);

  const pendingTotal = useMemo(() => pendingQueueItems.reduce((sum, it) => sum + (pendingCounts[it.key] ?? 0), 0), [pendingCounts]);

  const pendingIconByKey: Record<PendingQueueKey, React.ComponentType<{ size?: number; className?: string }>> = useMemo(
    () => ({
      queueApprovePr: ClipboardCheck,
      queueCreatePo: FilePlus2,
      queueCheckPo: SearchCheck,
      queueSendPo: Send,
      queueCreateGrn: PackagePlus,
	      queueCheckQuality: BadgeCheck,
	      queueEnterInvoice: Receipt,
	      queueEnterCreditVoucher: Receipt,
	      queueApproveInvoice: BadgeCheck,
	      queueApproveCreditVoucher: Repeat2,
	      queueTallyEntry: Receipt,
	      queueLinkInvoiceGrn: Link2,
	      queuePayment: CreditCard,
	      queueExcessPaidInvoices: CreditCard,
	      queueCreditVoucherPayment: CreditCard,
	    }),
	    []
	  );

  const pendingRowBg = (idx: number) =>
    idx % 6 === 0
      ? 'bg-blue-50'
      : idx % 6 === 1
        ? 'bg-emerald-50'
        : idx % 6 === 2
          ? 'bg-amber-50'
          : idx % 6 === 3
            ? 'bg-fuchsia-50'
            : idx % 6 === 4
              ? 'bg-teal-50'
              : 'bg-indigo-50';

  const renderDailyCards = (cards: DailySectionCard[], source: Record<string, number>) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-1.5">
      {cards.every((card) => !Number((card.key in source ? source[card.key] : dailyCounts[card.key]) ?? 0)) ? (
        <div className="col-span-full text-[11px] text-on-surface-variant">No activity on this date.</div>
      ) : null}
      {cards.map((card) => {
        const value = Number((card.key in source ? source[card.key] : dailyCounts[card.key]) ?? 0);
        if (!value) return null;
        return (
          <div
            key={card.key}
            className="flex items-stretch rounded border border-[#111827]/60 overflow-hidden bg-white min-w-0"
            title={card.label}
          >
            <div className={cn('w-1.5 shrink-0', card.color)} />
            <div className="flex flex-1 items-center justify-between gap-2 px-2 py-1 min-w-0">
              <span className="text-[11px] font-semibold text-on-surface-variant truncate">{card.label}</span>
              {value ? <span className="text-sm font-extrabold tabular-nums text-on-surface">{value}</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
	    <div className="space-y-3">
	      <div className="flex items-start justify-between gap-4 -mt-1">
	        <div>
	          <div />
	        </div>
	        <div className="text-xs font-semibold text-on-surface-variant">{formatDDMMYYYY(new Date())}</div>
	      </div>

			        <div className="bg-surface-container-lowest rounded-md border-2 border-[#374151] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.15)]">
	              <div className="flex items-center justify-between gap-3 mb-2 pb-1.5 border-b-2 border-[#374151]">
	                <div className="font-headline font-bold text-sm text-on-surface">Quick Actions</div>
                    <button
                      type="button"
                      className="btn btn-sm whitespace-nowrap !bg-sky-400 hover:!bg-sky-500 text-white border-2 border-[#111827] hover:border-[#0f172a]"
                      onClick={async () => {
                        const cached = String(catalogueUrl ?? '').trim();
                        if (cached) {
                          window.open(cached, '_blank', 'noopener,noreferrer');
                          return;
                        }
                        try {
                          const res = await fetch('/api/settings/links');
                          const data = await res.json().catch(() => null);
                          if (!res.ok) throw new Error((data as any)?.error ? String((data as any).error) : 'Failed to load catalogue link');
                          const rows = Array.isArray((data as any)?.links) ? ((data as any).links as any[]) : [];
	                          const found = rows.find((r) => String((r as any)?.name ?? '').trim().toLowerCase() === 'catalogue');
	                          const url = String(found?.link ?? '').trim();
                          if (!url) {
                            window.alert('Catalogue link not set. Go to Settings → Links and add/update the Catalogue link.');
                            return;
                          }
	                          setCatalogueUrl(url);
	                          try {
	                            localStorage.setItem('ims.settings.catalogueLink', url);
	                            localStorage.setItem('ims.settings.catelougeLink', url);
	                          } catch {}
                          window.open(url, '_blank', 'noopener,noreferrer');
                        } catch (e) {
                          window.alert(e instanceof Error ? e.message : String(e));
                        }
                      }}
                      title="Open Catalogue"
                    >
                      Catalogue
                    </button>
	              </div>
			          <div className="flex items-center gap-2 overflow-x-auto">
			            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={onNewPurchaseRequest}>
		              <Plus size={14} />
	              Purchase Request
	            </button>
	            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={onDirectPo}>
              <Plus size={14} />
              Direct PO
            </button>
	            {onAddCourier ? (
	              <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={onAddCourier}>
	                <Truck size={14} />
	                Add Courier
	              </button>
	            ) : null}
	            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={() => onNavigateStock('inventory')}>
              <Package size={14} />
              Inventory
            </button>
	            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={() => onNavigateStock('issueMaster')}>
              <ArrowUpRight size={14} />
              Issue
            </button>
		            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={() => onNavigateStock('returnMaster')}>
	              <ArrowDownLeft size={14} />
	              Return
	            </button>
		            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={() => onNavigateStock('damageMaster')}>
	              <AlertTriangle size={14} />
	              Damage
	            </button>
				            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={() => onNavigateStock('transferMaster')}>
				              <Boxes size={14} />
				              Transfer
				            </button>
				            <button type="button" className="btn btn-sm whitespace-nowrap border-2 border-[#111827] hover:border-[#0f172a]" onClick={() => onNavigateStock('physicalStock')}>
				              <ClipboardCheck size={14} />
				              Physical Stock
				            </button>
		          </div>
		        </div>

	        <div className="bg-surface-container-lowest rounded-md border-2 border-[#374151] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.15)]">
	          <div className="flex items-center justify-between gap-2 mb-2">
	            <div className="font-headline font-bold text-sm text-on-surface">Daily Activity</div>
	            {dailyLoading ? <div className="text-xs text-on-surface-variant">Loading...</div> : null}
	          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto mb-2">
	            {dayTabs.map((t) => (
	              <button
	                key={t.iso}
	                type="button"
	                className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap border transition-colors',
                    activeDayIso === t.iso
                      ? 'bg-primary text-on-primary border-[#111827]'
                      : 'bg-surface-container-lowest text-on-surface-variant border-[#111827] hover:bg-surface-container-high'
                  )}
	                onClick={() => setActiveDayIso(t.iso)}
	              >
	                {t.label}
	              </button>
	            ))}
          </div>
          {dailyError ? <div className="text-xs text-error">{dailyError}</div> : null}
          {!dailyError ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-on-surface">Masters</div>
                  </div>
                  <div className="text-xs font-semibold text-on-surface-variant">
                    Total: <span className="text-on-surface">{Number(dailyCounts.masters ?? 0)}</span>
                  </div>
                </div>
                {renderDailyCards(dailyMasterCards, { ...dailyMastersBreakdown, masters: Number(dailyCounts.masters ?? 0) })}
              </div>

              <div className="space-y-1.5 border-t xl:border-t-0 xl:border-l border-[#111827]/20 pt-2 xl:pt-0 xl:pl-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="text-xs font-bold uppercase tracking-wide text-on-surface">Operations</div>
                    {onAddCourier ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-white hover:opacity-90"
                        onClick={onAddCourier}
                      >
                        <Truck size={12} />
                        Add Courier
                      </button>
                    ) : null}
                  </div>
                  <div className="text-xs font-semibold text-on-surface-variant">
                    Total: <span className="text-on-surface">{Number(dailyCounts.operations ?? 0)}</span>
                  </div>
                </div>
                {renderDailyCards(dailyOperationsCards, {
                  ...dailyOperationsBreakdown,
                  operations: Number(dailyCounts.operations ?? 0),
                  total: Number(dailyCounts.total ?? 0),
                })}
              </div>
            </div>
          ) : null}
        </div>

		      <div className="bg-surface-container-lowest rounded-md border-2 border-[#374151] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.15)]">
		        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="font-headline font-bold text-sm text-on-surface">
            Pending Tasks <span className="ml-1 text-xs font-semibold text-on-surface-variant">Total: <span className="font-bold text-on-surface tabular-nums">{pendingTotal}</span></span>
          </div>
            {pendingLoading ? <div className="text-xs text-on-surface-variant">Loading...</div> : null}
          </div>
          {pendingError ? <div className="text-xs text-error">Failed to load: {pendingError}</div> : null}
          {!pendingError ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-1.5">
              {!pendingLoading && pendingTotal === 0 ? (
                <div className="col-span-full text-[11px] text-on-surface-variant">No pending tasks.</div>
              ) : null}
              {pendingQueueItems.map((item) => {
                const Icon = pendingIconByKey[item.key] ?? ClipboardList;
                const count = pendingCounts[item.key] ?? 0;
                if (!count) return null;
                return (
                  <button
                    key={item.key}
                    type="button"
                    title={`Open ${item.label}`}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded border px-2 py-1.5 text-left transition-colors min-w-0',
                      count ? 'border-[#111827]/60 bg-white hover:bg-blue-50' : 'border-[#111827]/20 bg-surface-container-lowest hover:bg-surface-container-high'
                    )}
                    onClick={() => onNavigatePendingQueue(item.key)}
                  >
                    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-semibold truncate', count ? 'text-on-surface' : 'text-on-surface-variant')}>
                      <Icon size={13} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count ? (
                      <span className="shrink-0 min-w-[1.75rem] rounded px-1.5 text-center text-xs font-bold tabular-nums bg-red-50 text-red-700 border border-red-300">
                        {count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
	      </div>
    </div>
  );
}
