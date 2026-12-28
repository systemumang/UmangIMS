import React, { useEffect, useMemo, useState } from 'react';
import { Check, Eye, FileText, Plus, Trash2, Upload } from 'lucide-react';
import SearchableSelect from '@/src/components/common/SearchableSelect';
import AvailableDocumentLink from '@/src/components/common/AvailableDocumentLink';
import { fetchProjects, fetchSuppliers, fetchUsers, fetchVehicles, type Project, type Supplier, type User, type Vehicle } from '@/src/lib/masters';
import { fetchOperationsPos, type OperationsPoListRow } from '@/src/lib/operations';
import { formatUploadSize, uploadFileToServer } from '@/src/lib/uploads';
import { openDocument } from '@/src/lib/utils';
import {
  addCourierUpdate,
  createCourier,
  deleteCourier,
  fetchCourierUpdates,
  fetchCouriers,
  fetchPendingReceiptCouriers,
  type CourierRow,
  type CourierStatus,
  type CourierUpdateRow,
} from '@/src/lib/couriers';

type Props = {
  mode: 'all' | 'pending';
  currentUserName?: string;
  /** Open the Add Courier form as soon as the screen opens (Dashboard quick action). */
  openAddOnMount?: boolean;
  onOpenAddHandled?: () => void;
  /** Render only the Add Courier form (e.g. as a popup on the Dashboard). */
  addOnly?: boolean;
  onAddClosed?: () => void;
};

const STATUS_OPTIONS: CourierStatus[] = ['In Progress', 'Received', 'Cancel'];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value?: string) {
  if (!value) return '-';
  const [y, m, d] = String(value).slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : value;
}

function fileHref(value?: string) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('/api/uploads/')) return raw;
  if (raw.startsWith('/uploads/')) return `/api${raw}`;
  if (raw.startsWith('uploads/')) return `/api/${raw}`;
  return raw;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between gap-3">
          <div className="font-headline text-base font-bold text-on-surface">{title}</div>
          <button type="button" className="btn btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="p-4 overflow-auto">{children}</div>
      </div>
    </div>
  );
}

export default function CourierTrackingView({ mode, currentUserName = '', openAddOnMount = false, onOpenAddHandled, addOnly = false, onAddClosed }: Props) {
  const [rows, setRows] = useState<CourierRow[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [pos, setPos] = useState<OperationsPoListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');
  const [filterCompany, setFilterCompany] = useState('');
  const [filterSupplierId, setFilterSupplierId] = useState('');
  const [filterProjectId, setFilterProjectId] = useState('');
  const [filterPoId, setFilterPoId] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const closeAdd = () => {
    setAddOpen(false);
    onAddClosed?.();
  };
  useEffect(() => {
    if (!openAddOnMount) return;
    setAddOpen(true);
    onOpenAddHandled?.();
  }, [openAddOnMount, onOpenAddHandled]);
  const [detailsFor, setDetailsFor] = useState<CourierRow | null>(null);
  const [updates, setUpdates] = useState<CourierUpdateRow[]>([]);
  const [updatesLoading, setUpdatesLoading] = useState(false);
  const [updateFor, setUpdateFor] = useState<CourierRow | null>(null);

  const [date, setDate] = useState(todayIso());
  const [courierNo, setCourierNo] = useState('');
  const [courierCompany, setCourierCompany] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [poId, setPoId] = useState('');
  const [courierCopyUrl, setCourierCopyUrl] = useState('');
  const [courierCopyName, setCourierCopyName] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [updateDate, setUpdateDate] = useState(todayIso());
  const [updatedBy, setUpdatedBy] = useState(currentUserName || '');
  const [updateStatus, setUpdateStatus] = useState<CourierStatus>('In Progress');
  const [remarks, setRemarks] = useState('');
  const [updatePhotoUrl, setUpdatePhotoUrl] = useState('');
  const [updatePhotoName, setUpdatePhotoName] = useState('');
  const [collectedBy, setCollectedBy] = useState('');
  const [receivedDate, setReceivedDate] = useState(todayIso());
  const [vehicleNo, setVehicleNo] = useState('');
  const [anyDamage, setAnyDamage] = useState<'Yes' | 'No'>('No');

  const inputClass = 'w-full h-10 rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm outline-none focus:border-primary';
  const labelClass = 'text-[10px] font-bold uppercase tracking-wider text-on-surface-variant';
  const thClass = 'px-3 py-2 border border-outline-variant bg-black text-white text-[10px] font-bold uppercase tracking-wider whitespace-normal leading-tight';
  const tdClass = 'px-3 py-2 border border-outline-variant text-sm align-top';

  const supplierOptions = useMemo(() => suppliers.map((s) => ({ value: s.id, label: s.name })), [suppliers]);
  const projectOptions = useMemo(() => projects.map((p) => ({ value: p.id, label: p.name })), [projects]);
  const poOptions = useMemo(
    () => pos.map((p) => ({ value: p.poId, label: `${p.poNumber}${p.supplierName ? ` - ${p.supplierName}` : ''}` })),
    [pos]
  );
  const userOptions = useMemo(() => users.map((u) => ({ value: u.name, label: u.name })), [users]);
  const vehicleOptions = useMemo(() => vehicles.map((v) => ({ value: v.vehicleNo, label: v.vehicleNo })), [vehicles]);
  const companyOptions = useMemo(
    () => Array.from(new Set(rows.map((row) => String(row.courierCompany ?? '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ value: name, label: name })),
    [rows]
  );
  const filteredRows = useMemo(
    () => rows.filter((row) => {
      const courierDate = String(row.date ?? '').slice(0, 10);
      return (!filterFromDate || courierDate >= filterFromDate)
        && (!filterToDate || courierDate <= filterToDate)
        && (!filterCompany || row.courierCompany === filterCompany)
        && (!filterSupplierId || row.supplierId === filterSupplierId)
        && (!filterProjectId || row.projectId === filterProjectId)
        && (!filterPoId || row.poId === filterPoId);
    }),
    [rows, filterFromDate, filterToDate, filterCompany, filterSupplierId, filterProjectId, filterPoId]
  );
  const clearFilters = () => {
    setFilterFromDate('');
    setFilterToDate('');
    setFilterCompany('');
    setFilterSupplierId('');
    setFilterProjectId('');
    setFilterPoId('');
  };

  const loadRows = () => {
    setLoading(true);
    setError(null);
    const ac = new AbortController();
    const load = mode === 'pending' ? fetchPendingReceiptCouriers : fetchCouriers;
    Promise.all([
      load(ac.signal),
      fetchSuppliers(ac.signal).catch(() => []),
      fetchProjects(ac.signal).catch(() => []),
      fetchUsers(ac.signal).catch(() => []),
      fetchVehicles(ac.signal).catch(() => []),
      fetchOperationsPos(undefined, ac.signal).catch(() => []),
    ])
      .then(([courierRows, supplierRows, projectRows, userRows, vehicleRows, poRows]) => {
        setRows(courierRows);
        setSuppliers(supplierRows);
        setProjects(projectRows);
        setUsers(userRows);
        setVehicles(vehicleRows);
        setPos(poRows);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
    return () => ac.abort();
  };

  useEffect(() => loadRows(), [mode]);

  const resetAddForm = () => {
    setDate(todayIso());
    setCourierNo('');
    setCourierCompany('');
    setSupplierId('');
    setProjectId('');
    setPoId('');
    setCourierCopyUrl('');
    setCourierCopyName('');
    setExpectedDate('');
    setFormError(null);
  };

  const openUpdate = (row: CourierRow) => {
    setUpdateFor(row);
    setUpdateDate(todayIso());
    setUpdatedBy(currentUserName || row.lastUpdateBy || '');
    setUpdateStatus(row.status || 'In Progress');
    setRemarks('');
    setUpdatePhotoUrl('');
    setUpdatePhotoName('');
    setCollectedBy('');
    setReceivedDate(todayIso());
    setVehicleNo('');
    setAnyDamage('No');
    setFormError(null);
  };

  const openDetails = (row: CourierRow) => {
    setDetailsFor(row);
    setUpdates([]);
    setUpdatesLoading(true);
    fetchCourierUpdates(row.id)
      .then(setUpdates)
      .catch((e) => setFormError(e instanceof Error ? e.message : String(e)))
      .finally(() => setUpdatesLoading(false));
  };

  const submitAdd = async () => {
    setFormError(null);
    if (!date) return setFormError('Date is required.');
    if (!courierNo.trim()) return setFormError('Courier No. is required.');
    if (!courierCompany.trim()) return setFormError('Courier Company is required.');
    if (!supplierId) return setFormError('Supplier is required.');
    if (!expectedDate) return setFormError('Expected Date is required.');
    setSaving(true);
    try {
      await createCourier({
        date,
        courierNo: courierNo.trim(),
        courierCompany: courierCompany.trim(),
        supplierId,
        projectId: projectId || undefined,
        poId: poId || undefined,
        courierCopyUrl: courierCopyUrl || undefined,
        expectedDate,
        createdBy: currentUserName || undefined,
      });
      resetAddForm();
      if (addOnly) window.alert('Courier saved.');
      else loadRows();
      closeAdd();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const submitUpdate = async () => {
    if (!updateFor) return;
    setFormError(null);
    if (!updateDate) return setFormError('Update Date is required.');
    if (!updatedBy.trim()) return setFormError('Update By is required.');
    if (updateStatus === 'In Progress' && !remarks.trim()) return setFormError('Remarks are required for In Progress status.');
    if (updateStatus === 'Received' && !collectedBy.trim()) return setFormError('Collected By is required for Received status.');
    if (updateStatus === 'Received' && !receivedDate) return setFormError('Received Date is required for Received status.');
    setSaving(true);
    try {
      await addCourierUpdate(updateFor.id, {
        updateDate,
        updatedBy: updatedBy.trim(),
        status: updateStatus,
        remarks: remarks.trim(),
        updatePhotoUrl: updatePhotoUrl || undefined,
        collectedBy: updateStatus === 'Received' ? collectedBy.trim() : undefined,
        receivedDate: updateStatus === 'Received' ? receivedDate : undefined,
        vehicleNo: updateStatus === 'Received' ? vehicleNo.trim() : undefined,
        anyDamage: updateStatus === 'Received' ? anyDamage : undefined,
      });
      setUpdateFor(null);
      loadRows();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const autoFillFromPo = (nextPoId: string) => {
    setPoId(nextPoId);
    const po = pos.find((p) => p.poId === nextPoId);
    if (!po) return;
    if (po.supplierId) setSupplierId(po.supplierId);
    if (po.projectId) setProjectId(po.projectId);
  };

  return (
    <div className="space-y-4">
      {!addOnly ? (
        <>
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
        <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="font-headline font-bold text-sm text-on-surface">{mode === 'pending' ? 'Pending Courier' : 'Couriers'}</div>
            <div className="text-xs text-on-surface-variant">Courier Tracking</div>
          </div>
          <div className="text-xs font-semibold text-on-surface-variant">{filteredRows.length} / {rows.length} rows</div>
        </div>

        {error ? <div className="m-4 text-sm text-error bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div> : null}

        {mode === 'all' ? (
          <div className="px-4 pt-4 flex items-center justify-start">
            <button type="button" className="btn-primary min-h-10 px-5 text-sm" onClick={() => { resetAddForm(); setAddOpen(true); }}>
              <Plus size={16} /> Add Courier
            </button>
          </div>
        ) : null}

        <div className="mx-4 mt-4 rounded-lg border border-outline-variant bg-surface-container-low p-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <label className="space-y-1"><div className={labelClass}>From Date</div><input className={inputClass} type="date" value={filterFromDate} onChange={(e) => setFilterFromDate(e.target.value)} /></label>
            <label className="space-y-1"><div className={labelClass}>To Date</div><input className={inputClass} type="date" value={filterToDate} onChange={(e) => setFilterToDate(e.target.value)} /></label>
            <div className="space-y-1"><div className={labelClass}>Courier Company</div><SearchableSelect value={filterCompany} options={companyOptions} onChange={setFilterCompany} placeholder="All companies" allowClear controlClassName={inputClass} /></div>
            <div className="space-y-1"><div className={labelClass}>Supplier</div><SearchableSelect value={filterSupplierId} options={supplierOptions} onChange={setFilterSupplierId} placeholder="All suppliers" allowClear controlClassName={inputClass} /></div>
            <div className="space-y-1"><div className={labelClass}>Project</div><SearchableSelect value={filterProjectId} options={projectOptions} onChange={setFilterProjectId} placeholder="All projects" allowClear controlClassName={inputClass} /></div>
            <div className="space-y-1"><div className={labelClass}>PO No.</div><SearchableSelect value={filterPoId} options={poOptions} onChange={setFilterPoId} placeholder="All POs" allowClear controlClassName={inputClass} /></div>
          </div>
          <div className="mt-3 flex justify-end"><button type="button" className="btn btn-sm" onClick={clearFilters}>Clear Filters</button></div>
        </div>

        <div className="p-4 overflow-x-auto">
          <table className="w-full min-w-[2160px] border-2 border-outline-variant border-collapse table-fixed">
            <thead>
              <tr>
                <th className={`${thClass} w-[110px]`}>Date</th>
                <th className={`${thClass} w-[120px]`}>Courier No.</th>
                <th className={`${thClass} w-[150px]`}>Courier Company</th>
                <th className={`${thClass} w-[180px]`}>Supplier</th>
                <th className={`${thClass} w-[360px]`}>Project No</th>
                <th className={`${thClass} w-[140px]`}>PO No.</th>
                <th className={`${thClass} w-[120px]`}>Courier Copy</th>
                <th className={`${thClass} w-[120px]`}>Expected Date</th>
                <th className={`${thClass} w-[120px]`}>Status</th>
                <th className={`${thClass} w-[130px]`}>Last Update Date</th>
                <th className={`${thClass} w-[130px]`}>Last Update By</th>
                <th className={`${thClass} w-[180px]`}>Last Update Remarks</th>
                <th className={`${thClass} w-[150px]`}>Collected By</th>
                <th className={`${thClass} w-[140px]`}>Vehicle No.</th>
                <th className={`${thClass} w-[120px]`}>Any Damage</th>
                <th className={`${thClass} w-[140px]`}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className={`${tdClass} text-center`} colSpan={16}>Loading...</td></tr>
              ) : filteredRows.length === 0 ? (
                <tr><td className={`${tdClass} text-center`} colSpan={16}>No courier rows found.</td></tr>
              ) : filteredRows.map((row) => (
                <tr key={row.id}>
                  <td className={tdClass}>{formatDate(row.date)}</td>
                  <td className={`${tdClass} font-semibold`}>{row.courierNo}</td>
                  <td className={tdClass}>{row.courierCompany || '-'}</td>
                  <td className={tdClass}>{row.supplierName || row.supplierId || '-'}</td>
                  <td className={`${tdClass} w-[360px] whitespace-normal break-words`}>{row.projectName || row.projectId || '-'}</td>
                  <td className={tdClass}>{row.poNumber || row.poId || '-'}</td>
                  <td className={tdClass}><AvailableDocumentLink href={fileHref(row.courierCopyUrl)} /></td>
                  <td className={tdClass}>{formatDate(row.expectedDate)}</td>
                  <td className={tdClass}>{row.status}</td>
                  <td className={tdClass}>{formatDate(row.lastUpdateDate)}</td>
                  <td className={tdClass}>{row.lastUpdateBy || '-'}</td>
                  <td className={`${tdClass} max-w-[240px] whitespace-pre-wrap`}>{row.lastUpdateRemarks || '-'}</td>
                  <td className={tdClass}>{row.collectedBy || '-'}</td>
                  <td className={tdClass}>{row.vehicleNo || '-'}</td>
                  <td className={tdClass}>{row.anyDamage || '-'}</td>
                  <td className={`${tdClass} w-[140px]`}>
                    <div className="flex min-w-[112px] items-center justify-center gap-2 whitespace-nowrap">
                      <button type="button" className="btn btn-sm !px-2 w-8 h-8" onClick={() => openDetails(row)} title="Details" aria-label="Details"><Eye size={14} /></button>
                      <button type="button" className="btn-primary btn-sm !px-2 w-8 h-8" onClick={() => openUpdate(row)} title="Mark Update" aria-label="Mark Update"><Check size={14} /></button>
                      <button type="button" className="btn btn-sm !px-2 w-8 h-8 text-error border border-red-200 bg-red-50 hover:bg-red-100" onClick={async () => {
                        if (!confirm(`Delete courier ${row.courierNo}?`)) return;
                        try {
                          await deleteCourier(row.id);
                          loadRows();
                        } catch (e) {
                          setError(e instanceof Error ? e.message : String(e));
                        }
                      }} title="Delete" aria-label="Delete"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

        </>
      ) : null}

      {addOpen ? (
        <Modal title="Add Courier" onClose={closeAdd}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1"><div className={labelClass}>Date *</div><input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label className="space-y-1"><div className={labelClass}>Courier No. *</div><input className={inputClass} value={courierNo} onChange={(e) => setCourierNo(e.target.value)} /></label>
            <label className="space-y-1"><div className={labelClass}>Courier Company *</div><input className={inputClass} value={courierCompany} onChange={(e) => setCourierCompany(e.target.value)} /></label>
            <div className="space-y-1"><div className={labelClass}>Supplier *</div><SearchableSelect value={supplierId} options={supplierOptions} onChange={setSupplierId} placeholder="Select supplier..." controlClassName={inputClass} /></div>
            <div className="space-y-1 md:col-span-2"><div className={labelClass}>PO No.</div><SearchableSelect value={poId} options={poOptions} onChange={autoFillFromPo} placeholder="Optional" allowClear controlClassName="w-full min-h-[44px] rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-left outline-none focus:border-primary whitespace-normal break-words leading-snug" /></div>
            <div className="space-y-1 md:col-span-2"><div className={labelClass}>Project No</div><SearchableSelect value={projectId} options={projectOptions} onChange={setProjectId} placeholder="Optional" allowClear controlClassName="w-full min-h-[44px] rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-left outline-none focus:border-primary whitespace-normal break-words leading-snug" /></div>
            <label className="space-y-1"><div className={labelClass}>Expected Date *</div><input className={inputClass} type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} /></label>
            <div className="space-y-1 md:col-span-3">
              <div className={labelClass}>Courier Copy</div>
              <div className="flex items-center gap-2 flex-wrap">
                <label className="btn btn-sm cursor-pointer select-none">
                  <Upload size={14} className="mr-1" /> Upload
                  <input
                    type="file"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setSaving(true);
                      setFormError(null);
                      try {
                        const result = await uploadFileToServer(file);
                        setCourierCopyUrl(result.url);
                        setCourierCopyName(`${file.name} (${formatUploadSize(result)})`);
                      } catch (err) {
                        setFormError(err instanceof Error ? err.message : String(err));
                      } finally {
                        setSaving(false);
                      }
                    }}
                  />
                </label>
                <span className="text-sm text-on-surface-variant">{courierCopyName || (courierCopyUrl ? 'Uploaded' : 'No file chosen')}</span>
                {courierCopyUrl ? <button type="button" className="btn btn-sm" onClick={() => openDocument(fileHref(courierCopyUrl))}><FileText size={14} className="mr-1" /> View</button> : null}
              </div>
            </div>
          </div>
          {formError ? <div className="mt-4 text-sm text-error bg-red-50 border border-red-200 rounded-md px-3 py-2">{formError}</div> : null}
          <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn" onClick={closeAdd}>Cancel</button><button type="button" className="btn-primary" onClick={submitAdd} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
        </Modal>
      ) : null}

      {updateFor ? (
        <Modal title={`Update Courier - ${updateFor.courierNo}`} onClose={() => setUpdateFor(null)}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1"><div className={labelClass}>Update Date *</div><input className={inputClass} type="date" value={updateDate} onChange={(e) => setUpdateDate(e.target.value)} /></label>
            <label className="space-y-1"><div className={labelClass}>Update By *</div><select className={inputClass} value={updatedBy} onChange={(e) => setUpdatedBy(e.target.value)}><option value="">Select user...</option>{userOptions.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select></label>
            <label className="space-y-1"><div className={labelClass}>Status *</div><select className={inputClass} value={updateStatus} onChange={(e) => setUpdateStatus(e.target.value as CourierStatus)}>{STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
            {updateStatus === 'Received' ? (
              <>
                <label className="space-y-1"><div className={labelClass}>Collected By *</div><select className={inputClass} value={collectedBy} onChange={(e) => setCollectedBy(e.target.value)}><option value="">Select user...</option>{userOptions.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select></label>
                <label className="space-y-1"><div className={labelClass}>Received Date *</div><input className={inputClass} type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} /></label>
                <div className="space-y-1"><div className={labelClass}>Vehicle No.</div><SearchableSelect value={vehicleNo} options={vehicleOptions} onChange={setVehicleNo} placeholder="Select vehicle..." allowClear controlClassName={inputClass} /></div>
                <label className="space-y-1"><div className={labelClass}>Any Damage</div><select className={inputClass} value={anyDamage} onChange={(e) => setAnyDamage(e.target.value as 'Yes' | 'No')}><option value="No">No</option><option value="Yes">Yes</option></select></label>
              </>
            ) : null}
            <div className="space-y-1 md:col-span-2">
              <div className={labelClass}>Update Photo</div>
              <div className="flex items-center gap-2 flex-wrap">
                <label className="btn btn-sm cursor-pointer select-none">
                  <Upload size={14} className="mr-1" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setSaving(true);
                      setFormError(null);
                      try {
                        const result = await uploadFileToServer(file);
                        setUpdatePhotoUrl(result.url);
                        setUpdatePhotoName(`${file.name} (${formatUploadSize(result)})`);
                      } catch (err) {
                        setFormError(err instanceof Error ? err.message : String(err));
                      } finally {
                        setSaving(false);
                      }
                    }}
                  />
                </label>
                <span className="text-sm text-on-surface-variant">{updatePhotoName || (updatePhotoUrl ? 'Uploaded' : 'No file chosen')}</span>
                {updatePhotoUrl ? <button type="button" className="btn btn-sm" onClick={() => openDocument(fileHref(updatePhotoUrl))}><FileText size={14} className="mr-1" /> View</button> : null}
              </div>
            </div>
            <label className="space-y-1 md:col-span-2"><div className={labelClass}>Remarks{updateStatus === 'In Progress' ? ' *' : ''}</div><textarea className="w-full min-h-[110px] rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm outline-none focus:border-primary" value={remarks} onChange={(e) => setRemarks(e.target.value)} /></label>
          </div>
          {formError ? <div className="mt-4 text-sm text-error bg-red-50 border border-red-200 rounded-md px-3 py-2">{formError}</div> : null}
          <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn" onClick={() => setUpdateFor(null)}>Cancel</button><button type="button" className="btn-primary" onClick={submitUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save Update'}</button></div>
        </Modal>
      ) : null}

      {detailsFor ? (
        <Modal title={`Courier Details - ${detailsFor.courierNo}`} onClose={() => setDetailsFor(null)}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm mb-4">
            <div><span className="font-semibold">Supplier:</span> {detailsFor.supplierName || '-'}</div>
            <div><span className="font-semibold">Courier Company:</span> {detailsFor.courierCompany || '-'}</div>
            <div><span className="font-semibold">Status:</span> {detailsFor.status}</div>
            <div><span className="font-semibold">Expected:</span> {formatDate(detailsFor.expectedDate)}</div>
          </div>
          <table className="w-full min-w-[720px] border-2 border-outline-variant border-collapse">
            <thead><tr><th className={thClass}>Update Date</th><th className={thClass}>Update By</th><th className={thClass}>Status</th><th className={thClass}>Collected By</th><th className={thClass}>Received Date</th><th className={thClass}>Vehicle No.</th><th className={thClass}>Any Damage</th><th className={thClass}>Update Photo</th><th className={thClass}>Remarks</th></tr></thead>
            <tbody>
              {updatesLoading ? <tr><td className={`${tdClass} text-center`} colSpan={9}>Loading...</td></tr> : updates.length === 0 ? <tr><td className={`${tdClass} text-center`} colSpan={9}>No updates found.</td></tr> : updates.map((u) => (
                <tr key={u.id}><td className={tdClass}>{formatDate(u.updateDate)}</td><td className={tdClass}>{u.updatedBy}</td><td className={tdClass}>{u.status}</td><td className={tdClass}>{u.collectedBy || '-'}</td><td className={tdClass}>{formatDate(u.receivedDate)}</td><td className={tdClass}>{u.vehicleNo || '-'}</td><td className={tdClass}>{u.anyDamage || '-'}</td><td className={tdClass}>{u.updatePhotoUrl ? <button type="button" className="text-primary underline" onClick={() => openDocument(fileHref(u.updatePhotoUrl))}>View</button> : '-'}</td><td className={`${tdClass} whitespace-pre-wrap`}>{u.remarks || '-'}</td></tr>
              ))}
            </tbody>
          </table>
        </Modal>
      ) : null}
    </div>
  );
}
