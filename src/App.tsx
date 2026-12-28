import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutDashboard } from 'lucide-react';
import Sidebar, { purchaseMastersMenuItems, type NavView, type PendingQueueKey, type PurchaseMastersTab, type StockCountKey, type StockMasterTab } from './components/Sidebar';
import TopBar from './components/TopBar';
const PowerBIDashboardView = lazy(() => import('./components/views/PowerBIDashboardView'));
const InventoryView = lazy(() => import('./components/views/InventoryView'));
const PurchasingView = lazy(() => import('./components/views/PurchasingView'));
const OperationsView = lazy(() => import('./components/views/OperationsView'));
const SupplierAdvancesView = lazy(() => import('./components/views/SupplierAdvancesView'));
const NewPurchaseRequestView = lazy(() => import('./components/views/NewPurchaseRequestView'));
import type { PurchaseRequestPrefill } from './components/views/NewPurchaseRequestView';
const PurchaseRequestDetailView = lazy(() => import('./components/views/PurchaseRequestDetailView'));
const MastersView = lazy(() => import('./components/views/MastersView'));
const VehicleMasterView = lazy(() => import('./components/views/VehicleMasterView'));
const ApprovePrQueueView = lazy(() => import('./components/views/queues/ApprovePrQueueView'));
const CreatePoQueueView = lazy(() => import('./components/views/queues/CreatePoQueueView'));
const CheckPoQueueView = lazy(() => import('./components/views/queues/CheckPoQueueView'));
const SendPoQueueView = lazy(() => import('./components/views/queues/SendPoQueueView'));
const CreateGrnQueueView = lazy(() => import('./components/views/queues/CreateGrnQueueView'));
const QcQueueView = lazy(() => import('./components/views/queues/QcQueueView'));
const EnterInvoiceQueueView = lazy(() => import('./components/views/queues/EnterInvoiceQueueView'));
const EnterCreditVoucherQueueView = lazy(() => import('./components/views/queues/EnterCreditVoucherQueueView'));
const ApproveInvoiceQueueView = lazy(() => import('./components/views/queues/ApproveInvoiceQueueView'));
const ApproveCreditVoucherQueueView = lazy(() => import('./components/views/queues/ApproveCreditVoucherQueueView'));
const LinkInvoiceGrnQueueView = lazy(() => import('./components/views/queues/LinkInvoiceGrnQueueView'));
const PaymentQueueView = lazy(() => import('./components/views/queues/PaymentQueueView'));
const ExcessPaidInvoicesView = lazy(() => import('./components/views/queues/ExcessPaidInvoicesView'));
const CreditVoucherPaymentQueueView = lazy(() => import('./components/views/queues/CreditVoucherPaymentQueueView'));
import Spinner from './components/common/Spinner';
const ItemIssueView = lazy(() => import('./components/views/ItemIssueView'));
const ReturnView = lazy(() => import('./components/views/ReturnView'));
const DamageView = lazy(() => import('./components/views/DamageView'));
const StockTransferView = lazy(() => import('./components/views/StockTransferView'));
const IssueMasterView = lazy(() => import('./components/views/IssueMasterView'));
const ReturnMasterView = lazy(() => import('./components/views/ReturnMasterView'));
const DamageMasterView = lazy(() => import('./components/views/DamageMasterView'));
const TransferMasterView = lazy(() => import('./components/views/TransferMasterView'));
const PhysicalStockView = lazy(() => import('./components/views/PhysicalStockView'));
const PhysicalStockMasterView = lazy(() => import('./components/views/PhysicalStockMasterView'));
const ProjectwiseUtilizationView = lazy(() => import('./components/views/ProjectwiseUtilizationView'));
const StockSummaryView = lazy(() => import('./components/views/StockSummaryView'));
const DirectPoView = lazy(() => import('./components/views/DirectPoView'));
import { MASTERS_TABS, type MastersTab } from '@/src/lib/mastersTabs';
import { cn } from '@/src/lib/utils';
import { loginWithLoginId, type AuthUser } from '@/src/lib/auth';
import { listDamages, listIssues, listReturns, listTransfers } from '@/src/lib/stockMaster';
	import {
	  fetchCustomers,
	  fetchDepartments,
	  fetchFirms,
	  fetchCities,
	  fetchStates,
	  fetchItemCategories,
	  fetchItemNames,
	  fetchItems,
	  fetchPriorities,
	  fetchProjects,
  fetchSpecificationValues,
  fetchSpecifications,
  fetchStores,
  fetchSuppliers,
  fetchTransporters,
  fetchVehicles,
  fetchUnits,
  fetchUsers,
} from '@/src/lib/masters';
import {
	  fetchOperationsAdvances,
  fetchOperationsCreditVouchers,
	  fetchOperationsGrns,
  fetchOperationsInvoices,
  fetchOperationsPayments,
  fetchOperationsPos,
  fetchOperationsPrs,
} from '@/src/lib/operations';
import { fetchPendingSupplierAdvances, type SupplierAdvanceRow } from '@/src/lib/supplierAdvances';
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
		fetchQueueExcessPaidInvoices,
	  fetchQueueTallyEntry,
	  fetchQueueQc,
	  fetchQueueSendPo,
	} from '@/src/lib/queues';

const RequestMaterialView = lazy(() => import('./components/views/RequestMaterialView'));
const PendingIssueView = lazy(() => import('./components/views/PendingIssueView'));
const SettingsCatalogueView = lazy(() => import('./components/views/SettingsCatalogueView'));
const GstView = lazy(() => import('./components/views/GstView'));
const DocSequencesSettingsView = lazy(() => import('./components/views/DocSequencesSettingsView'));
const PendingSupplierRateView = lazy(() => import('./components/views/PendingSupplierRateView'));
const QuotationMasterView = lazy(() => import('./components/views/QuotationMasterView'));
const ExpensesReportView = lazy(() => import('./components/views/ExpensesReportView'));
const PendingOrderReportView = lazy(() => import('./components/views/PendingOrderReportView'));
const FastMovingItemsReportView = lazy(() => import('./components/views/FastMovingItemsReportView'));
const SlowMovingItemsReportView = lazy(() => import('./components/views/SlowMovingItemsReportView'));
const CourierTrackingView = lazy(() => import('./components/views/CourierTrackingView'));
const LearnView = lazy(() => import('./components/views/LearnView'));

function isStaleChunkError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(message);
}

class ChunkErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(error: unknown) {
    return { failed: isStaleChunkError(error) };
  }

  componentDidCatch(error: unknown) {
    if (!isStaleChunkError(error)) return;
    const key = 'ims.chunkReloaded';
    if (sessionStorage.getItem(key) === '1') return;
    sessionStorage.setItem(key, '1');
    window.location.reload();
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="min-h-[220px] flex items-center justify-center">
          <Spinner className="h-10 w-10 border-[3px]" />
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
		  type PendingQueueView = PendingQueueKey;
		  type View =
		    | NavView
		    | PendingQueueView
		    | 'newPurchaseRequest'
		    | 'purchaseRequestDetail'
		    | 'directPo'
		    | 'reports'
		    | 'reportExpenses'
		    | 'reportPendingOrder'
    | 'reportFastMovingItems'
    | 'reportSlowMovingItems'
		    | 'stockMaster'
		    | 'issueMaster'
		    | 'returnMaster'
		    | 'damageMaster'
		    | 'transferMaster'
		    | 'physicalStock'
		    | 'physicalStockMaster'
		    | 'projectUtilization'
        | 'settingsCatalogue';
			  const isPendingQueueView = (v: View): v is PendingQueueView => String(v).startsWith('queue');
			  const [view, setView] = useState<View>('dashboard');
		  const [issueMasterItemFilter, setIssueMasterItemFilter] = useState<{ itemId: string; item: string } | null>(null);
			  const [activeMaterialRequest, setActiveMaterialRequest] = useState<any | null>(null);

			  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
			    try {
			      const raw = sessionStorage.getItem('ims.currentUser');
			      if (!raw) return null;
			      return JSON.parse(raw) as AuthUser;
			    } catch {
			      return null;
			    }
			  });
			  const [loginId, setLoginId] = useState('');
			  const [loginPassword, setLoginPassword] = useState('');
			  const [loginBusy, setLoginBusy] = useState(false);
			  const [loginError, setLoginError] = useState<string | null>(null);
			  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
		  const [detailBackView, setDetailBackView] = useState<View>('dashboard');
			  const [mastersTab, setMastersTab] = useState<MastersTab>('firms');
			  const [mastersExpanded, setMastersExpanded] = useState(false);
			  const [pendingExpanded, setPendingExpanded] = useState(false);
			  const [stockMasterTab, setStockMasterTab] = useState<StockMasterTab>('itemIssue');
			  const [stockMasterExpanded, setStockMasterExpanded] = useState(false);
			  const [materialExpanded, setMaterialExpanded] = useState(false);
	        const [settingsExpanded, setSettingsExpanded] = useState(false);
	        const [purchaseMastersExpanded, setPurchaseMastersExpanded] = useState(false);
	        const [quotationExpanded, setQuotationExpanded] = useState(false);
	        const [reportsExpanded, setReportsExpanded] = useState(false);
        const [courierTrackingExpanded, setCourierTrackingExpanded] = useState(false);
		        const [operationsTab, setOperationsTab] = useState<PurchaseMastersTab>('prs');
        const [directPoSupplierAdvance, setDirectPoSupplierAdvance] = useState<SupplierAdvanceRow | null>(null);
        const [vendorPoOnlyByView, setVendorPoOnlyByView] = useState({
          operations: false,
          queueDraftPo: false,
          queueCheckPo: false,
        });
		  const [sidebarOpen, setSidebarOpen] = useState(true);
      const [pendingQueueCounts, setPendingQueueCounts] = useState<Partial<Record<PendingQueueKey, number>>>({});
      const [mastersCounts, setMastersCounts] = useState<Partial<Record<MastersTab, number>>>({});
	      const [purchaseMastersCounts, setPurchaseMastersCounts] = useState<Partial<Record<PurchaseMastersTab, number>>>({});
      const [stockCounts, setStockCounts] = useState<Partial<Record<StockCountKey, number>>>({});

  const [inFlightCount, setInFlightCount] = useState(0);  const [writeFlowActive, setWriteFlowActive] = useState(false);
  const [countsRefreshTick, setCountsRefreshTick] = useState(0);
  // Sidebar counts make ~30 API calls.  Refreshing them on every screen change
  // overloaded the server, so refresh at most once a minute on navigation,
  // plus every 2 minutes in the background and after any save (countsRefreshTick).
  const [countsViewTick, setCountsViewTick] = useState(0);
  const lastCountsViewRefreshRef = useRef(0);
  useEffect(() => {
    const now = Date.now();
    if (now - lastCountsViewRefreshRef.current < 60_000) return;
    lastCountsViewRefreshRef.current = now;
    setCountsViewTick((x) => x + 1);
  }, [view]);
  useEffect(() => {
    const timer = window.setInterval(() => setCountsRefreshTick((x) => x + 1), 120_000);
    return () => window.clearInterval(timer);
  }, []);
  // All sidebar numbers come from one cached server request.  If that request
  // fails (e.g. an older server build), fall back to loading each list.
  const [sidebarCountsFallback, setSidebarCountsFallback] = useState(false);
  const [courierOpenAdd, setCourierOpenAdd] = useState(false);
  const [prPrefill, setPrPrefill] = useState<PurchaseRequestPrefill | null>(null);
  const closeCourierAdd = useCallback(() => setCourierOpenAdd(false), []);
  const inFlightRef = useRef(0);
  const mountedRef = useRef(true);
  const hideTimerRef = useRef<number | null>(null);
  const prevWriteFlowActiveRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const originalFetch = window.fetch.bind(window);

    const getMethod = (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method) return String(init.method).toUpperCase();
      if (typeof Request !== 'undefined' && input instanceof Request) return String(input.method || 'GET').toUpperCase();
      return 'GET';
    };

    // Track ALL fetches, but show overlay only during write flows (POST/PUT/PATCH/DELETE + their refresh GETs).
    window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const method = getMethod(input, init);
      const isWrite = method !== 'GET' && method !== 'HEAD';

      if (hideTimerRef.current != null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }

      inFlightRef.current += 1;
      if (mountedRef.current) setInFlightCount(inFlightRef.current);
      if (isWrite) {
        if (mountedRef.current) setWriteFlowActive(true);
      }

      const p = Promise.resolve(originalFetch(input as any, init as any));
      return p.finally(() => {
        inFlightRef.current = Math.max(0, inFlightRef.current - 1);
        if (mountedRef.current) setInFlightCount(inFlightRef.current);

        if (inFlightRef.current === 0) {
          hideTimerRef.current = window.setTimeout(() => {
            hideTimerRef.current = null;
            if (!mountedRef.current) return;
            setWriteFlowActive(false);
          }, 200);
        }
      });
    }) as typeof window.fetch;

    return () => {
      mountedRef.current = false;
      if (hideTimerRef.current != null) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
      window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    const wasActive = prevWriteFlowActiveRef.current;
    if (wasActive && !writeFlowActive) {
      setCountsRefreshTick((x) => x + 1);
    }
    prevWriteFlowActiveRef.current = writeFlowActive;
  }, [writeFlowActive]);

	  useEffect(() => {
	    if (!currentUser) return; if (!sidebarCountsFallback) return;
	    const ac = new AbortController();
	    Promise.all([
	      fetchQueueApprovePr(undefined, ac.signal).then((r) => ['queueApprovePr', r.length] as const).catch(() => null),
	      fetchQueueCreatePo(undefined, ac.signal).then((r) => ['queueCreatePo', r.length] as const).catch(() => null),
        fetchOperationsPos({ status: 'Draft' }, ac.signal).then((r) => ['queueDraftPo', r.length] as const).catch(() => null),
	      fetchQueueCheckPo(undefined, ac.signal).then((r) => ['queueCheckPo', r.length] as const).catch(() => null),
      fetchQueueSendPo(undefined, ac.signal).then((r) => ['queueSendPo', r.length] as const).catch(() => null),
      fetchQueueCreateGrn({ poType: 'Goods' }, ac.signal).then((r) => ['queueCreateGrn', r.length] as const).catch(() => null),
	      fetchQueueCreateGrn({ poType: 'Services' }, ac.signal).then((r) => ['queueCreateSrn', r.length] as const).catch(() => null),
		      fetchQueueQc(undefined, ac.signal).then((r) => ['queueCheckQuality', r.length] as const).catch(() => null),
		      fetchQueueEnterInvoice(undefined, ac.signal).then((r) => ['queueEnterInvoice', r.length] as const).catch(() => null),
          fetchQueueEnterCreditVoucher(undefined, ac.signal).then((r) => ['queueEnterCreditVoucher', r.length] as const).catch(() => null),
		      fetchQueueApproveInvoice(undefined, ac.signal).then((r) => ['queueApproveInvoice', r.length] as const).catch(() => null),
          fetchQueueApproveCreditVoucher(undefined, ac.signal).then((r) => ['queueApproveCreditVoucher', r.length] as const).catch(() => null),
		      fetchQueueTallyEntry(undefined, ac.signal).then((r) => ['queueTallyEntry', r.length] as const).catch(() => null),
	      fetchQueueLinkInvoiceGrn(undefined, ac.signal).then((r) => ['queueLinkInvoiceGrn', r.length] as const).catch(() => null),
	      fetchQueuePayment(undefined, ac.signal).then((r) => ['queuePayment', r.length] as const).catch(() => null),
          fetchQueueCreditVoucherPayment(undefined, ac.signal).then((r) => ['queueCreditVoucherPayment', r.length] as const).catch(() => null),
	    ])
      .then((pairs) => {
        const next: Partial<Record<PendingQueueKey, number>> = {};
        for (const pair of pairs) if (pair) next[pair[0]] = pair[1];
        setPendingQueueCounts((prev) => ({ ...prev, ...next }));
      })
      .catch(() => {});
    return () => ac.abort();
	  }, [currentUser, countsViewTick, countsRefreshTick, sidebarCountsFallback]);

	  useEffect(() => {
	    if (!currentUser) return; if (!sidebarCountsFallback) return;
	    const ac = new AbortController();
		    Promise.all([
	      fetchOperationsPrs(undefined, ac.signal).then((r) => ['prs', r.length] as const).catch(() => null),
		      fetchOperationsPos(undefined, ac.signal).then((r) => ['pos', r.length] as const).catch(() => null),
          fetchPendingSupplierAdvances(undefined, ac.signal).then((r) => ['supplierAdvances', r.length] as const).catch(() => null),
		      fetchOperationsAdvances(undefined, ac.signal).then((r) => ['pendingAdjustments', r.length] as const).catch(() => null),
	      fetchOperationsGrns(undefined, ac.signal).then((r) => ['grns', r.length] as const).catch(() => null),
	      fetchOperationsInvoices(undefined, ac.signal).then((r) => ['invoices', r.length] as const).catch(() => null),
        fetchQueueExcessPaidInvoices(undefined, ac.signal).then((r) => ['excessPaidInvoices', r.length] as const).catch(() => null),
	      fetchOperationsCreditVouchers(undefined, ac.signal).then((r) => ['creditVouchers', r.length] as const).catch(() => null),
	      fetchOperationsPayments(undefined, ac.signal).then((r) => ['payments', r.length] as const).catch(() => null),
    ])
      .then((pairs) => {
	        const next: Partial<Record<PurchaseMastersTab, number>> = {};
        for (const pair of pairs) if (pair) next[pair[0]] = pair[1];
        setPurchaseMastersCounts((prev) => ({ ...prev, ...next }));
      })
      .catch(() => {});
    return () => ac.abort();
	  }, [currentUser, countsViewTick, countsRefreshTick, sidebarCountsFallback]);

      useEffect(() => {
        if (!currentUser) return; if (!sidebarCountsFallback) return;
        Promise.all([
          listIssues().then((rows) => rows.length).catch(() => 0),
          listReturns().then((rows) => rows.length).catch(() => 0),
          listDamages().then((rows) => rows.length).catch(() => 0),
          listTransfers().then((rows) => rows.length).catch(() => 0),
        ])
          .then(([issueMaster, returnMaster, damageMaster, transferMaster]) => {
            setStockCounts({
              inventory: 0,
              issueMaster,
              returnMaster,
              damageMaster,
              transferMaster,
            });
          })
          .catch(() => {});
      }, [currentUser, countsViewTick, countsRefreshTick, sidebarCountsFallback]);

		  useEffect(() => {
		    if (!currentUser) return; if (!sidebarCountsFallback) return;
		    const ac = new AbortController();
		    Promise.all([
		      fetchFirms(ac.signal).then((r) => ['firms', r.length] as const),
	      fetchStores(ac.signal).then((r) => ['stores', r.length] as const),
	      fetchDepartments(ac.signal).then((r) => ['departments', r.length] as const),
	      fetchUsers(ac.signal).then((r) => ['users', r.length] as const),
	      fetchSuppliers(ac.signal).then((r) => ['suppliers', r.length] as const),
	      fetchStates(ac.signal).then((r) => ['states', r.length] as const),
	      fetchCities(ac.signal).then((r) => ['cities', r.length] as const),
	      fetchCustomers(ac.signal).then((r) => ['customers', r.length] as const),
		      fetchTransporters(ac.signal).then((r) => ['transporters', r.length] as const),
	      fetchVehicles(ac.signal).then((r) => ['vehicles', r.length] as const),
		      fetchProjects(ac.signal).then((r) => ['projects', r.length] as const),
		      fetchUnits(ac.signal).then((r) => ['units', r.length] as const),
		      fetchPriorities(ac.signal).then((r) => ['priorities', r.length] as const),
	      fetchItemCategories(ac.signal).then((r) => ['itemCategories', r.length] as const),
	      fetchItemNames(ac.signal).then((r) => ['itemNames', r.length] as const),
	      fetchSpecifications(ac.signal).then((r) => ['specs', r] as const),
      fetchItems(ac.signal).then((r) => ['items', r.length] as const),
    ])
      .then(async (pairs) => {
        const next: Partial<Record<MastersTab, number>> = {};
        let specs: Array<{ id: string }> = [];
        for (const [k, v] of pairs as any) {
          if (k === 'specs') {
            specs = Array.isArray(v) ? v : [];
            next.specs = specs.length;
          } else {
            (next as any)[k] = Number(v ?? 0);
          }
        }
        if (specs.length) {
          const valueCounts = await Promise.all(
            specs.map((s) =>
              fetchSpecificationValues(String(s.id ?? ''), ac.signal)
                .then((rows) => rows.length)
                .catch(() => 0)
            )
          );
          next.specValues = valueCounts.reduce((a, b) => a + b, 0);
        } else {
          next.specValues = 0;
        }
        setMastersCounts(next);
      })
      .catch(() => {});
    return () => ac.abort();
  }, [currentUser, countsViewTick, countsRefreshTick, sidebarCountsFallback]);

  useEffect(() => {
    if (!currentUser || sidebarCountsFallback) return;
    const ac = new AbortController();
    fetch('/api/sidebar-counts', { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`sidebar-counts ${res.status}`);
        return res.json();
      })
      .then((data: { queue?: Record<string, number>; purchase?: Record<string, number>; stock?: Record<string, number>; masters?: Record<string, number> }) => {
        if (data.queue) setPendingQueueCounts((prev) => ({ ...prev, ...(data.queue as Partial<Record<PendingQueueKey, number>>) }));
        if (data.purchase) setPurchaseMastersCounts((prev) => ({ ...prev, ...(data.purchase as Partial<Record<PurchaseMastersTab, number>>) }));
        if (data.stock) setStockCounts((prev) => ({ ...prev, inventory: 0, ...(data.stock as Partial<Record<StockCountKey, number>>) }));
        if (data.masters) setMastersCounts((prev) => ({ ...prev, ...(data.masters as Partial<Record<MastersTab, number>>) }));
      })
      .catch((e) => {
        if (ac.signal.aborted) return;
        console.warn('Sidebar counts endpoint failed, loading lists individually.', e);
        setSidebarCountsFallback(true);
      });
    return () => ac.abort();
  }, [currentUser, countsViewTick, countsRefreshTick, sidebarCountsFallback]);

				  const topBar = useMemo(() => {
				    if (view === 'dashboard') return { title: 'Dashboard', showSearch: false };
				    if (view === 'inventory') return { title: 'Inventory', showSearch: false };
			    if (view === 'operations') return { title: purchaseMastersMenuItems.find((item) => item.key === operationsTab)?.label ?? 'Purchase Masters', showSearch: false };
				    if (view === 'pendingSupplierRate') return { title: 'Pending Supplier Rate', showSearch: false };
				    if (view === 'quotationMaster') return { title: 'Quotation Master', showSearch: false };
				    if (view === 'reportExpenses') return { title: 'Reports', subtitle: 'Expenses', showSearch: false };
				    if (view === 'reportPendingOrder') return { title: 'Reports', subtitle: 'Pending for Order', showSearch: false };
    if (view === 'reportFastMovingItems') return { title: 'Reports', subtitle: 'Fast Moving Items', showSearch: false };
    if (view === 'reportSlowMovingItems') return { title: 'Reports', subtitle: 'Slow Moving Items', showSearch: false };
            if (view === 'couriers') return { title: 'Courier Tracking', subtitle: 'Couriers', showSearch: false };
            if (view === 'pendingReceipt') return { title: 'Courier Tracking', subtitle: 'Pending Courier', showSearch: false };
				    if (view === 'stockMaster') {
			      if (stockMasterTab === 'itemIssue') return { title: 'Stock Master', subtitle: 'Item Issue', showSearch: false };
			      if (stockMasterTab === 'return') return { title: 'Stock Master', subtitle: 'Return', showSearch: false };
			      if (stockMasterTab === 'damage') return { title: 'Stock Master', subtitle: 'Damage', showSearch: false };
			      if (stockMasterTab === 'transfer') return { title: 'Stock Master', subtitle: 'Transfer', showSearch: false };
			      if (stockMasterTab === 'physicalStock') return { title: 'Stock Master', subtitle: 'Physical Stock', showSearch: false };
		      return { title: 'Stock Master', showSearch: false };
		    }
		    if (view === 'issueMaster') return { title: 'Issue Master', showSearch: false };
		    if (view === 'returnMaster') return { title: 'Return Master', showSearch: false };
		    if (view === 'damageMaster') return { title: 'Damage Master', showSearch: false };
		    if (view === 'transferMaster') return { title: 'Transfer Master', showSearch: false };
		    if (view === 'physicalStockMaster') return { title: 'Physical Stock Master', showSearch: false };
		    if (view === 'physicalStock') return { title: 'Physical Stock Form', showSearch: false };
		    if (view === 'projectUtilization') return { title: 'Projectwise Consumption', showSearch: false };
		    if (view === 'stockSummary') return { title: 'Projectwise Material Consumption Summary', showSearch: false };
		    if (view === 'masters') {
	      const tabLabel = MASTERS_TABS.find((t) => t.key === mastersTab)?.label ?? 'Masters';
	      return { title: tabLabel, showSearch: false };
	    }
		    if (view === 'pendingTasks') return { title: 'Pending Tasks', showSearch: false };
		    if (view === 'materialRequest') return { title: 'Material', subtitle: 'Request Material', showSearch: false };
		    if (view === 'materialPendingIssue') return { title: 'Material', subtitle: 'Pending Issue', showSearch: false };
	        if (view === 'settingsCatalogue') return { title: 'Catalogue', showSearch: false };
	        if (view === 'gst') return { title: 'GST Rates', showSearch: false };
	        if (view === 'docSequences') return { title: 'Doc Sequences', showSearch: false };
          if (view === 'learn') return { title: 'Learn IMS', showSearch: false };
			    if (view === 'directPo') return { title: 'Direct PO', showSearch: false };
			    if (view === 'newPurchaseRequest') return { title: 'New Purchase Request', showSearch: false };
			    if (view === 'purchaseRequestDetail') return { title: 'Request Details', showSearch: false };
		    if (isPendingQueueView(view)) {
		      const titleByKey: Record<PendingQueueView, string> = {
		        queueApprovePr: 'Approve PR',
		        queueCreatePo: 'Create PO',
            queueDraftPo: 'Draft POs',
		        queueCheckPo: 'Check PO',
	        queueSendPo: 'Send PO',
	        queueCreateGrn: 'Create GRN',
		        queueCreateSrn: 'Create SRN',
		        queueCheckQuality: 'Check Quality',
			        queueEnterInvoice: 'Enter Invoice',
              queueEnterCreditVoucher: 'Enter Credit Voucher',
			        queueApproveInvoice: 'Approve Invoice',
              queueApproveCreditVoucher: 'Approve Credit Voucher',
		        queueTallyEntry: 'Tally Entry',
	        queueLinkInvoiceGrn: 'Link Invoice ↔ GRN',
			        queuePayment: 'Pending Payment',
              queueExcessPaidInvoices: 'Excess Paid Invoices',
              queueCreditVoucherPayment: 'Pending Credit Voucher Payment',
		      };
	      return { title: titleByKey[view], showSearch: false };
	    }
	    return { title: 'Purchase Requests', showSearch: true };
		  }, [mastersTab, operationsTab, view, stockMasterTab]);

			  const sidebarActive: NavView = useMemo(() => {
			    if (view === 'newPurchaseRequest' || view === 'purchaseRequestDetail') return 'purchasing';
          if (view === 'queueExcessPaidInvoices') return 'operations';
			    if (isPendingQueueView(view)) return 'pendingTasks';
			    if (view === 'pendingSupplierRate' || view === 'quotationMaster') return 'quotation';
			    if (view === 'reportExpenses' || view === 'reportPendingOrder' || view === 'reportFastMovingItems' || view === 'reportSlowMovingItems') return 'reports';
			    return view as NavView;
			  }, [currentUser, view]);

		  const activePendingQueue = isPendingQueueView(view) && view !== 'queueExcessPaidInvoices' ? view : undefined;

		  const [prDetailScrollTarget, setPrDetailScrollTarget] = useState<'top' | 'existingPos'>('top');
		  const [prDetailInitialView, setPrDetailInitialView] = useState<'full' | 'existingPosOnly' | 'recordedGrnsOnly' | 'recordedInvoicesOnly'>('full');

		  const openPrDetail = (
		    prId: string,
		    opts?: {
		      scrollTo?: 'top' | 'existingPos';
		      view?: 'full' | 'existingPosOnly' | 'recordedGrnsOnly' | 'recordedInvoicesOnly';
		    }
		  ) => {
		    setDetailBackView(view);
		    setSelectedRequestId(prId);
		    setPrDetailScrollTarget(opts?.scrollTo === 'existingPos' ? 'existingPos' : 'top');
		    setPrDetailInitialView(
		      opts?.view === 'existingPosOnly'
		        ? 'existingPosOnly'
		        : opts?.view === 'recordedGrnsOnly'
		          ? 'recordedGrnsOnly'
		          : opts?.view === 'recordedInvoicesOnly'
		            ? 'recordedInvoicesOnly'
		            : 'full'
		    );
		    setView('purchaseRequestDetail');
		  };

				  const showBusyOverlay = writeFlowActive && inFlightCount > 0;
	        const hideSidebarAfterViewChange = () => setSidebarOpen(false);

		  if (!currentUser) {
		    return (
		      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-100 via-blue-50 to-cyan-100 flex items-center justify-center p-4 sm:p-6">
		        <div className="pointer-events-none absolute -top-24 -left-16 w-64 h-64 rounded-full bg-blue-300/30 blur-3xl" />
		        <div className="pointer-events-none absolute -bottom-24 -right-10 w-72 h-72 rounded-full bg-cyan-300/30 blur-3xl" />
		        <div className="w-full max-w-md bg-white/95 backdrop-blur rounded-3xl border border-white/80 shadow-[0_20px_60px_rgba(15,23,42,0.18)] overflow-hidden">
		          <div className="px-6 sm:px-7 pt-7 pb-5 border-b border-slate-200/80 bg-gradient-to-r from-white via-blue-50/70 to-cyan-50/70">
		            <div className="text-2xl font-extrabold text-slate-900 tracking-tight">Welcome Back</div>
		            <div className="text-sm text-slate-600 mt-1">Sign in with your Login ID and Password</div>
		          </div>
		          <div className="p-6 sm:p-7 space-y-5">
		            {loginError ? (
		              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{loginError}</div>
		            ) : null}
		            <label className="space-y-1.5 block">
		              <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Login ID</div>
		              <input
		                className="w-full h-11 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
		                value={loginId}
		                onChange={(e) => setLoginId(e.target.value)}
		                placeholder="amit"
		                autoFocus
		              />
		            </label>
		            <label className="space-y-1.5 block">
		              <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Password</div>
		              <input
		                className="w-full h-11 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
		                value={loginPassword}
		                onChange={(e) => setLoginPassword(e.target.value)}
		                type="password"
		                placeholder="Password"
		                onKeyDown={(e) => {
		                  if (e.key !== 'Enter') return;
		                  if (loginBusy) return;
		                  const lid = loginId.trim();
		                  const pw = loginPassword;
		                  if (!lid || !pw) return;
		                  setLoginBusy(true);
		                  setLoginError(null);
		                  loginWithLoginId(lid, pw)
		                    .then((u) => {
		                      sessionStorage.setItem('ims.currentUser', JSON.stringify(u));
		                      setCurrentUser(u);
		                      setLoginId('');
		                      setLoginPassword('');
		                    })
		                    .catch((err) => setLoginError(err instanceof Error ? err.message : String(err)))
		                    .finally(() => setLoginBusy(false));
		                }}
		              />
		            </label>
		            <button
		              type="button"
		              className="w-full h-11 rounded-xl font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.99] transition-all shadow-lg shadow-blue-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
		              disabled={loginBusy || !loginId.trim() || !loginPassword}
		              onClick={() => {
		                if (loginBusy) return;
		                const lid = loginId.trim();
		                const pw = loginPassword;
		                if (!lid || !pw) return;
		                setLoginBusy(true);
		                setLoginError(null);
		                loginWithLoginId(lid, pw)
		                  .then((u) => {
		                    sessionStorage.setItem('ims.currentUser', JSON.stringify(u));
		                    setCurrentUser(u);
		                    setLoginId('');
		                    setLoginPassword('');
		                  })
		                  .catch((err) => setLoginError(err instanceof Error ? err.message : String(err)))
		                  .finally(() => setLoginBusy(false));
		              }}
		            >
		              {loginBusy ? 'Logging in...' : 'Login'}
		            </button>
		            <div className="text-[12px] text-slate-500 text-center">
		              Only active users can sign in.
		            </div>
		          </div>
		        </div>
		      </div>
		    );
		  }
		
		  return (
	    <div className="flex min-h-screen bg-surface">
						      <Sidebar
						        activeView={sidebarActive}
						        activePendingQueue={activePendingQueue}
	                pendingQueueCounts={pendingQueueCounts}
	                mastersCounts={mastersCounts}
	                purchaseMastersCounts={purchaseMastersCounts}
                stockCounts={stockCounts}
				        activeMastersTab={sidebarActive === 'masters' ? mastersTab : undefined}
				        mastersExpanded={mastersExpanded}
				        pendingExpanded={pendingExpanded}
				        stockMasterExpanded={stockMasterExpanded}
				        materialExpanded={materialExpanded}
	              settingsExpanded={settingsExpanded}
				        purchaseMastersExpanded={purchaseMastersExpanded}
				        quotationExpanded={quotationExpanded}
			        reportsExpanded={reportsExpanded}
                courierTrackingExpanded={courierTrackingExpanded}
				        activeQuotationView={view === 'pendingSupplierRate' || view === 'quotationMaster' ? view : undefined}
			        activeReportView={view === 'reportExpenses' || view === 'reportPendingOrder' || view === 'reportFastMovingItems' || view === 'reportSlowMovingItems' ? view : undefined}
                activeCourierView={view === 'couriers' || view === 'pendingReceipt' ? view : undefined}
				        activeOperationsTab={operationsTab}
				        isNewPurchaseRequestActive={view === 'newPurchaseRequest'}
				        currentUserName={currentUser?.name || currentUser?.loginId || ''}
			        menuAccessKeys={currentUser?.menuAccess ?? []}
			        onLogout={() => {
			        sessionStorage.removeItem('ims.currentUser');
			        setCurrentUser(null);
			        setLoginError(null);
			        setLoginBusy(false);
			        }}
			        open={sidebarOpen}
				        onNavigate={(next) => {
				          if (next === 'masters') {
				            setSelectedRequestId(null);
				            setPendingExpanded(false);
				            setStockMasterExpanded(false);
				            setMaterialExpanded(false);
	                  setSettingsExpanded(false);
				        setPurchaseMastersExpanded(false);
				        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
				            setMastersExpanded((prev) => !prev);
				            return;
				          }

					        if (next === 'pendingTasks') {
					        setSelectedRequestId(null);
					        setMastersExpanded(false);
					        setStockMasterExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
					        setPurchaseMastersExpanded(false);
					        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
				        setPendingExpanded((prev) => !prev);
				        return;
				        }

					        if (next === 'stockMaster') {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
				        setPendingExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
					        setPurchaseMastersExpanded(false);
					        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
				        setStockMasterExpanded((prev) => !prev);
				        return;
				        }

					        if (next === 'material') {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
				        setPendingExpanded(false);
					        setStockMasterExpanded(false);
	                setSettingsExpanded(false);
					        setPurchaseMastersExpanded(false);
					        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
					        setMaterialExpanded((prev) => !prev);
					        return;
					        }

	                if (next === 'settings') {
	                setSelectedRequestId(null);
	                setMastersExpanded(false);
	                setPendingExpanded(false);
	                setStockMasterExpanded(false);
	                setMaterialExpanded(false);
	                setPurchaseMastersExpanded(false);
	                setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
	                setSettingsExpanded((prev) => !prev);
	                return;
	                }

					        if (next === 'operations') {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
				        setPendingExpanded(false);
					        setStockMasterExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
	                setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
					        setPurchaseMastersExpanded((prev) => !prev);
				        return;
				        }

				        if (next === 'quotation') {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
				        setPendingExpanded(false);
				        setStockMasterExpanded(false);
				        setMaterialExpanded(false);
	              setSettingsExpanded(false);
				        setPurchaseMastersExpanded(false);
				        setQuotationExpanded((prev) => !prev);
				        return;
				        }

                    if (next === 'courierTracking') {
                    setSelectedRequestId(null);
                    setMastersExpanded(false);
                    setPendingExpanded(false);
                    setStockMasterExpanded(false);
                    setMaterialExpanded(false);
                    setSettingsExpanded(false);
                    setPurchaseMastersExpanded(false);
                    setQuotationExpanded(false);
                    setReportsExpanded(false);
                    setCourierTrackingExpanded((prev) => !prev);
                    return;
                    }

				        if (next === 'reports') {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
				        setPendingExpanded(false);
				        setStockMasterExpanded(false);
				        setMaterialExpanded(false);
	              setSettingsExpanded(false);
				        setPurchaseMastersExpanded(false);
				        setQuotationExpanded(false);
				        setReportsExpanded((prev) => !prev);
				        return;
				        }

				        setSelectedRequestId(null);
				        setMastersExpanded(false);
				        setPendingExpanded(false);
					        setStockMasterExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
					        setPurchaseMastersExpanded(false);
					        setQuotationExpanded(next === 'pendingSupplierRate' || next === 'quotationMaster');
				        setReportsExpanded(next === 'reportExpenses' || next === 'reportPendingOrder' || next === 'reportFastMovingItems' || next === 'reportSlowMovingItems');
                    setCourierTrackingExpanded(next === 'couriers' || next === 'pendingReceipt');
				        hideSidebarAfterViewChange();
				        setView(next);
				        }}
				        onNavigatePendingQueue={(key) => {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
					        setStockMasterExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
					        setPurchaseMastersExpanded(false);
					        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
				        setPendingExpanded(true);
				        hideSidebarAfterViewChange();
				        setView(key);
				        }}
				        onNavigateMastersTab={(tab) => {
				        setMastersTab(tab);
				        setSelectedRequestId(null);
				        setMastersExpanded(true);
					        setPendingExpanded(false);
					        setStockMasterExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
					        setPurchaseMastersExpanded(false);
					        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
				        hideSidebarAfterViewChange();
				        setView('masters');
				        }}
				        onNavigateStockView={(next) => {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
					        setPendingExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
					        setPurchaseMastersExpanded(false);
					        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
				        setStockMasterExpanded(true);
				        hideSidebarAfterViewChange();
				        setView(next);
				        }}
				        onNavigateMaterialView={(next) => {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
					        setPendingExpanded(false);
					        setStockMasterExpanded(false);
					        setPurchaseMastersExpanded(false);
	                setSettingsExpanded(false);
					        setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
					        setMaterialExpanded(true);
					        hideSidebarAfterViewChange();
					        setView(next);
					        }}
	                onNavigateSettingsView={(next) => {
	                setSelectedRequestId(null);
	                setMastersExpanded(false);
	                setPendingExpanded(false);
	                setStockMasterExpanded(false);
	                setMaterialExpanded(false);
	                setPurchaseMastersExpanded(false);
	                setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
	                setSettingsExpanded(true);
	                hideSidebarAfterViewChange();
	                setView(next);
	                }}
					        onNavigatePurchaseMasters={(tab) => {
					        setSelectedRequestId(null);
					        setMastersExpanded(false);
					        setPendingExpanded(false);
					        setStockMasterExpanded(false);
					        setMaterialExpanded(false);
	                setSettingsExpanded(false);
	                setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
					        setPurchaseMastersExpanded(true);
				        setOperationsTab(tab);
				        hideSidebarAfterViewChange();
					        setView(tab === 'prs' ? 'purchasing' : tab === 'excessPaidInvoices' ? 'queueExcessPaidInvoices' : 'operations');
					        }}
				        onNavigateReportView={(next) => {
				        setSelectedRequestId(null);
				        setMastersExpanded(false);
				        setPendingExpanded(false);
				        setStockMasterExpanded(false);
				        setMaterialExpanded(false);
	              setSettingsExpanded(false);
				        setPurchaseMastersExpanded(false);
				        setQuotationExpanded(false);
				        setReportsExpanded(true);
				        hideSidebarAfterViewChange();
				        setView(next);
				        }}

                onNavigateCourierView={(next) => {
                setSelectedRequestId(null);
                setMastersExpanded(false);
                setPendingExpanded(false);
                setStockMasterExpanded(false);
                setMaterialExpanded(false);
                setSettingsExpanded(false);
                setPurchaseMastersExpanded(false);
                setQuotationExpanded(false);
                setReportsExpanded(false);
                setCourierTrackingExpanded(true);
                hideSidebarAfterViewChange();
                setView(next);
                }}

		        onNewPurchaseRequest={() => {
		          setSelectedRequestId(null);
              hideSidebarAfterViewChange();
		          setPrPrefill(null); setView('newPurchaseRequest');
		        }}
		        onDirectPo={() => {
	          setSelectedRequestId(null);
              setDirectPoSupplierAdvance(null);
	          setMastersExpanded(false);
		          setStockMasterExpanded(false);
		          setPendingExpanded(false);
	            setQuotationExpanded(false);
		        setReportsExpanded(false);
                    setCourierTrackingExpanded(false);
	            hideSidebarAfterViewChange();
		          setView('directPo');
		        }}
      />
      
		      <main className={cn('flex-1 min-h-screen flex flex-col transition-all duration-200 border-l-2 border-[#1f2937]', sidebarOpen ? 'ml-72' : 'ml-0')}>
		        <TopBar
	            title={topBar.title}
	            subtitle={topBar.subtitle}
	            showSearch={topBar.showSearch}
	            headerRight={
              isPendingQueueView(view) ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const btn = document.getElementById('pending-export-btn') as HTMLButtonElement | null;
                      btn?.click();
                    }}
                  >
                    Export Excel
                  </button>
                  {view === 'queueDraftPo' || view === 'queueCheckPo' ? (
                    <button
                      type="button"
                      className={cn(
                        'btn btn-sm',
                        (view === 'queueDraftPo' ? vendorPoOnlyByView.queueDraftPo : vendorPoOnlyByView.queueCheckPo) &&
                          'bg-primary text-on-primary border-primary'
                      )}
                      aria-pressed={view === 'queueDraftPo' ? vendorPoOnlyByView.queueDraftPo : vendorPoOnlyByView.queueCheckPo}
                      onClick={() => {
                        if (view === 'queueDraftPo') {
                          setVendorPoOnlyByView((previous) => ({ ...previous, queueDraftPo: !previous.queueDraftPo }));
                        } else {
                          setVendorPoOnlyByView((previous) => ({ ...previous, queueCheckPo: !previous.queueCheckPo }));
                        }
                      }}
                    >
                      Vendor PO
                    </button>
                  ) : null}
                </div>
              ) : null
            }
            sidebarOpen={sidebarOpen}
	            onToggleSidebar={() => {
	              setSidebarOpen((prev) => !prev);
	            }}
	          />
	        
			        <div className="px-3 md:px-4 py-4 space-y-6 w-full">
                <ChunkErrorBoundary>

                <Suspense
                  fallback={
                    <div className="min-h-[220px] flex items-center justify-center">
                      <Spinner className="h-10 w-10 border-[3px]" />
                    </div>
                  }
                >
						          {view === 'dashboard' ? (
					            <PowerBIDashboardView
					              onNavigatePendingQueue={(key) => {
					                setSelectedRequestId(null);
					                setMastersExpanded(false);
					                setStockMasterExpanded(false);
	                          setPurchaseMastersExpanded(false);
						                setPendingExpanded(true);
                            hideSidebarAfterViewChange();
						                setView(key);
						              }}
	                        onNewPurchaseRequest={() => {
	                          setSelectedRequestId(null);
                            hideSidebarAfterViewChange();
	                          setPrPrefill(null); setView('newPurchaseRequest');
	                        }}
	                        onDirectPo={() => {
	                          setSelectedRequestId(null);
                            setDirectPoSupplierAdvance(null);
                            hideSidebarAfterViewChange();
	                          setView('directPo');
	                        }}
                        onAddCourier={() => setCourierOpenAdd(true)}
                        onNavigateStock={(next) => {
                          setSelectedRequestId(null);
                          setMastersExpanded(false);
                          setPendingExpanded(false);
	                          setPurchaseMastersExpanded(false);
	                          setStockMasterExpanded(true);
                            hideSidebarAfterViewChange();
	                          setView(next);
	                        }}
					            />
					          ) : null}

					          {view === 'directPo' ? (
					            <DirectPoView
                          initialSupplierAdvance={directPoSupplierAdvance}
                          currentUserName={String(currentUser?.name ?? currentUser?.loginId ?? '').trim() || 'system'}
					              onCreated={(mode) => {
                            setDirectPoSupplierAdvance(null);
					                setSelectedRequestId(null);
					                setMastersExpanded(false);
							                setStockMasterExpanded(false);
							                setPendingExpanded(true);
                              setPurchaseMastersExpanded(false);
	                          hideSidebarAfterViewChange();
	                              if (mode === 'draft') {
	                                setView('queueDraftPo');
	                              } else {
							                  setView('queueCheckPo');
	                              }
						              }}
					              onCancel={() => {
                            if (directPoSupplierAdvance) {
                              setDirectPoSupplierAdvance(null);
                              setOperationsTab('supplierAdvances');
                              setPurchaseMastersExpanded(true);
                              setView('operations');
                            } else {
					                  setView('dashboard');
                            }
					              }}
				            />
				          ) : null}
	          {view === 'purchasing' ? (
	            <PurchasingView
	              onSelectRequest={(id) => {
	                setDetailBackView('purchasing');
	                setSelectedRequestId(id);
                    setPrDetailScrollTarget('top');
                    setPrDetailInitialView('full');
                        hideSidebarAfterViewChange();
	                setView('purchaseRequestDetail');
	              }}
	                    onAddPurchaseRequest={() => {
	                      setSelectedRequestId(null);
                        hideSidebarAfterViewChange();
	                      setPrPrefill(null); setView('newPurchaseRequest');
	                    }}
		            />
		          ) : null}
		          {view === 'purchaseRequestDetail' ? (
		            <PurchaseRequestDetailView
		              requestId={selectedRequestId}
		              initialScrollTo={prDetailScrollTarget}
		              initialView={prDetailInitialView}
		              currentUser={currentUser}
		              onBack={() => {
		                setSelectedRequestId(null);
		                setPrDetailScrollTarget('top');
		                setPrDetailInitialView('full');
		                setView(detailBackView);
		              }}
		            />
		          ) : null}
	          {view === 'newPurchaseRequest' ? (
	            <NewPurchaseRequestView
                  prefill={prPrefill}
	              onCreated={(newId) => {
                    setPrPrefill(null);
	                setSelectedRequestId(newId ?? null);
	                setMastersExpanded(false);
	                setStockMasterExpanded(false);
	                setPurchaseMastersExpanded(false);
	                setPendingExpanded(true);
	                hideSidebarAfterViewChange();
	                setDetailBackView('pendingTasks');
	                setView('queueApprovePr');
	              }}
	              onCancel={() => {
                    setPrPrefill(null);
	                setSelectedRequestId(null);
	                setView('purchasing');
              }}
            />
		          ) : null}
					          {view === 'operations' ? (
                  operationsTab === 'supplierAdvances' ? (
                    <SupplierAdvancesView
                      currentUser={currentUser}
                      onMakePo={(advance) => {
                        setDirectPoSupplierAdvance(advance);
                        setSelectedRequestId(null);
                        setPurchaseMastersExpanded(false);
                        hideSidebarAfterViewChange();
                        setView('directPo');
                      }}
                    />
                  ) : (
	                  <OperationsView
	                    key={operationsTab}
	                    onViewPr={openPrDetail}
	                    initialTab={operationsTab === 'excessPaidInvoices' ? 'invoices' : operationsTab}
	                    currentUser={currentUser}
	                    vendorPoOnly={vendorPoOnlyByView.operations}
	                    onVendorPoOnlyChange={(value) => setVendorPoOnlyByView((previous) => ({ ...previous, operations: value }))}
	                  />
                  )
	              ) : null}
		          {view === 'inventory' ? <InventoryView /> : null}
	          {view === 'masters' ? (mastersTab === 'vehicles' ? <VehicleMasterView currentUserName={currentUser?.name || currentUser?.loginId || ''} /> : <MastersView tab={mastersTab} onTabChange={setMastersTab} currentUser={currentUser} />) : null}

		          {view === 'materialRequest' ? <RequestMaterialView /> : null}
	          {view === 'materialPendingIssue' ? (
	            <PendingIssueView
	              onIssue={(mr) => {
	                setActiveMaterialRequest(mr);
	                setStockMasterTab('itemIssue');
	                setView('stockMaster');
	              }}
	            />
	          ) : null}
	            {view === 'pendingSupplierRate' ? <PendingSupplierRateView /> : null}
	            {view === 'quotationMaster' ? <QuotationMasterView /> : null}
	            {view === 'reportExpenses' ? <ExpensesReportView /> : null}
	            {view === 'reportPendingOrder' ? <PendingOrderReportView /> : null}
            {view === 'reportFastMovingItems' ? <FastMovingItemsReportView onOpenIssueMaster={(item) => { setIssueMasterItemFilter(item); setView('issueMaster'); }} /> : null}
            {view === 'reportSlowMovingItems' ? <SlowMovingItemsReportView /> : null}
                {courierOpenAdd ? (
                  <CourierTrackingView
                    mode="all"
                    addOnly
                    openAddOnMount
                    onAddClosed={closeCourierAdd}
                    currentUserName={currentUser?.name || currentUser?.loginId || ''}
                  />
                ) : null}
                {view === 'couriers' ? (
                  <CourierTrackingView
                    mode="all"
                    currentUserName={currentUser?.name || currentUser?.loginId || ''}
                  />
                ) : null}
                {view === 'pendingReceipt' ? <CourierTrackingView mode="pending" currentUserName={currentUser?.name || currentUser?.loginId || ''} /> : null}
	              {view === 'settingsCatalogue' ? <SettingsCatalogueView /> : null}
	              {view === 'gst' ? <GstView /> : null}
	              {view === 'docSequences' ? <DocSequencesSettingsView /> : null}
	              {view === 'learn' ? <LearnView /> : null}

		          {view === 'stockMaster' ? (
		            <>
		              {stockMasterTab === 'itemIssue' ? (
		                <ItemIssueView
		                  materialRequest={activeMaterialRequest}
                      onRaisePr={(prefill) => {
                        setActiveMaterialRequest(null);
                        setPrPrefill(prefill);
                        setSelectedRequestId(null);
                        setView('newPurchaseRequest');
                      }}
                      onTransfer={() => {
                        setActiveMaterialRequest(null);
                        setStockMasterTab('transfer');
                        setView('stockMaster');
                      }}
		                  onCreated={() => {
		                    setActiveMaterialRequest(null);
		                    setView('issueMaster');
		                  }}
		                  onCancel={() => {
		                    setActiveMaterialRequest(null);
		                    setView('issueMaster');
		                  }}
		                />
		              ) : null}
		              {stockMasterTab === 'return' ? <ReturnView onCreated={() => setView('returnMaster')} onCancel={() => setView('returnMaster')} /> : null}
		              {stockMasterTab === 'damage' ? <DamageView onCreated={() => setView('damageMaster')} onCancel={() => setView('damageMaster')} /> : null}
		              {stockMasterTab === 'transfer' ? <StockTransferView onCreated={() => setView('transferMaster')} onCancel={() => setView('transferMaster')} /> : null}
		              {stockMasterTab === 'physicalStock' ? <PhysicalStockView initialMode="form" onCreated={() => setView('physicalStockMaster')} /> : null}
		            </>
		          ) : null}
              {view === 'issueMaster' ? <IssueMasterView itemFilter={issueMasterItemFilter} onAdd={() => { setStockMasterTab('itemIssue'); setView('stockMaster'); }} /> : null}
              {view === 'returnMaster' ? <ReturnMasterView onAdd={() => { setStockMasterTab('return'); setView('stockMaster'); }} /> : null}
              {view === 'damageMaster' ? <DamageMasterView onAdd={() => { setStockMasterTab('damage'); setView('stockMaster'); }} /> : null}
              {view === 'transferMaster' ? <TransferMasterView onAdd={() => { setStockMasterTab('transfer'); setView('stockMaster'); }} /> : null}
              {view === 'physicalStockMaster' ? <PhysicalStockMasterView onAdd={() => { setStockMasterTab('physicalStock'); setView('stockMaster'); }} /> : null}
              {view === 'physicalStock' ? <PhysicalStockView initialMode="form" onCreated={() => setView('physicalStockMaster')} /> : null}
              {view === 'projectUtilization' ? <ProjectwiseUtilizationView /> : null}
              {view === 'stockSummary' ? <StockSummaryView /> : null}
		          {view === 'queueApprovePr' ? <ApprovePrQueueView onViewPr={openPrDetail} /> : null}
		          {view === 'queueCreatePo' ? <CreatePoQueueView onViewPr={openPrDetail} /> : null}
              {view === 'queueDraftPo' ? (
                <OperationsView
                  key="queueDraftPo"
                  onViewPr={openPrDetail}
                  initialTab="draftPos"
                  currentUser={currentUser}
                  vendorPoOnly={vendorPoOnlyByView.queueDraftPo}

                />
              ) : null}
		          {view === 'queueCheckPo' ? (
                <CheckPoQueueView
                  onViewPr={openPrDetail}
                  vendorPoOnly={vendorPoOnlyByView.queueCheckPo}

                />
              ) : null}
	          {view === 'queueSendPo' ? <SendPoQueueView onViewPr={openPrDetail} /> : null}
	          {view === 'queueCreateGrn' ? <CreateGrnQueueView onViewPr={openPrDetail} poType="Goods" /> : null}
		          {view === 'queueCreateSrn' ? <CreateGrnQueueView onViewPr={openPrDetail} poType="Services" viewLabel="Create SRN" receiptLabel="SRN" /> : null}
				          {view === 'queueCheckQuality' ? <QcQueueView onViewPr={openPrDetail} /> : null}
				          {view === 'queueEnterInvoice' ? <EnterInvoiceQueueView onViewPr={openPrDetail} /> : null}
                  {view === 'queueEnterCreditVoucher' ? <EnterCreditVoucherQueueView onViewPr={openPrDetail} /> : null}
				          {view === 'queueApproveInvoice' ? <ApproveInvoiceQueueView onViewPr={openPrDetail} /> : null}
                  {view === 'queueApproveCreditVoucher' ? <ApproveCreditVoucherQueueView onViewPr={openPrDetail} /> : null}
				          {view === 'queueTallyEntry' ? <PaymentQueueView onViewPr={openPrDetail} queueLabel="Tally Entry" queuePathLabel="Tally Entry" exportPrefix="queue-tally-entry" fetchRows={fetchQueueTallyEntry} mode="tally" /> : null}
				          {view === 'queueLinkInvoiceGrn' ? <LinkInvoiceGrnQueueView onViewPr={openPrDetail} /> : null}
			          {view === 'queuePayment' ? <PaymentQueueView onViewPr={openPrDetail} /> : null}
			          {view === 'queueExcessPaidInvoices' ? <ExcessPaidInvoicesView /> : null}
	                {view === 'queueCreditVoucherPayment' ? <CreditVoucherPaymentQueueView onViewPr={openPrDetail} /> : null}
                </Suspense>

                </ChunkErrorBoundary>
			        </div>
		      </main>

      {showBusyOverlay ? (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/20">
          <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-2xl px-6 py-5 shadow-2xl flex items-center gap-3">
            <Spinner className="h-10 w-10 border-[3px]" />
            <div className="text-sm font-semibold text-on-surface">Processing...</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

