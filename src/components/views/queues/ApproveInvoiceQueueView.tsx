import React, { useEffect, useMemo, useState } from 'react';
import { formatDateDDMMYYYYOnly } from '@/src/lib/date';
import { fetchQueueApproveInvoice, updateQueueApproveInvoice, type ApproveInvoiceQueueRow, type QueueFilters } from '@/src/lib/queues';
import { fetchInvoicesByPrId, type InvoiceWithItems } from '@/src/lib/purchaseRequests';
import { formatPoNumber } from '@/src/lib/docNumbers';
import { formatItemInline } from '@/src/lib/itemLabel';
import { fetchSpecifications, type Specification } from '@/src/lib/masters';
import { cn } from '@/src/lib/utils';
import Pagination from '@/src/components/common/Pagination';
import { uploadFileToServer } from '@/src/lib/uploads';
import { ExportCsvButton, LoadingCard, Modal, QueueCard, QueueFiltersBar, useQueueMasters } from './shared';

export default function ApproveInvoiceQueueView({ onViewPr }: { onViewPr: (prId: string) => void }) {
  const masters = useQueueMasters({ includeSuppliers: true, includeUsers: true });
  const [specs, setSpecs] = useState<Specification[]>([]);
  const [filters, setFilters] = useState<QueueFilters>({ q: '', firmId: '', department: '', projectId: '', supplierId: '', from: '', to: '' });
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [rows, setRows] = useState<ApproveInvoiceQueueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const mastersForFilters = useMemo(
    () => ({ firms: masters.firms, departments: masters.departments, projects: masters.projects, suppliers: masters.suppliers }),
    [masters.departments, masters.firms, masters.projects, masters.suppliers]
  );

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    fetchQueueApproveInvoice(filters, ac.signal)
      .then((data) => {
        setRows(data);
        setSelectedRowId(null);
      })
      .catch((e) => {
        if (ac.signal.aborted) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => setLoading(false));
    return () => ac.abort();
  }, [filters]);

  const displayRows = useMemo(() => {
    return rows;
  }, [rows]);

  const pageSize = 25;
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [filters]);
  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(displayRows.length / pageSize));
    if (page > totalPages) setPage(totalPages);
  }, [page, displayRows.length]);
  const pagedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return displayRows.slice(start, start + pageSize);
  }, [page, displayRows]);

  const [modalOpen, setModalOpen] = useState(false);
  const [active, setActive] = useState<ApproveInvoiceQueueRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [invoiceDetail, setInvoiceDetail] = useState<InvoiceWithItems | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [approvedBy, setApprovedBy] = useState('');
  const [approveDate, setApproveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [signedBillUrl, setSignedBillUrl] = useState('');
  const [signedBillFileName, setSignedBillFileName] = useState('');
  const [uploadingSignedBill, setUploadingSignedBill] = useState(false);
  // Old POs (dated before the signed-bill rule started) don't need a signed bill.
  const signedBillRequired = active?.signedBillRequired !== false;

  const specNameById = useMemo(() => Object.fromEntries(specs.map((s) => [s.id, s.name])), [specs]);

  function closeModal() {
    setModalOpen(false);
    setActive(null);
    setSaving(false);
    setModalError(null);
    setInvoiceDetail(null);
    setDetailLoading(false);
    setApprovedBy('');
    setApproveDate(new Date().toISOString().slice(0, 10));
    setSignedBillUrl('');
    setSignedBillFileName('');
    setUploadingSignedBill(false);
  }

  useEffect(() => {
    const ac = new AbortController();
    fetchSpecifications(ac.signal).then(setSpecs).catch(() => setSpecs([]));
    return () => ac.abort();
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    if (approvedBy) return;
    if (masters.loading) return;
    if (masters.users.length) setApprovedBy(String(masters.users[0]?.id ?? ''));
  }, [approvedBy, masters.loading, masters.users, modalOpen]);

  useEffect(() => {
    if (!modalOpen || !active?.prId || !active?.invoiceId) return;
    let canceled = false;
    setDetailLoading(true);
    setInvoiceDetail(null);
    fetchInvoicesByPrId(active.prId)
      .then((all) => {
        if (canceled) return;
        const found = all.find((x) => String(x?.invoice?.id ?? '') === active.invoiceId) ?? null;
        setInvoiceDetail(found);
      })
      .catch(() => {
        if (canceled) return;
        setInvoiceDetail(null);
      })
      .finally(() => {
        if (!canceled) setDetailLoading(false);
      });
    return () => {
      canceled = true;
    };
  }, [active?.invoiceId, active?.prId, modalOpen]);

	  return (
	    <div className="space-y-6">
	      {masters.error ? <div className="bg-error-container/40 rounded-xl border border-outline-variant/5 p-4 text-sm text-on-surface">Failed to load masters: {masters.error}</div> : null}
	      <div className="hidden">
	        <div className="text-sm text-on-surface-variant">Approve Invoice</div>
	        <ExportCsvButton id="pending-export-btn" filename={`queue-approve-invoice-${new Date().toISOString().slice(0, 10)}.csv`} rows={rows} disabled={loading} />
	      </div>
	      <QueueFiltersBar filters={filters} onChange={setFilters} masters={mastersForFilters} />

	      {loading ? (
	        <LoadingCard label="Loading invoices awaiting approval..." />
	      ) : error ? (
        <div className="bg-error-container/40 rounded-xl border border-outline-variant/5 p-4 text-sm text-on-surface">Failed to load queue: {error}</div>
      ) : (
        <QueueCard title="Approve Invoice" subtitle={`${rows.length} pending`} hideHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1240px] table-fixed text-left border-collapse border border-outline-variant">
              <colgroup>
                <col className="w-[180px]" />
                <col className="w-[140px]" />
                <col className="w-[140px]" />
                <col className="w-[190px]" />
                <col className="w-[210px]" />
                <col className="w-[140px]" />
                <col className="w-[160px]" />
                <col className="w-[260px]" />
              </colgroup>
              <thead>
                <tr className="bg-surface-container-high">
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">Invoice</th>
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">Date</th>
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">PO</th>
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">Firm</th>
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">Supplier</th>
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">Amount</th>
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">Status</th>
                  <th className="px-3 py-2 text-[11px] font-bold text-on-surface-variant uppercase tracking-widest border border-outline-variant">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.length ? (
                  pagedRows.map((r) => (
                    <tr
                      key={r.invoiceId}
                      className={cn('cursor-pointer hover:bg-surface-container-low transition-colors', selectedRowId === r.invoiceId && 'bg-primary/10')}
                      onClick={() => setSelectedRowId(selectedRowId === r.invoiceId ? null : r.invoiceId)}
                    >
                      <td className="px-3 py-2 text-sm text-primary font-semibold border border-outline-variant">{r.invoiceNo ?? r.invoiceId}</td>
                      <td className="px-3 py-2 text-sm text-on-surface-variant border border-outline-variant">{r.invoiceDate ? formatDateDDMMYYYYOnly(r.invoiceDate) : '-'}</td>
	                      <td className="px-3 py-2 text-sm text-on-surface-variant border border-outline-variant">{formatPoNumber(r.poNumber ?? r.poId) || '-'}</td>
                      <td className="px-3 py-2 text-sm text-on-surface-variant border border-outline-variant">{r.firmName}</td>
                      <td className="px-3 py-2 text-sm text-on-surface-variant border border-outline-variant">{r.supplierName || '-'}</td>
                      <td className="px-3 py-2 text-sm text-on-surface-variant border border-outline-variant tabular-nums">{Number(r.invoiceAmount ?? 0).toFixed(3)}</td>
                      <td className="px-3 py-2 text-sm text-on-surface-variant border border-outline-variant">{r.status}</td>
                      <td className="px-3 py-2 border border-outline-variant">
	                        <div className="flex items-center gap-2 flex-wrap">
	                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => {
                              setActive(r);
                              setModalError(null);
                              setModalOpen(true);
                            }}
                          >
                            Approve
		                          </button>
	                        </div>
	                      </td>
	                    </tr>
	                  ))
                ) : (
                  <tr>
                    <td className="px-3 py-5 text-sm text-on-surface-variant border border-outline-variant" colSpan={8}>
                      No records.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination totalItems={displayRows.length} page={page} pageSize={pageSize} onPageChange={setPage} />
        </QueueCard>
      )}

      <Modal
        open={modalOpen}
        title={`Approve Invoice ${active?.invoiceNo ?? active?.invoiceId ?? ''}`}
        onClose={() => (saving ? null : closeModal())}
        maxWidthClass="max-w-[98vw]"
        footer={
          <>
            <button type="button" className="btn btn-sm" disabled={saving} onClick={closeModal}>
              Close
            </button>
            <button
              type="button"
              className="btn-primary btn-sm"
              disabled={saving || uploadingSignedBill || !active || !approvedBy.trim() || !approveDate || (signedBillRequired && !signedBillUrl)}
              onClick={() => {
                if (!active) return;
                setSaving(true);
                setModalError(null);
                const selectedUser = masters.users.find((u) => u.id === approvedBy);
                const approvedByName = String(selectedUser?.name ?? '').trim();
                updateQueueApproveInvoice(active.invoiceId, { approvedBy: approvedByName, approveDate, signedBillUrl })
                  .then(() => fetchQueueApproveInvoice(filters).then(setRows))
                  .then(() => closeModal())
                  .catch((e) => setModalError(e instanceof Error ? e.message : String(e)))
                  .finally(() => setSaving(false));
              }}
            >
              {uploadingSignedBill ? 'Uploading...' : saving ? 'Saving...' : 'Approve & Push'}
            </button>
          </>
        }
	      >
	        {modalError ? <div className="bg-error-container/40 rounded-xl border border-outline-variant/5 p-3 text-sm text-on-surface">{modalError}</div> : null}
	        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
	          <label className="space-y-1">
	            <div className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest">Approved By</div>
              <select
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface-variant"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
              >
                <option value="">Select user</option>
                {masters.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
	          </label>
          <label className="space-y-1">
            <div className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest">Approve Date</div>
            <input
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface-variant"
              type="date"
              value={approveDate}
              onChange={(e) => setApproveDate(e.target.value)}
            />
	          </label>
	        </div>
          <label className="space-y-1">
            <div className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest">Upload Signed Bill {signedBillRequired ? <span className="text-error">*</span> : <span className="normal-case tracking-normal font-normal">(optional — old PO)</span>}</div>
            <div className="flex items-center gap-2 min-w-0">
              <label className="btn btn-sm cursor-pointer select-none whitespace-nowrap" htmlFor="signed-bill-upload">
                {uploadingSignedBill ? 'Uploading...' : 'Choose File'}
              </label>
              <input
                id="signed-bill-upload"
                type="file"
                accept="application/pdf,image/*"
                disabled={saving || uploadingSignedBill}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setUploadingSignedBill(true);
                  setModalError(null);
                  uploadFileToServer(file)
                    .then((result) => {
                      setSignedBillUrl(result.url);
                      setSignedBillFileName(result.fileName || file.name);
                    })
                    .catch((err) => setModalError(err instanceof Error ? err.message : String(err)))
                    .finally(() => setUploadingSignedBill(false));
                }}
              />
              <div className="text-xs text-on-surface-variant truncate min-w-0">{signedBillFileName || 'No file chosen'}</div>
            </div>
            {signedBillUrl ? <div className="text-xs text-on-surface">Uploaded — ready to approve</div> : null}
          </label>
          <div className="mt-4 rounded-lg border border-outline-variant p-3 bg-surface-container-low">
            <div className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Invoice Details</div>
            {detailLoading ? (
              <div className="text-sm text-on-surface-variant">Loading details...</div>
            ) : invoiceDetail ? (
              <div className="space-y-3">
	                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
	                  <div><span className="font-semibold">Invoice No:</span> {invoiceDetail.invoice.supplierInvoiceNo || '-'}</div>
	                  <div><span className="font-semibold">Invoice Date:</span> {invoiceDetail.invoice.invoiceDate ? formatDateDDMMYYYYOnly(invoiceDetail.invoice.invoiceDate) : '-'}</div>
	                  <div><span className="font-semibold">Amount:</span> {Number(invoiceDetail.invoice.invoiceAmount ?? 0).toFixed(3)}</div>
	                  <div><span className="font-semibold">Eway Bill:</span> {invoiceDetail.invoice.ewayBillNumber || '-'}</div>
	                  <div><span className="font-semibold">CN/Courier:</span> {invoiceDetail.invoice.cnNumber || invoiceDetail.invoice.courierNumber || '-'}</div>
	                  <div>
	                    <span className="font-semibold">Invoice PDF:</span>{' '}
	                    {invoiceDetail.invoice.documentUrl ? (
	                      <a href={invoiceDetail.invoice.documentUrl} target="_blank" rel="noreferrer" className="text-primary underline">
	                        View PDF
	                      </a>
	                    ) : (
	                      '-'
	                    )}
	                  </div>
	                </div>
	                <div className="overflow-auto">
	                  <table className="w-full text-xs border border-outline-variant table-fixed">
	                    <thead>
	                      <tr className="bg-surface-container-high">
	                        <th className="px-2 py-1 border border-outline-variant text-left">Item</th>
	                        <th className="px-2 py-1 border border-outline-variant text-center w-[60px]">Unit</th>
	                        <th className="px-2 py-1 border border-outline-variant text-right w-[80px]">Qty</th>
	                        <th className="px-2 py-1 border border-outline-variant text-right w-[100px]">Rate</th>
	                        <th className="px-2 py-1 border border-outline-variant text-right w-[80px]">GST %</th>
	                      </tr>
	                    </thead>
	                    <tbody>
	                      {invoiceDetail.items.map((it) => {
	                          const raw = it as any;
	                          return (
		                          <tr
		                            key={it.id || `${it.itemId}-${it.item}`}
		                            className={cn('hover:bg-surface-container-low transition-colors')}
		                          >
			                            <td className="px-2 py-1 border border-outline-variant whitespace-normal break-words font-medium">
			                              {formatItemInline(String(it.item || it.itemId || ''), raw.specificationsJson, specNameById)}
			                            </td>
		                            <td className="px-2 py-1 border border-outline-variant text-center">{it.unit || '-'}</td>
		                            <td className="px-2 py-1 border border-outline-variant text-right tabular-nums">
		                              {Number(it.quantity ?? 0).toFixed(3)}
		                            </td>
	                            <td className="px-2 py-1 border border-outline-variant text-right tabular-nums">{Number(it.rate ?? 0).toFixed(3)}</td>
	                            <td className="px-2 py-1 border border-outline-variant text-right tabular-nums">{Number(it.taxPercent ?? 0).toFixed(3)}</td>
		                          </tr>
		                        );
	                      })}
	                    </tbody>
	                  </table>
	                </div>
	              </div>
            ) : (
              <div className="text-sm text-on-surface-variant">No invoice details found.</div>
            )}
          </div>
	      </Modal>
    </div>
  );
}
