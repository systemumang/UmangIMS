export type Firm = {
	  id: string;
	  name: string;
	  sortName?: string | null;
	  cin?: string | null;
	  gstNumber?: string | null;
	  address?: string | null;
	  phone?: string | null;
	  logoUrl?: string | null;
	  termsConditions?: string | null;
	};
export type Store = { id: string; firmId: string; name: string; location?: string | null };
export type Supplier = {
  id: string;
  name: string;
  gstNumber?: string | null;
  gstType?: 'Intra-State' | 'Inter-State' | null;
  creditVoucherApplicable?: boolean;
  address?: string | null;
  phone?: string | null;
  bank?: string | null;
  accountNumber?: string | null;
  ifscCode?: string | null;
  mobile2?: string | null;
  email?: string | null;
  contactPerson?: string | null;
  contactPersonMobile?: string | null;
  city?: string | null;
  state?: string | null;
  paymentTerms?: string | null;
  defaultCreditDays?: number | null;
  isVendor?: boolean;
  catalogueLink?: string | null;
  msmeApplicable?: boolean;
  msmeCertificateUrl?: string | null;
};
export type Transporter = { id: string; name: string; phone?: string | null };
export type Customer = {
  id: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  categoryName?: string | null;
  subCategoryName?: string | null;
  city?: string | null;
  state?: string | null;
  contactPerson?: string | null;
  contactNumber?: string | null;
  emailId?: string | null;
};
export type Department = { id: string; name: string };
export type State = { id: string; name: string };
export type City = { id: string; state: string; name: string };
export type Project = {
  id: string;
  firmId: string;
  name: string;
  clientName?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: string | null;
};
export type Unit = { id: string; name: string };
export type Priority = { id: string; name: string };
export type ItemCategory = { id: string; name: string };
export type ItemName = {
  id: string;
  name: string;
  type?: 'Goods' | 'Services';
  unitId?: string | null;
  unitName?: string | null;
  itemCategoryId?: string | null;
  itemCategoryName?: string | null;
  specificationIds?: string[];
  catalogueLink?: string | null;
};
export type Specification = { id: string; name: string };
export type SpecificationValue = {
  id: string;
  specificationId: string;
  itemNameId?: string | null;
  itemName?: string | null;
  value: string;
  isActive: boolean;
  usageCount?: number;
  isUsed?: boolean;
};
export type User = {
  id: string;
  name: string;
  email?: string | null;
  // Backwards compatible field (historically used as "role")
  designation: string;
  loginId?: string;
  role?: string;
  isActive?: boolean;
  menuAccess?: string[];
  mobile?: string | null;
  poApprovalAmount?: number | null;
  hasPassword: boolean;
  passwordPlain?: string | null;
};

export type GstRate = { id: string; rate: number };

export type Item = {
  id: string;
  itemNameId: string;
  itemCode: string;
  itemName: string;
  specificationsJson: string;
  uniqueKey: string;
  description?: string | null;
  unit?: string | null;
  photo1?: string | null;
  photo2?: string | null;
  photo3?: string | null;
  photo4?: string | null;
  photo5?: string | null;
  itemLink?: string | null;
  videoLink?: string | null;
  reorderLevel?: number | null;
  rate?: number | null;
  openingStock?: number | null;
};

async function readJsonSafe<T>(res: Response): Promise<{ data: T | null; body: string }> {
  const body = await res.text();
  if (!body.trim()) return { data: null, body };
  try {
    return { data: JSON.parse(body) as T, body };
  } catch {
    return { data: null, body };
  }
}

async function requireOk<T>(res: Response, fallbackMessage: string): Promise<T> {
  const { data, body } = await readJsonSafe<T & { error?: string }>(res);
  if (!res.ok) {
    const serverMessage = (data as any)?.error;
    const error = new Error(serverMessage ? String(serverMessage) : `${fallbackMessage} (${res.status})`);
    const usageDetails = (data as any)?.usageDetails;
    if (Array.isArray(usageDetails)) {
      (error as any).usageDetails = usageDetails;
    }
    throw error;
  }
  if (data === null) {
    // Common in dev when the frontend server returns index.html (200) for /api/* because the backend isn't reachable.
    let hint = '';
    const text = body.trim().toLowerCase();
    if (text.startsWith('<!doctype') || text.startsWith('<html')) {
      hint = ' (API returned HTML; start the backend or check the API proxy)';
    } else if (!text) {
      hint = ' (empty response body)';
    } else {
      hint = ' (non-JSON response body)';
    }
    throw new Error(`${fallbackMessage} (${res.status})${hint}`);
  }
  return data as T;
}

async function fetchWithRetry(
  input: RequestInfo | URL,
  init: RequestInit & { signal?: AbortSignal },
  opts?: { retries?: number; baseDelayMs?: number }
): Promise<Response> {
  const retries = Math.max(0, Number(opts?.retries ?? 2));
  const baseDelayMs = Math.max(50, Number(opts?.baseDelayMs ?? 350));

  let last: Response | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(input, init);
    last = res;
    if (res.status !== 503) return res;
    if (attempt >= retries) return res;
    await new Promise<void>((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
  }
  return last ?? fetch(input, init);
}

export async function fetchFirms(signal?: AbortSignal): Promise<Firm[]> {
  const res = await fetchWithRetry('/api/masters/firms', { signal }, { retries: 3, baseDelayMs: 350 });
  const data = await requireOk<{ firms?: Firm[] }>(res, 'Failed to load firms');
  const rows = Array.isArray(data.firms) ? data.firms : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createFirm(input: {
	  name: string;
	  sortName?: string | null;
	  cin?: string | null;
	  gstNumber?: string | null;
	  address?: string | null;
	  phone?: string | null;
	  logoUrl?: string | null;
	  termsConditions?: string | null;
	  createdBy?: string;
	}) {
  const res = await fetch('/api/masters/firms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ firm?: Firm }>(res, 'Failed to create firm');
}

export async function updateFirm(
	  id: string,
	  input: {
	    name: string;
	    sortName?: string | null;
	    cin?: string | null;
	    gstNumber?: string | null;
	    address?: string | null;
	    phone?: string | null;
	    logoUrl?: string | null;
	    termsConditions?: string | null;
	    updatedBy?: string;
	  }
	) {
  const res = await fetch(`/api/masters/firms/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ firm?: Firm }>(res, 'Failed to update firm');
}

export async function deleteFirm(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/firms/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete firm');
}

export async function fetchStores(signal?: AbortSignal): Promise<Store[]> {
  // Bypass any stale CDN/browser entry. Stores are live master data and an
  // empty cached 200 response prevents the issuing-store selector from loading.
  const res = await fetch(`/api/masters/stores?_=${Date.now()}`, { signal, cache: 'no-store' });
  const data = await requireOk<{ stores?: Store[] }>(res, 'Failed to load stores');
  const rows = Array.isArray(data.stores) ? data.stores : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchUsers(
  arg?: AbortSignal | { signal?: AbortSignal; includeInactive?: boolean; includePasswordPlain?: boolean }
): Promise<User[]> {
  const signal = (arg as any)?.aborted !== undefined ? (arg as AbortSignal) : (arg as any)?.signal;
  const includeInactive = (arg as any)?.includeInactive === true;
  const includePasswordPlain = (arg as any)?.includePasswordPlain === true;
  const qs = new URLSearchParams();
  if (includeInactive) qs.set('includeInactive', '1');
  if (includePasswordPlain) qs.set('includePasswordPlain', '1');
  const url = `/api/masters/users${qs.toString() ? `?${qs.toString()}` : ''}`;
  const res = await fetch(url, { signal });
  const data = await requireOk<{ users?: User[] }>(res, 'Failed to load users');
  const rows = Array.isArray(data.users) ? data.users : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchDepartments(signal?: AbortSignal): Promise<Department[]> {
  const res = await fetch('/api/masters/departments', { signal });
  const data = await requireOk<{ departments?: Department[] }>(res, 'Failed to load departments');
  const rows = Array.isArray(data.departments) ? data.departments : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

// A project made in the Umang Signage app is named "26-27/54 - (Customer)". The older ones are "26/27 - 54 - (...)", which are other projects.
function signageProjectNo(name: string): number {
  const m = /^\s*(\d\d)-\d\d\/(\d+)/.exec(name);
  return m ? Number(m[1]) * 1_000_000 + Number(m[2]) : 0;
}

/** The order of projects in every list: those of the Umang Signage app first, the newest on top, then the others by name. */
export function compareProjectNames(a: string, b: string): number {
  return signageProjectNo(b) - signageProjectNo(a) || a.localeCompare(b);
}

export async function fetchProjects(signal?: AbortSignal): Promise<Project[]> {
  const res = await fetch('/api/masters/projects', { signal });
  const data = await requireOk<{ projects?: Project[] }>(res, 'Failed to load projects');
  const rows = Array.isArray(data.projects) ? data.projects : [];
  return rows.slice().sort((a, b) => compareProjectNames(a.name, b.name));
}

export async function createProject(input: {
  firmId: string;
  name: string;
  clientName?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: string | null;
  createdBy?: string;
}) {
  const res = await fetch('/api/masters/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ project?: Project }>(res, 'Failed to create project');
}

export async function updateProject(
  id: string,
  input: {
    firmId: string;
    name: string;
    clientName?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    status?: string | null;
    updatedBy?: string;
  }
) {
  const res = await fetch(`/api/masters/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ project?: Project }>(res, 'Failed to update project');
}

export async function deleteProject(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete project');
}

export async function createDepartment(input: { name: string; createdBy?: string }) {
  const res = await fetch('/api/masters/departments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ department?: Department }>(res, 'Failed to create department');
}

export async function updateDepartment(id: string, input: { name: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/departments/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ department?: Department }>(res, 'Failed to update department');
}

export async function deleteDepartment(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/departments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete department');
}

export async function createUser(input: {
  name: string;
  email: string;
  loginId: string;
  role: string;
  menuAccess?: string[];
  isActive?: boolean;
  password: string;
  mobile?: string;
  poApprovalAmount?: number | null;
  createdBy?: string;
}) {
  const res = await fetch('/api/masters/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ user?: User }>(res, 'Failed to create user');
}

export async function updateUser(
  id: string,
  input: {
    name: string;
    email: string;
    loginId: string;
    role: string;
    menuAccess?: string[];
    isActive?: boolean;
    password?: string;
    mobile?: string;
    poApprovalAmount?: number | null;
    updatedBy?: string;
  }
) {
  const res = await fetch(`/api/masters/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ user?: User }>(res, 'Failed to update user');
}

export async function deleteUser(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete user');
}

export async function createStore(input: { firmId: string; name: string; location?: string; createdBy?: string }) {
  const res = await fetch('/api/masters/stores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ store?: Store }>(res, 'Failed to create store');
}

export async function updateStore(id: string, input: { firmId: string; name: string; location?: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/stores/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ store?: Store }>(res, 'Failed to update store');
}

export async function deleteStore(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/stores/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete store');
}

export async function fetchCustomers(signal?: AbortSignal): Promise<Customer[]> {
  const res = await fetch('/api/masters/customers', { signal });
  const data = await requireOk<{ customers?: Customer[] }>(res, 'Failed to load customers');
  const rows = Array.isArray(data.customers) ? data.customers : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createCustomer(input: {
  name: string;
  phone?: string | null;
  address?: string | null;
  categoryName?: string | null;
  subCategoryName?: string | null;
  city?: string | null;
  state?: string | null;
  contactPerson?: string | null;
  contactNumber?: string | null;
  emailId?: string | null;
  createdBy?: string;
}) {
  const res = await fetch('/api/masters/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ customer?: Customer }>(res, 'Failed to create customer');
}

export async function updateCustomer(
  id: string,
  input: {
    name: string;
    phone?: string | null;
    address?: string | null;
    categoryName?: string | null;
    subCategoryName?: string | null;
    city?: string | null;
    state?: string | null;
    contactPerson?: string | null;
    contactNumber?: string | null;
    emailId?: string | null;
    updatedBy?: string;
  }
) {
  const res = await fetch(`/api/masters/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ customer?: Customer }>(res, 'Failed to update customer');
}

export async function deleteCustomer(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/customers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete customer');
}

export async function fetchGstRates(signal?: AbortSignal): Promise<GstRate[]> {
  const res = await fetch('/api/masters/gst-rates', { signal });
  const data = await requireOk<{ gstRates?: GstRate[] }>(res, 'Failed to load GST rates');
  const rows = Array.isArray(data.gstRates) ? data.gstRates : [];
  return rows.slice().sort((a, b) => (a.rate || 0) - (b.rate || 0));
}

export async function createGstRate(input: { rate: number; createdBy?: string }) {
  const res = await fetch('/api/masters/gst-rates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ gstRate?: GstRate }>(res, 'Failed to create GST rate');
}

export async function updateGstRate(id: string, input: { rate: number; updatedBy?: string }) {
  const res = await fetch(`/api/masters/gst-rates/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ gstRate?: GstRate }>(res, 'Failed to update GST rate');
}

export async function deleteGstRate(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/gst-rates/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete GST rate');
}

export async function fetchStates(signal?: AbortSignal): Promise<State[]> {
  const res = await fetch('/api/masters/states', { signal });
  const data = await requireOk<{ states?: State[] }>(res, 'Failed to load states');
  const rows = Array.isArray(data.states) ? data.states : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createState(input: { name: string; createdBy?: string }) {
  const res = await fetch('/api/masters/states', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ state?: State }>(res, 'Failed to create state');
}

export async function updateState(id: string, input: { name: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/states/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ state?: State }>(res, 'Failed to update state');
}

export async function deleteState(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/states/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete state');
}

export async function fetchCities(arg?: AbortSignal | { signal?: AbortSignal; state?: string }): Promise<City[]> {
  const signal = (arg as any)?.aborted !== undefined ? (arg as AbortSignal) : (arg as any)?.signal;
  const state = (arg as any)?.state ? String((arg as any).state) : '';
  const qs = new URLSearchParams();
  if (state) qs.set('state', state);
  const res = await fetch(`/api/masters/cities${qs.toString() ? `?${qs.toString()}` : ''}`, { signal });
  const data = await requireOk<{ cities?: City[] }>(res, 'Failed to load cities');
  const rows = Array.isArray(data.cities) ? data.cities : [];
  return rows.slice().sort((a, b) => (a.state || '').localeCompare(b.state || '') || a.name.localeCompare(b.name));
}

export async function createCity(input: { state: string; name: string; createdBy?: string }) {
  const res = await fetch('/api/masters/cities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ city?: City }>(res, 'Failed to create city');
}

export async function updateCity(id: string, input: { state: string; name: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/cities/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ city?: City }>(res, 'Failed to update city');
}

export async function deleteCity(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/cities/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete city');
}

export async function fetchSuppliers(signal?: AbortSignal): Promise<Supplier[]> {
  const res = await fetch('/api/masters/suppliers', { signal });
  const data = await requireOk<{ suppliers?: Supplier[] }>(res, 'Failed to load suppliers');
  const rows = Array.isArray(data.suppliers) ? data.suppliers : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createSupplier(input: {
  name: string;
  gstNumber?: string;
  gstType?: 'Intra-State' | 'Inter-State';
  creditVoucherApplicable?: boolean;
  address?: string;
  phone?: string;
  bank?: string;
  accountNumber?: string;
  ifscCode?: string;
  mobile2?: string;
  email?: string;
  contactPerson?: string;
  contactPersonMobile?: string;
  city?: string;
  state?: string;
  paymentTerms?: string;
  defaultCreditDays?: number;
  isVendor?: boolean;
  catalogueLink?: string;
  msmeApplicable?: boolean;
  msmeCertificateUrl?: string;
  createdBy?: string;
}) {
  const res = await fetch('/api/masters/suppliers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ supplier?: Supplier }>(res, 'Failed to create supplier');
}

export async function updateSupplier(
  id: string,
  input: {
    name: string;
    gstNumber?: string;
    gstType?: 'Intra-State' | 'Inter-State';
    creditVoucherApplicable?: boolean;
    address?: string;
    phone?: string;
    bank?: string;
    accountNumber?: string;
    ifscCode?: string;
    mobile2?: string;
    email?: string;
    contactPerson?: string;
    contactPersonMobile?: string;
    city?: string;
    state?: string;
    paymentTerms?: string;
    defaultCreditDays?: number;
    isVendor?: boolean;
    catalogueLink?: string;
    msmeApplicable?: boolean;
    msmeCertificateUrl?: string;
    updatedBy?: string;
  }
) {
  const res = await fetch(`/api/masters/suppliers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ supplier?: Supplier }>(res, 'Failed to update supplier');
}

export async function deleteSupplier(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/suppliers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete supplier');
}

export async function fetchTransporters(signal?: AbortSignal): Promise<Transporter[]> {
  const res = await fetch('/api/masters/transporters', { signal });
  const data = await requireOk<{ transporters?: Transporter[] }>(res, 'Failed to load transporters');
  const rows = Array.isArray(data.transporters) ? data.transporters : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createTransporter(input: { name: string; phone?: string; createdBy?: string }) {
  const res = await fetch('/api/masters/transporters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ transporter?: Transporter }>(res, 'Failed to create transporter');
}

export async function updateTransporter(id: string, input: { name: string; phone?: string | null; updatedBy?: string }) {
  const res = await fetch(`/api/masters/transporters/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ transporter?: Transporter }>(res, 'Failed to update transporter');
}

export async function deleteTransporter(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/transporters/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete transporter');
}

export type Vehicle = { id: string; vehicleNo: string };

export async function fetchVehicles(signal?: AbortSignal): Promise<Vehicle[]> {
  const res = await fetch('/api/masters/vehicles', { signal });
  const data = await requireOk<{ vehicles?: Vehicle[] }>(res, 'Failed to load vehicles');
  return Array.isArray(data.vehicles) ? data.vehicles.slice().sort((a, b) => a.vehicleNo.localeCompare(b.vehicleNo)) : [];
}

export async function createVehicle(input: { vehicleNo: string; createdBy?: string }) {
  const res = await fetch('/api/masters/vehicles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  return requireOk<{ vehicle?: Vehicle }>(res, 'Failed to create vehicle');
}

export async function updateVehicle(id: string, input: { vehicleNo: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/vehicles/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  return requireOk<{ vehicle?: Vehicle }>(res, 'Failed to update vehicle');
}

export async function deleteVehicle(id: string) {
  const res = await fetch(`/api/masters/vehicles/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' } });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete vehicle');
}

export async function fetchItemNames(signal?: AbortSignal): Promise<ItemName[]> {
  const res = await fetch('/api/masters/item-names', { signal });
  const data = await requireOk<{ itemNames?: ItemName[] }>(res, 'Failed to load item names');
  const rows = Array.isArray(data.itemNames) ? data.itemNames : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchUnits(signal?: AbortSignal): Promise<Unit[]> {
  const res = await fetch('/api/masters/units', { signal });
  const data = await requireOk<{ units?: Unit[] }>(res, 'Failed to load units');
  const rows = Array.isArray(data.units) ? data.units : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createUnit(input: { name: string; createdBy?: string }) {
  const res = await fetch('/api/masters/units', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ unit?: Unit }>(res, 'Failed to create unit');
}

export async function fetchPriorities(signal?: AbortSignal): Promise<Priority[]> {
  const res = await fetch('/api/masters/priorities', { signal });
  const data = await requireOk<{ priorities?: Priority[] }>(res, 'Failed to load priorities');
  const rows = Array.isArray(data.priorities) ? data.priorities : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createPriority(input: { name: string; createdBy?: string }) {
  const res = await fetch('/api/masters/priorities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ priority?: Priority }>(res, 'Failed to create priority');
}

export async function updatePriority(id: string, input: { name: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/priorities/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ priority?: Priority }>(res, 'Failed to update priority');
}

export async function deletePriority(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/priorities/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete priority');
}

export async function updateUnit(id: string, input: { name: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/units/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ unit?: Unit }>(res, 'Failed to update unit');
}

export async function deleteUnit(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/units/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete unit');
}

export async function fetchItemCategories(signal?: AbortSignal): Promise<ItemCategory[]> {
  const res = await fetch('/api/masters/item-categories', { signal });
  const data = await requireOk<{ itemCategories?: ItemCategory[] }>(res, 'Failed to load item categories');
  const rows = Array.isArray(data.itemCategories) ? data.itemCategories : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createItemCategory(input: { name: string; createdBy?: string }) {
  const res = await fetch('/api/masters/item-categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ itemCategory?: ItemCategory }>(res, 'Failed to create item category');
}

export async function updateItemCategory(id: string, input: { name: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/item-categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ itemCategory?: ItemCategory }>(res, 'Failed to update item category');
}

export async function deleteItemCategory(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/item-categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete item category');
}

export async function createItemName(input: {
  name: string;
  type?: 'Goods' | 'Services';
  unitId?: string | null;
  itemCategoryId?: string | null;
  specificationIds?: string[];
  catalogueLink?: string | null;
  createdBy?: string;
}) {
  const res = await fetch('/api/masters/item-names', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ itemName?: ItemName }>(res, 'Failed to create item name');
}

export async function updateItemName(
  id: string,
  input: {
    name: string;
    type?: 'Goods' | 'Services';
    unitId?: string | null;
    itemCategoryId?: string | null;
    specificationIds?: string[];
    catalogueLink?: string | null;
    updatedBy?: string;
  }
) {
  const res = await fetch(`/api/masters/item-names/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ itemName?: ItemName }>(res, 'Failed to update item name');
}

export async function deleteItemName(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/item-names/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete item name');
}

export async function fetchSpecifications(signal?: AbortSignal): Promise<Specification[]> {
  const res = await fetch('/api/masters/specifications', { signal });
  const data = await requireOk<{ specifications?: Specification[] }>(res, 'Failed to load specifications');
  const rows = Array.isArray(data.specifications) ? data.specifications : [];
  return rows.slice().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createSpecification(input: { name: string; createdBy?: string }) {
  const res = await fetch('/api/masters/specifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ specification?: Specification }>(res, 'Failed to create specification');
}

export async function updateSpecification(id: string, input: { name: string; updatedBy?: string }) {
  const res = await fetch(`/api/masters/specifications/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ specification?: Specification }>(res, 'Failed to update specification');
}

export async function deleteSpecification(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/specifications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete specification');
}

export async function fetchSpecificationValues(
  specificationId?: string,
  arg?: AbortSignal | { signal?: AbortSignal; itemNameId?: string }
): Promise<SpecificationValue[]> {
  const signal = (arg as any)?.aborted !== undefined ? (arg as AbortSignal) : (arg as any)?.signal;
  const itemNameId = (arg as any)?.itemNameId ? String((arg as any).itemNameId) : '';
  const qs = new URLSearchParams();
  if (specificationId) qs.set('specificationId', String(specificationId));
  if (itemNameId) qs.set('itemNameId', itemNameId);
  const res = await fetch(`/api/masters/specification-values?${qs.toString()}`, { signal });
  const data = await requireOk<{ specificationValues?: SpecificationValue[] }>(res, 'Failed to load specification values');
  return Array.isArray(data.specificationValues) ? data.specificationValues : [];
}

export async function createSpecificationValue(input: { specificationId: string; itemNameId?: string | null; value: string; createdBy?: string }) {
  const res = await fetch('/api/masters/specification-values', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ specificationValue?: SpecificationValue }>(res, 'Failed to create specification value');
}

export async function updateSpecificationValue(
  id: string,
  input: { specificationId: string; itemNameId?: string | null; value: string; updatedBy?: string }
) {
  const res = await fetch(`/api/masters/specification-values/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ specificationValue?: SpecificationValue }>(res, 'Failed to update specification value');
}

export async function deleteSpecificationValue(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/specification-values/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete specification value');
}

export async function fetchItems(signal?: AbortSignal): Promise<Item[]> {
  const res = await fetch('/api/masters/items', { signal });
  const data = await requireOk<{ items?: Item[] }>(res, 'Failed to load items');
  return Array.isArray(data.items) ? data.items : [];
}

export async function createItem(input: {
  itemNameId: string;
  unit?: string;
  description?: string;
  photo1?: string | null;
  photo2?: string | null;
  photo3?: string | null;
  photo4?: string | null;
  photo5?: string | null;
  itemLink?: string | null;
  videoLink?: string | null;
  reorderLevel?: number | null;
  rate?: number | null;
  openingStock?: number | null;
  storeOpeningBalances?: Array<{ storeName: string; quantity: number }>;
  specs: Array<{ specificationId: string; value: string }>;
  createdBy?: string;
}) {
  const res = await fetch('/api/masters/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ item?: Item }>(res, 'Failed to create item');
}

export async function updateItem(
  id: string,
  input: {
    itemNameId: string;
    unit?: string;
    description?: string;
    photo1?: string | null;
    photo2?: string | null;
    photo3?: string | null;
    photo4?: string | null;
    photo5?: string | null;
    itemLink?: string | null;
    videoLink?: string | null;
    reorderLevel?: number | null;
    rate?: number | null;
    openingStock?: number | null;
    storeOpeningBalances?: Array<{ storeName: string; quantity: number }>;
    specs: Array<{ specificationId: string; value: string }>;
    updatedBy?: string;
  }
) {
  const res = await fetch(`/api/masters/items/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return requireOk<{ item?: Item }>(res, 'Failed to update item');
}

export async function deleteItem(id: string, input?: { deletedBy?: string }) {
  const res = await fetch(`/api/masters/items/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
  return requireOk<{ ok: boolean }>(res, 'Failed to delete item');
}

export async function saveExcelSnapshot() {
  throw new Error('Excel snapshot is no longer supported.');
}

export async function saveMastersExcelSnapshot() {
  throw new Error('Masters Excel snapshot is no longer supported.');
}
