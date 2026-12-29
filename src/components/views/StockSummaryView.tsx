import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import SearchableSelect from '@/src/components/common/SearchableSelect';
import { listIssues, listReturns, type StockTransaction } from '@/src/lib/stockMaster';
import { compareProjectNames, fetchFirms, fetchItems, fetchProjects, fetchStores, type Firm, type Item, type Project, type Store } from '@/src/lib/masters';

type SummaryLine = {
  id: string;
  date: string;
  firm: string;
  issueTo?: string;
  department: string;
  storeName?: string;
  receivedBy?: string;
  item: string;
  unit: string;
  qty: number;
  remarks: string;
};

function formatDate(value: string) {
  if (!value) return '-';
  const [y, m, d] = value.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : value;
}

function txDate(value: string) {
  return String(value ?? '').slice(0, 10);
}

function escapeHtml(value: unknown) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeXml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default function StockSummaryView() {
  const [issues, setIssues] = useState<StockTransaction[]>([]);
  const [returns, setReturns] = useState<StockTransaction[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      listIssues().catch(() => []),
      listReturns().catch(() => []),
      fetchFirms().catch(() => []),
      fetchProjects().catch(() => []),
      fetchStores().catch(() => []),
      fetchItems().catch(() => []),
    ])
      .then(([issueRows, returnRows, firmRows, projectRows, storeRows, itemRows]) => {
        if (!active) return;
        setIssues(issueRows);
        setReturns(returnRows);
        setFirms(firmRows);
        setProjects(projectRows);
        setStores(storeRows);
        setItems(itemRows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const firmNameById = useMemo(() => new Map(firms.map((f) => [f.id, f.name])), [firms]);
  const storeNameById = useMemo(() => new Map(stores.map((s) => [s.id, s.name])), [stores]);

  const getItemUnit = (itemId?: string, itemValue?: string) => {
    const id = String(itemId ?? '').trim();
    const raw = String(itemValue ?? '').trim();
    const masterItem =
      items.find((it) => it.id === id) ??
      items.find((it) => String(it.itemCode ?? '').trim() === raw) ??
      items.find((it) => String(it.itemName ?? '').trim().toLowerCase() === raw.toLowerCase());
    return String(masterItem?.unit ?? '').trim() || '-';
  };

  const projectIdsWithRows = useMemo(() => {
    const ids = new Set<string>();
    for (const tx of issues) {
      if (tx.issueType !== 'Project') continue;
      const id = String(tx.projectId ?? '').trim();
      if (id) ids.add(id);
    }
    for (const tx of returns) {
      if (tx.returnType !== 'Project') continue;
      const id = String(tx.projectId ?? '').trim();
      if (id) ids.add(id);
    }
    return ids;
  }, [issues, returns]);

  const projectOptions = useMemo(
    () =>
      Array.from(projectIdsWithRows)
        .map((id) => ({ value: id, label: projects.find((p) => p.id === id)?.name || id }))
        .sort((a, b) => compareProjectNames(a.label, b.label)),
    [projectIdsWithRows, projects]
  );

  const selectedProjectName = projectOptions.find((p) => p.value === selectedProjectId)?.label || '';

  const issueLines = useMemo<SummaryLine[]>(
    () =>
      !selectedProjectId
        ? []
        : issues
            .filter((tx) => tx.issueType === 'Project' && String(tx.projectId ?? '').trim() === selectedProjectId)
            .flatMap((tx) =>
              tx.items.map((it, index) => ({
                id: `${tx.id}-${index}`,
                date: txDate(tx.date),
                firm: firmNameById.get(tx.firmId) || tx.firmId || '-',
                issueTo: tx.issuedTo || selectedProjectName || '-',
                department: tx.department || '-',
                item: it.item || '-',
                unit: getItemUnit(it.itemId, it.item),
                qty: Number(it.quantity) || 0,
                remarks: it.remark || '',
              }))
            )
            .sort((a, b) => b.date.localeCompare(a.date) || a.firm.localeCompare(b.firm)),
    [issues, firmNameById, selectedProjectId, selectedProjectName, items]
  );

  const returnLines = useMemo<SummaryLine[]>(
    () =>
      !selectedProjectId
        ? []
        : returns
            .filter((tx) => tx.returnType === 'Project' && String(tx.projectId ?? '').trim() === selectedProjectId)
            .flatMap((tx) =>
              tx.items.map((it, index) => ({
                id: `${tx.id}-${index}`,
                date: txDate(tx.date),
                firm: firmNameById.get(tx.firmId) || tx.firmId || '-',
                department: tx.department || '-',
                storeName: tx.store || (tx.storeId ? storeNameById.get(tx.storeId) : '') || '-',
                receivedBy: tx.person || tx.approvedBy || '-',
                item: it.item || '-',
                unit: getItemUnit(it.itemId, it.item),
                qty: Number(it.quantity) || 0,
                remarks: it.remark || '',
              }))
            )
            .sort((a, b) => b.date.localeCompare(a.date) || a.firm.localeCompare(b.firm)),
    [returns, firmNameById, storeNameById, selectedProjectId, items]
  );

  const totalIssueQty = issueLines.reduce((sum, row) => sum + row.qty, 0);
  const totalReturnQty = returnLines.reduce((sum, row) => sum + row.qty, 0);
  const headerClass = 'px-3 py-2 border border-outline-variant bg-black text-[10px] font-bold uppercase tracking-wider';
  const headerStyle = { color: '#ffffff', opacity: 1 } as const;
  const cellClass = 'px-3 py-2 border border-outline-variant text-on-surface-variant align-top';

  const buildExcelWorkbookXml = () => {
    const cell = (value: unknown, type: 'String' | 'Number' = 'String') =>
      `<Cell><Data ss:Type="${type}">${escapeXml(value)}</Data></Cell>`;
    const row = (values: Array<{ value: unknown; type?: 'String' | 'Number' }>) =>
      `<Row>${values.map((v) => cell(v.value, v.type ?? 'String')).join('')}</Row>`;
    const worksheet = (name: string, rows: string[]) => `
      <Worksheet ss:Name="${escapeXml(name)}">
        <Table>${rows.join('')}</Table>
      </Worksheet>
    `;

    const issueRows = [
      row([
        { value: 'Issue Date' },
        { value: 'Firm' },
        { value: 'Issue To' },
        { value: 'Department' },
        { value: 'Item' },
        { value: 'Unit' },
        { value: 'Qty' },
      ]),
      ...(issueLines.length
        ? issueLines.map((r) =>
            row([
              { value: formatDate(r.date) },
              { value: r.firm },
              { value: r.issueTo ?? '' },
              { value: r.department },
              { value: r.item },
              { value: r.unit },
              { value: r.qty, type: 'Number' },
            ])
          )
        : [row([{ value: 'No issue rows found.' }])]),
    ];

    const returnRows = [
      row([
        { value: 'Date' },
        { value: 'Firm' },
        { value: 'Department' },
        { value: 'Store Name' },
        { value: 'Received By' },
        { value: 'Item' },
        { value: 'Unit' },
        { value: 'Qty' },
        { value: 'Remarks' },
      ]),
      ...(returnLines.length
        ? returnLines.map((r) =>
            row([
              { value: formatDate(r.date) },
              { value: r.firm },
              { value: r.department },
              { value: r.storeName ?? '' },
              { value: r.receivedBy ?? '' },
              { value: r.item },
              { value: r.unit },
              { value: r.qty, type: 'Number' },
              { value: r.remarks || '-' },
            ])
          )
        : [row([{ value: 'No return rows found.' }])]),
    ];

    return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Top" ss:WrapText="1"/><Font ss:FontName="Arial" ss:Size="10"/></Style>
  </Styles>
  ${worksheet('Issue', issueRows)}
  ${worksheet('Return', returnRows)}
</Workbook>`;
  };

  const buildExportHtml = () => `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; padding: 16px; }
          h1 { font-size: 16px; margin: 0 0 8px; }
          h2 { font-size: 13px; margin: 16px 0 8px; }
          p { font-size: 12px; margin: 0 0 12px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px; }
          th, td { border: 1px solid #000; padding: 6px; vertical-align: top; }
          th { background: #1d4ed8; color: #fff; text-transform: uppercase; font-size: 10px; }
          .num { text-align: right; white-space: nowrap; }
        </style>
      </head>
      <body>
        <h1>Projectwise Material Consumption Summary - ${escapeHtml(selectedProjectName)}</h1>
        <h2>Issue</h2>
        <table>
          <thead><tr><th>Issue Date</th><th>Firm</th><th>Issue To</th><th>Department</th><th>Item</th><th>Unit</th><th class="num">Qty</th></tr></thead>
          <tbody>
            ${issueLines.length ? issueLines.map((r) => `<tr><td>${formatDate(r.date)}</td><td>${escapeHtml(r.firm)}</td><td>${escapeHtml(r.issueTo)}</td><td>${escapeHtml(r.department)}</td><td>${escapeHtml(r.item)}</td><td>${escapeHtml(r.unit)}</td><td class="num">${r.qty}</td></tr>`).join('') : '<tr><td colspan="7">No issue rows found.</td></tr>'}
          </tbody>
        </table>
        <h2>Return</h2>
        <table>
          <thead><tr><th>Date</th><th>Firm</th><th>Department</th><th>Store Name</th><th>Received By</th><th>Item</th><th>Unit</th><th class="num">Qty</th><th>Remarks</th></tr></thead>
          <tbody>
            ${returnLines.length ? returnLines.map((r) => `<tr><td>${formatDate(r.date)}</td><td>${escapeHtml(r.firm)}</td><td>${escapeHtml(r.department)}</td><td>${escapeHtml(r.storeName)}</td><td>${escapeHtml(r.receivedBy)}</td><td>${escapeHtml(r.item)}</td><td>${escapeHtml(r.unit)}</td><td class="num">${r.qty}</td><td>${escapeHtml(r.remarks || '-')}</td></tr>`).join('') : '<tr><td colspan="9">No return rows found.</td></tr>'}
          </tbody>
        </table>
      </body>
    </html>
  `.trim();

  const handleDownloadExcel = () => {
    if (!selectedProjectId) return;
    const blob = new Blob([buildExcelWorkbookXml()], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedProjectName.replace(/[^a-z0-9]+/gi, '_') || 'project'}_summary.xls`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    if (!selectedProjectId) return;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.open();
    w.document.write(`<!doctype html>${buildExportHtml()}<script>window.onload = () => window.print();</script>`);
    w.document.close();
  };

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
        <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-3 flex-wrap">
          <div className="font-headline font-bold text-sm text-on-surface">Projectwise Material Consumption Summary</div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-[620px] max-w-[calc(100vw-180px)]">
              <SearchableSelect
                value={selectedProjectId}
                options={projectOptions}
                onChange={setSelectedProjectId}
                placeholder="Select Project..."
                allowClear
                controlClassName="w-full min-h-[46px] bg-surface-container-lowest border border-outline-variant rounded-lg pl-3 pr-14 py-2 text-base text-left text-on-surface-variant outline-none focus:border-outline-variant focus:ring-2 focus:ring-outline-variant/15 whitespace-normal break-words leading-snug"
              />
            </div>
            <button type="button" className="btn btn-sm h-[38px] px-3 disabled:opacity-50 disabled:cursor-not-allowed" onClick={handleDownloadExcel} disabled={!selectedProjectId} title="Download Excel">
              <FileSpreadsheet size={16} className="mr-1" />
              Excel
            </button>
            <button type="button" className="btn btn-sm h-[38px] px-3 disabled:opacity-50 disabled:cursor-not-allowed" onClick={handleDownloadPdf} disabled={!selectedProjectId} title="Download PDF">
              <Download size={16} className="mr-1" />
              PDF
            </button>
          </div>
        </div>

        {!selectedProjectId ? (
          <div className="px-4 py-10 text-center text-sm text-on-surface-variant">
            Select a project to view issue and return summary.
          </div>
        ) : (
          <div className="p-4 space-y-5">
            <section className="space-y-2">
              <div className="text-sm font-bold text-on-surface">Issue</div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-sm border-2 border-outline-variant border-collapse">
                  <thead>
                    <tr>
                      <th className={headerClass} style={headerStyle}>Issue Date</th>
                      <th className={headerClass} style={headerStyle}>Firm</th>
                      <th className={headerClass} style={headerStyle}>Issue To</th>
                      <th className={headerClass} style={headerStyle}>Department</th>
                      <th className={headerClass} style={headerStyle}>Item</th>
                      <th className={headerClass} style={headerStyle}>Unit</th>
                      <th className={`${headerClass} text-right`} style={headerStyle}>Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading || issueLines.length === 0 ? (
                      <tr><td colSpan={7} className={`${cellClass} text-center`}>{loading ? 'Loading...' : 'No issue rows found.'}</td></tr>
                    ) : issueLines.map((row) => (
                      <tr key={row.id}>
                        <td className={cellClass}>{formatDate(row.date)}</td>
                        <td className={cellClass}>{row.firm}</td>
                        <td className={cellClass}>{row.issueTo}</td>
                        <td className={cellClass}>{row.department}</td>
                        <td className={cellClass}>{row.item}</td>
                        <td className={cellClass}>{row.unit}</td>
                        <td className={`${cellClass} text-right font-semibold`}>{row.qty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-2">
              <div className="text-sm font-bold text-on-surface">Return</div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1120px] text-sm border-2 border-outline-variant border-collapse">
                  <thead>
                    <tr>
                      <th className={headerClass} style={headerStyle}>Date</th>
                      <th className={headerClass} style={headerStyle}>Firm</th>
                      <th className={headerClass} style={headerStyle}>Department</th>
                      <th className={headerClass} style={headerStyle}>Store Name</th>
                      <th className={headerClass} style={headerStyle}>Received By</th>
                      <th className={headerClass} style={headerStyle}>Item</th>
                      <th className={headerClass} style={headerStyle}>Unit</th>
                      <th className={`${headerClass} text-right`} style={headerStyle}>Qty</th>
                      <th className={headerClass} style={headerStyle}>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading || returnLines.length === 0 ? (
                      <tr><td colSpan={9} className={`${cellClass} text-center`}>{loading ? 'Loading...' : 'No return rows found.'}</td></tr>
                    ) : returnLines.map((row) => (
                      <tr key={row.id}>
                        <td className={cellClass}>{formatDate(row.date)}</td>
                        <td className={cellClass}>{row.firm}</td>
                        <td className={cellClass}>{row.department}</td>
                        <td className={cellClass}>{row.storeName}</td>
                        <td className={cellClass}>{row.receivedBy}</td>
                        <td className={cellClass}>{row.item}</td>
                        <td className={cellClass}>{row.unit}</td>
                        <td className={`${cellClass} text-right font-semibold`}>{row.qty}</td>
                        <td className={cellClass}>{row.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
