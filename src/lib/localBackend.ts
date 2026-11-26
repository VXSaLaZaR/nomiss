import { deliverLoginCode, deliverResetCode } from '@/lib/loginCodeMail';
import { PLAN_IDS, permissionsLocked, readPlan, subscribePlan, type PlanId } from '@/lib/plan';
import {
  claimWorkspaceCloud,
  decideJoinCloud,
  listJoinRequestsCloud,
  requestJoinCloud,
  watchJoinCloud,
  pullWorkspaceCloud,
  pushWorkspaceCloud,
  retireWorkspaceCloud,
  rotateWorkspaceCloud,
  type CloudSnapshot,
  type CloudWorkspaceRecord,
  type JoinRequestRow,
} from '@/lib/cloudWorkspace';

const DB_KEY = 'nomiss:local-db';
const SESSION_KEY = 'nomiss:local-session';
const OWNER_KEYS = 'nomiss:owner-cloud-keys';
const JOIN_KEY = 'nomiss:join-request';

const UNITS = new Set(['piece', 'case', 'kilogram']);
const ORDER_STATUSES = new Set(['ordered', 'received']);
const ACTIVITY_ACTIONS = new Set([
  'item_added',
  'item_removed',
  'item_quantity_changed',
  'list_shared',
  'order_placed',
  'order_received',
  'order_deleted',
  'order_returned',
  'return_added',
  'return_removed',
  'supplier_saved',
  'supplier_removed',
  'stock_saved',
  'stock_removed',
  'brand_saved',
  'brand_removed',
]);

interface LocalUser {
  id: string;
  email: string;
  passwordHash: string;
}

interface LocalSession {
  user: { id: string; email: string };
}

interface Photo {
  id: string;
  workspace_id: string;
  data: string;
}

interface StampedItem {
  id: string;
  workspace_id: string;
  name: string;
  quantity: number;
  unit: string;
  photo_id: string | null;
  created_at: string;
  last_actor: string | null;
  last_action: 'added' | 'quantity_changed' | null;
  last_action_at: string | null;
}

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  photo_id: string | null;
  created_at: string;
  returned_at: string | null;
}

interface OrderPackage {
  id: string;
  workspace_id: string;
  order_date: string;
  status: string;
  created_at: string;
  last_status_actor: string | null;
  last_status_at: string | null;
  items: OrderItem[];
}

interface Product {
  id: string;
  workspace_id: string;
  name: string;
  quantity: number;
  unit: string;
  barcode: string | null;
  photo_id: string | null;
  created_at: string;
}

interface Member {
  id: string;
  workspace_id: string;
  device_id: string;
  display_name: string;
  joined_at: string;
  last_seen_at: string;
}

interface Supplier {
  id: string;
  workspace_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
}

interface StockBrand {
  id: string;
  workspace_id: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
}

interface StockItem {
  id: string;
  workspace_id: string;
  name: string;
  quantity: number;
  unit: string;
  photo_id: string | null;
  created_at: string;
}

interface PurchaseLine {
  name: string;
  quantity: number;
  unit_price: number;
}

interface PurchaseRecord {
  id: string;
  workspace_id: string;
  file_name: string;
  created_at: string;
  lines: PurchaseLine[];
}

interface Activity {
  id: string;
  workspace_id: string;
  actor_name: string;
  device_id: string;
  action: string;
  subject: string | null;
  quantity: number | null;
  created_at: string;
}

interface Workspace {
  id: string;
  owner_id: string;
  invite_token: string;
  created_at: string;
  plan?: string;
  pin?: string;
}

const ACCESS_MODULES = ['products', 'suppliers', 'stocks', 'brands', 'purchases', 'list', 'returns', 'orders'] as const;
type AccessModule = (typeof ACCESS_MODULES)[number];

interface AccessGrant {
  workspace_id: string;
  member_id: string;
  view_only: boolean;
  modules: Record<AccessModule, boolean>;
}

interface PasswordReset {
  code: string;
  email: string;
  expires: number;
  verified: boolean;
}

interface PendingSignup {
  email: string;
  passwordHash: string;
  code: string;
  expires: number;
}

interface Database {
  users: LocalUser[];
  workspaces: Workspace[];
  photos: Photo[];
  items: StampedItem[];
  returns: StampedItem[];
  orders: OrderPackage[];
  products: Product[];
  members: Member[];
  suppliers: Supplier[];
  stocks: StockBrand[];
  stockItems: StockItem[];
  purchases: PurchaseRecord[];
  activity: Activity[];
  access: AccessGrant[];
  pendingSignups: PendingSignup[];
  passwordResets: PasswordReset[];
}

class LocalError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

type Listener = (event: string, session: LocalSession | null) => void;

function emptyDatabase(): Database {
  return {
    users: [],
    workspaces: [],
    photos: [],
    items: [],
    returns: [],
    orders: [],
    products: [],
    members: [],
    suppliers: [],
    stocks: [],
    stockItems: [],
    purchases: [],
    activity: [],
    access: [],
    pendingSignups: [],
    passwordResets: [],
  };
}

const DATABASE_LISTS = [
  'users',
  'workspaces',
  'photos',
  'items',
  'returns',
  'orders',
  'products',
  'members',
  'suppliers',
  'stocks',
  'stockItems',
  'purchases',
  'activity',
  'access',
  'pendingSignups',
  'passwordResets',
] as const;

function databaseFrom(raw: unknown): Database {
  const parsed = raw && typeof raw === 'object' ? (raw as Partial<Database>) : {};
  const database = { ...emptyDatabase(), ...parsed };
  for (const key of DATABASE_LISTS) {
    if (!Array.isArray(database[key])) database[key] = [];
  }
  database.passwordResets = [];
  database.pendingSignups = database.pendingSignups
    .filter((row) => typeof row?.email === 'string' && typeof row.passwordHash === 'string' && typeof row.expires === 'number' && row.expires > Date.now())
    .map((row) => ({ email: row.email, passwordHash: row.passwordHash, code: '', expires: row.expires }));
  return database;
}

function loadDatabase(): Database {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDatabase();
    return databaseFrom(JSON.parse(raw));
  } catch {
    return emptyDatabase();
  }
}

function unionById<T extends { id: string }>(remote: T[], local: T[]): T[] {
  const map = new Map<string, T>();
  for (const row of remote) if (row?.id) map.set(row.id, row);
  for (const row of local) if (row?.id) map.set(row.id, row);
  return [...map.values()];
}

function mergeDatabases(remoteRaw: unknown, local: Database): Database {
  const remote = databaseFrom(remoteRaw);
  const users = new Map<string, LocalUser>();
  for (const user of remote.users) if (user?.email) users.set(user.email, user);
  for (const user of local.users) if (user?.email) users.set(user.email, user);
  const access = new Map<string, AccessGrant>();
  for (const row of [...remote.access, ...local.access]) {
    if (row?.workspace_id && row.member_id) access.set(`${row.workspace_id}:${row.member_id}`, row);
  }
  return {
    ...emptyDatabase(),
    users: [...users.values()],
    workspaces: unionById(remote.workspaces, local.workspaces),
    photos: unionById(remote.photos, local.photos),
    items: unionById(remote.items, local.items),
    returns: unionById(remote.returns, local.returns),
    orders: unionById(remote.orders, local.orders),
    products: unionById(remote.products, local.products),
    members: unionById(remote.members, local.members),
    suppliers: unionById(remote.suppliers, local.suppliers),
    stocks: unionById(remote.stocks, local.stocks),
    stockItems: unionById(remote.stockItems, local.stockItems),
    purchases: unionById(remote.purchases, local.purchases),
    activity: unionById(remote.activity, local.activity),
    access: [...access.values()],
  };
}

function sameDatabase(left: Database, right: Database): boolean {
  const record = (rows: readonly object[]) =>
    [...rows]
      .map((row) => JSON.stringify(row))
      .sort()
      .join('\n');
  return (
    record(left.users) === record(right.users) &&
    record(left.workspaces) === record(right.workspaces) &&
    record(left.photos) === record(right.photos) &&
    record(left.items) === record(right.items) &&
    record(left.returns) === record(right.returns) &&
    record(left.orders) === record(right.orders) &&
    record(left.products) === record(right.products) &&
    record(left.members) === record(right.members) &&
    record(left.suppliers) === record(right.suppliers) &&
    record(left.stocks) === record(right.stocks) &&
    record(left.stockItems) === record(right.stockItems) &&
    record(left.purchases) === record(right.purchases) &&
    record(left.activity) === record(right.activity) &&
    record(left.access.map((row) => ({ ...row, id: `${row.workspace_id}:${row.member_id}` }))) ===
      record(right.access.map((row) => ({ ...row, id: `${row.workspace_id}:${row.member_id}` })))
  );
}

function asPlan(value: unknown): PlanId | null {
  return typeof value === 'string' && (PLAN_IDS as readonly string[]).includes(value) ? (value as PlanId) : null;
}

function loadSession(): LocalSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalSession;
    if (!parsed?.user?.id || !parsed.user.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

const PBKDF2_ITERATIONS = 600_000;
const UNKNOWN_PASSWORD_HASH = 'pbkdf2$600000$XfmDo/BbfBJ2Cg7ChDjTJQ==$aS3QuL+YKnD3nTzc+IoEj7iwk1ed/6TYLg0s0NeLVSs=';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function sameText(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

async function legacyPasswordHash(password: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function derivePasswordBits(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, key, 256);
  return bytesToBase64(new Uint8Array(bits));
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const digest = await derivePasswordBits(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${digest}`;
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  try {
    if (stored.startsWith('pbkdf2$')) {
      const [, iterationsText, saltText, digest] = stored.split('$');
      const iterations = Number(iterationsText);
      if (!saltText || !digest || !Number.isInteger(iterations) || iterations < 100_000 || iterations > 2_000_000) return false;
      const actual = await derivePasswordBits(password, base64ToBytes(saltText), iterations);
      return sameText(actual, digest);
    }
    return sameText(await legacyPasswordHash(password), stored);
  } catch {
    return false;
  }
}

function oneTimeCode(): string {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(value).padStart(6, '0');
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function inviteToken(): string {
  return `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, '');
}

function nullableText(value: unknown): string | null {
  const trimmed = text(value).trim();
  return trimmed ? trimmed : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function actorName(value: unknown): string {
  return text(value).trim().slice(0, 60);
}

function requireActor(value: unknown): string {
  const actor = actorName(value);
  if (!actor) throw new LocalError('invalid_actor');
  return actor;
}

function requirePurchaseLines(value: unknown): PurchaseLine[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 400) throw new LocalError('invalid_lines');
  return value.map((entry) => {
    if (!entry || typeof entry !== 'object') throw new LocalError('invalid_lines');
    const row = entry as Record<string, unknown>;
    const name = text(row.name).trim();
    const quantity = asNumber(row.quantity);
    const unitPrice = asNumber(row.unit_price);
    if (!name || name.length > 200) throw new LocalError('invalid_name');
    if (quantity === null || quantity <= 0 || quantity > 1000000) throw new LocalError('invalid_quantity');
    if (unitPrice === null || unitPrice < 0 || unitPrice > 100000000) throw new LocalError('invalid_price');
    return { name, quantity, unit_price: Math.round(unitPrice * 100) / 100 };
  });
}

function requireItemFields(name: unknown, quantity: unknown, unit: unknown): { name: string; quantity: number; unit: string } {
  const trimmed = text(name).trim();
  const amount = asNumber(quantity);
  const unitName = text(unit);
  if (!trimmed || trimmed.length > 200) throw new LocalError('invalid_name');
  if (amount === null || amount < 1 || amount > 100000) throw new LocalError('invalid_quantity');
  if (!UNITS.has(unitName)) throw new LocalError('invalid_unit');
  return { name: trimmed, quantity: amount, unit: unitName };
}

function publicItem(item: StampedItem) {
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    created_at: item.created_at,
    photo_id: item.photo_id,
    last_actor: item.last_actor,
    last_action: item.last_action,
    last_action_at: item.last_action_at,
  };
}

let importJoinedWorkspace: (remote: CloudWorkspaceRecord) => Promise<void> = async () => {
  throw new Error('invite_unavailable');
};

export function readInvitePin(token: string): string {
  try {
    const parsed = JSON.parse(localStorage.getItem(DB_KEY) || '') as { workspaces?: Array<{ invite_token?: string; pin?: string }> };
    const workspace = parsed.workspaces?.find((row) => row.invite_token === token);
    return typeof workspace?.pin === 'string' ? workspace.pin : '';
  } catch {
    return '';
  }
}

export function readPendingJoin(): string | null {
  try {
    const value = localStorage.getItem(JOIN_KEY);
    return value && value.trim() ? value : null;
  } catch {
    return null;
  }
}

export function clearPendingJoin() {
  try {
    localStorage.removeItem(JOIN_KEY);
  } catch {
    // The waiting state still ends in this open session.
  }
  window.dispatchEvent(new Event('nomiss-push-refresh'));
}

async function acceptApprovedJoin(requestId: string, deviceId: string): Promise<string> {
  const remote = await watchJoinCloud({ requestId, deviceId });
  if (remote.status !== 'approved' || !remote.accessKey || !remote.workspaceId || !remote.ownerId || !remote.snapshot) {
    throw new Error('invite_unavailable');
  }
  await importJoinedWorkspace({
    workspaceId: remote.workspaceId,
    ownerId: remote.ownerId,
    accessKey: remote.accessKey,
    pin: remote.pin || '',
    plan: remote.plan || 'free',
    revision: remote.revision || 0,
    snapshot: remote.snapshot,
  });
  clearPendingJoin();
  return remote.accessKey;
}

export async function requestEmployeeJoin(pin: string, name: string, deviceId: string): Promise<{ status: 'pending' | 'approved'; accessKey?: string; requestId: string }> {
  const result = await requestJoinCloud({ pin, name, deviceId });
  localStorage.setItem(JOIN_KEY, result.requestId);
  window.dispatchEvent(new Event('nomiss-push-refresh'));
  if (result.status === 'approved') {
    return { status: 'approved', requestId: result.requestId, accessKey: await acceptApprovedJoin(result.requestId, deviceId) };
  }
  return { status: 'pending', requestId: result.requestId };
}

export async function pollEmployeeJoin(deviceId: string): Promise<{ status: 'pending' | 'rejected' | 'approved' | 'none'; accessKey?: string }> {
  const requestId = readPendingJoin();
  if (!requestId) return { status: 'none' };
  const remote = await watchJoinCloud({ requestId, deviceId });
  if (remote.status === 'approved') {
    return { status: 'approved', accessKey: await acceptApprovedJoin(requestId, deviceId) };
  }
  if (remote.status === 'rejected') {
    clearPendingJoin();
    return { status: 'rejected' };
  }
  return { status: 'pending' };
}

let listPendingJoinsImpl: (token: string) => Promise<JoinRequestRow[]> = async () => [];
let decidePendingJoinImpl: (token: string, requestId: string, decision: 'approve' | 'reject') => Promise<void> = async () => {
  throw new Error('invite_unavailable');
};

export function listPendingJoins(token: string) {
  return listPendingJoinsImpl(token);
}

export function decidePendingJoin(token: string, requestId: string, decision: 'approve' | 'reject') {
  return decidePendingJoinImpl(token, requestId, decision);
}

export function createLocalClient() {
  let db = loadDatabase();
  let session = loadSession();
  let mutated = false;
  const cloudRevisions = new Map<string, number>();
  const listeners = new Set<Listener>();
  const loginCodes = new Map<string, { code: string; expires: number }>();
  const signupCodes = new Map<string, { code: string; expires: number }>();
  const resetCodes = new Map<string, { code: string; expires: number; verified: boolean }>();
  let chain: Promise<void> = Promise.resolve();

  const enqueue = (task: () => Promise<void>) => {
    const run = chain.then(task, task);
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };

  const writeLocal = () => {
    db.passwordResets = [];
    db.pendingSignups = db.pendingSignups.map((row) => ({ ...row, code: '' }));
    if (session) {
      const plan = readPlan();
      for (const workspace of db.workspaces) {
        if (workspace.owner_id === session.user.id) workspace.plan = plan;
      }
    }
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  };

  const SNAPSHOT_KEYS = ['photos', 'items', 'returns', 'orders', 'products', 'members', 'suppliers', 'stocks', 'stockItems', 'purchases', 'activity', 'access'] as const;

  const ownerKeyFor = (workspaceId: string) => {
    let map: Record<string, string> = {};
    try {
      const parsed = JSON.parse(localStorage.getItem(OWNER_KEYS) || '{}') as Record<string, unknown>;
      for (const [id, value] of Object.entries(parsed)) {
        if (typeof value === 'string') map[id] = value;
      }
    } catch {
      map = {};
    }
    if (map[workspaceId]) return map[workspaceId];
    const created = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, '');
    map[workspaceId] = created;
    localStorage.setItem(OWNER_KEYS, JSON.stringify(map));
    return created;
  };

  const ownedWorkspace = (token: string) => {
    if (!session) return undefined;
    return db.workspaces.find((row) => row.invite_token === token && row.owner_id === session?.user.id);
  };

  listPendingJoinsImpl = async (token) => {
    const workspace = ownedWorkspace(token);
    if (!workspace) return [];
    const result = await listJoinRequestsCloud({ workspaceId: workspace.id, ownerKey: ownerKeyFor(workspace.id) });
    return Array.isArray(result.requests) ? result.requests : [];
  };

  decidePendingJoinImpl = async (token, requestId, decision) => {
    const workspace = ownedWorkspace(token);
    if (!workspace) throw new Error('invite_unavailable');
    await decideJoinCloud({
      workspaceId: workspace.id,
      ownerKey: ownerKeyFor(workspace.id),
      requestId,
      decision,
    });
    await pullOne(workspace, false);
  };

  const snapshotOf = (workspaceId: string): CloudSnapshot => {
    const take = (rows: Array<{ workspace_id: string }>) => rows.filter((row) => row.workspace_id === workspaceId);
    const workspace = db.workspaces.find((row) => row.id === workspaceId);
    return {
      plan: workspace?.plan || readPlan(),
      photos: take(db.photos),
      items: take(db.items),
      returns: take(db.returns),
      orders: take(db.orders),
      products: take(db.products),
      members: take(db.members),
      suppliers: take(db.suppliers),
      stocks: take(db.stocks),
      stockItems: take(db.stockItems),
      purchases: take(db.purchases),
      activity: take(db.activity),
      access: take(db.access),
    };
  };

  const applySnapshot = (workspace: Workspace, snapshot: CloudSnapshot, revision: number) => {
    const source = snapshot && typeof snapshot === 'object' ? snapshot : ({} as CloudSnapshot);
    for (const key of SNAPSHOT_KEYS) {
      const rows = Array.isArray(source[key]) ? source[key] : [];
      const kept = (db[key] as Array<{ workspace_id: string }>).filter((row) => row.workspace_id !== workspace.id);
      const incoming = rows
        .filter((row): row is { workspace_id?: string } => !!row && typeof row === 'object')
        .map((row) => ({ ...row, workspace_id: workspace.id }));
      db[key] = [...kept, ...incoming] as never;
    }
    if (typeof source.plan === 'string') workspace.plan = source.plan;
    cloudRevisions.set(workspace.id, revision);
  };

  const pullOne = async (workspace: Workspace, strict: boolean) => {
    const remote = await pullWorkspaceCloud(workspace.invite_token);
    if (remote === 'missing') {
      if (strict) throw new LocalError('invalid_invite');
      return;
    }
    if (!remote) return;
    if (remote.revision === cloudRevisions.get(workspace.id)) return;
    applySnapshot(workspace, remote.snapshot, remote.revision);
    writeLocal();
  };

  const pushOne = async (workspace: Workspace) => {
    if (!workspace.pin || !/^[0-9a-f]{64}$/.test(workspace.invite_token)) return true;
    try {
      const result = await pushWorkspaceCloud({
        accessKey: workspace.invite_token,
        revision: cloudRevisions.get(workspace.id) ?? 0,
        snapshot: snapshotOf(workspace.id),
      });
      if (result.conflict) {
        if (result.snapshot) applySnapshot(workspace, result.snapshot, result.revision);
        else cloudRevisions.set(workspace.id, result.revision);
        writeLocal();
        return false;
      }
      cloudRevisions.set(workspace.id, result.revision);
      return true;
    } catch {
      return true;
    }
  };

  const pushAll = async () => {
    for (const workspace of db.workspaces) {
      const ok = await pushOne(workspace);
      if (!ok) return false;
    }
    return true;
  };

  subscribePlan(() => {
    void enqueue(async () => {
      writeLocal();
      await pushAll();
    });
  });

  const ensureOwnerCloud = async (workspace: Workspace) => {
    const claimed = await claimWorkspaceCloud({
      workspaceId: workspace.id,
      ownerId: workspace.owner_id,
      ownerKey: ownerKeyFor(workspace.id),
      plan: workspace.plan || readPlan(),
    });
    workspace.invite_token = claimed.accessKey;
    workspace.pin = claimed.pin;
    cloudRevisions.set(workspace.id, claimed.revision);
    if (!claimed.empty && claimed.snapshot) applySnapshot(workspace, claimed.snapshot, claimed.revision);
    writeLocal();
    if (claimed.empty) await pushOne(workspace);
  };

  const rotateOwnerCloud = async (workspace: Workspace) => {
    const rotated = await rotateWorkspaceCloud({
      workspaceId: workspace.id,
      ownerKey: ownerKeyFor(workspace.id),
    });
    workspace.invite_token = rotated.accessKey;
    workspace.pin = rotated.pin;
    cloudRevisions.set(workspace.id, rotated.revision);
    writeLocal();
  };

  const installJoined = async (remote: CloudWorkspaceRecord) => {
    let workspace = db.workspaces.find((row) => row.id === remote.workspaceId);
    if (!workspace) {
      workspace = {
        id: remote.workspaceId,
        owner_id: remote.ownerId,
        invite_token: remote.accessKey,
        pin: remote.pin,
        plan: remote.plan,
        created_at: new Date().toISOString(),
      };
      db.workspaces.push(workspace);
    } else {
      workspace.invite_token = remote.accessKey;
      workspace.pin = remote.pin;
      workspace.owner_id = remote.ownerId;
    }
    applySnapshot(workspace, remote.snapshot, remote.revision);
    writeLocal();
  };

  importJoinedWorkspace = (remote) => enqueue(() => installJoined(remote));

  const persist = () => {
    mutated = true;
    writeLocal();
  };
  writeLocal();
  mutated = false;

  const acceptPassword = async (user: LocalUser, password: string) => {
    const matches = await passwordMatches(password, user.passwordHash);
    if (!matches) return false;
    if (!user.passwordHash.startsWith('pbkdf2$')) {
      user.passwordHash = await hashPassword(password);
      persist();
    }
    return true;
  };

  const emit = (event: string) => {
    for (const listener of listeners) listener(event, session);
  };

  const setSession = (next: LocalSession | null, event: string) => {
    session = next;
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
    emit(event);
  };

  const workspaceForToken = (token: unknown) => {
    const value = text(token).trim();
    if (!value) throw new LocalError('invalid_invite');
    const workspace = db.workspaces.find((row) => row.invite_token === value);
    if (!workspace) throw new LocalError('invalid_invite');
    return workspace;
  };

  const ownerWorkspaceForToken = (token: unknown) => {
    if (!session) throw new LocalError('forbidden', '42501');
    const workspace = workspaceForToken(token);
    if (workspace.owner_id !== session.user.id) throw new LocalError('forbidden', '42501');
    return workspace;
  }

  const allModules = (): Record<AccessModule, boolean> => ({
    products: true,
    suppliers: true,
    stocks: true,
    brands: true,
    purchases: true,
    list: true,
    returns: true,
    orders: true,
  });

  const modulesFrom = (value: unknown): Record<AccessModule, boolean> => {
    const source = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
    const modules = allModules();
    for (const module of ACCESS_MODULES) modules[module] = source[module] !== false;
    return modules;
  };

  const grantFor = (workspaceId: string, memberId: string): AccessGrant => {
    const found = db.access.find((row) => row.workspace_id === workspaceId && row.member_id === memberId);
    if (!found) {
      const workspace = db.workspaces.find((row) => row.id === workspaceId);
      const plan = asPlan(workspace?.plan) ?? readPlan();
      return { workspace_id: workspaceId, member_id: memberId, view_only: permissionsLocked(plan), modules: allModules() };
    }
    return { ...found, view_only: found.view_only !== false, modules: modulesFrom(found.modules) };
  };

  const memberByDevice = (workspaceId: string, device: unknown) => {
    const deviceId = text(device);
    if (!deviceId) return undefined;
    return db.members.find((member) => member.workspace_id === workspaceId && member.device_id === deviceId);
  };

  const readableWorkspace = (token: unknown, _device: unknown, _module: AccessModule) => {
    if (session) {
      try {
        return ownerWorkspaceForToken(token);
      } catch {
        // A signed-in user who does not own this invite is checked as a member.
      }
    }
    return workspaceForToken(token);
  };

  const writableWorkspace = (token: unknown, device: unknown, module: AccessModule) => {
    if (session) {
      try {
        return ownerWorkspaceForToken(token);
      } catch {
        // Fall through when this session does not own the invite token.
      }
    }
    const workspace = workspaceForToken(token);
    const member = memberByDevice(workspace.id, device);
    if (!member) throw new LocalError('forbidden', '42501');
    const grant = grantFor(workspace.id, member.id);
    if (grant.view_only || !grant.modules[module]) throw new LocalError('forbidden', '42501');
    return workspace;
  };

  const publicGrant = (grant: AccessGrant) => ({
    member_id: grant.member_id,
    view_only: grant.view_only,
    modules: grant.modules,
  });;

  const savePhoto = (workspaceId: string, data: unknown): string | null => {
    if (data == null || data === '') return null;
    if (typeof data !== 'string' || !data.startsWith('data:image/')) throw new LocalError('invalid_photo');
    const photo: Photo = { id: crypto.randomUUID(), workspace_id: workspaceId, data };
    db.photos.push(photo);
    return photo.id;
  };

  const mergeMissingItem = (
    workspaceId: string,
    name: string,
    quantity: number,
    unit: string,
    photoId: string | null,
    mode: string,
  ) => {
    const existing = db.items
      .filter((item) => item.workspace_id === workspaceId && item.name.toLowerCase() === name.toLowerCase() && item.unit === unit)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))[0];

    if (!existing) {
      db.items.push({
        id: crypto.randomUUID(),
        workspace_id: workspaceId,
        name,
        quantity,
        unit,
        photo_id: photoId,
        created_at: new Date().toISOString(),
        last_actor: null,
        last_action: null,
        last_action_at: null,
      });
      return;
    }

    existing.quantity = mode === 'add' ? Math.min(existing.quantity + quantity, 100000) : quantity;
  };

  const call = (fn: string, args: Record<string, unknown>): unknown => {
    switch (fn) {
      case 'get_or_create_workspace': {
        if (!session) throw new LocalError('not_authenticated');
        let workspace = db.workspaces.find((row) => row.owner_id === session?.user.id);
        if (!workspace) {
          workspace = {
            id: crypto.randomUUID(),
            owner_id: session.user.id,
            invite_token: inviteToken(),
            created_at: new Date().toISOString(),
          };
          db.workspaces.push(workspace);
          persist();
        }
        return { id: workspace.id, invite_token: workspace.invite_token };
      }
      case 'rotate_invite_token': {
        if (!session) throw new LocalError('not_authenticated');
        const workspace = db.workspaces.find((row) => row.owner_id === session?.user.id);
        if (!workspace) throw new LocalError('workspace_not_found');
        return workspace.invite_token;
      }
      case 'workspace_list_items': {
        const workspace = workspaceForToken(args.p_token);
        return db.items
          .filter((item) => item.workspace_id === workspace.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(publicItem);
      }
      case 'workspace_add_item': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'list');
        const fields = requireItemFields(args.p_name, args.p_quantity, args.p_unit);
        const actor = requireActor(args.p_actor);
        const now = new Date().toISOString();
        const item: StampedItem = {
          id: crypto.randomUUID(),
          workspace_id: workspace.id,
          ...fields,
          photo_id: savePhoto(workspace.id, args.p_photo),
          created_at: now,
          last_actor: actor,
          last_action: 'added',
          last_action_at: now,
        };
        db.items.push(item);
        persist();
        return publicItem(item);
      }
      case 'workspace_set_item_quantity': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'list');
        const quantity = asNumber(args.p_quantity);
        const actor = requireActor(args.p_actor);
        if (quantity === null || quantity < 1 || quantity > 100000) throw new LocalError('invalid_quantity');
        const item = db.items.find((row) => row.id === args.p_item_id && row.workspace_id === workspace.id);
        if (!item) throw new LocalError('item_not_found');
        item.quantity = quantity;
        item.last_actor = actor;
        item.last_action = 'quantity_changed';
        item.last_action_at = new Date().toISOString();
        persist();
        return publicItem(item);
      }
      case 'workspace_delete_item': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'list');
        const index = db.items.findIndex((row) => row.id === args.p_item_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('item_not_found');
        db.items.splice(index, 1);
        persist();
        return null;
      }
      case 'workspace_photo': {
        const workspace = workspaceForToken(args.p_token);
        const photo = db.photos.find((row) => row.id === args.p_photo_id && row.workspace_id === workspace.id);
        if (!photo) throw new LocalError('photo_not_found');
        return photo.data;
      }
      case 'workspace_place_order': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'list');
        const orderDate = text(args.p_order_date);
        if (!orderDate) throw new LocalError('invalid_order_date');
        const moving = db.items.filter((item) => item.workspace_id === workspace.id);
        if (moving.length === 0) throw new LocalError('empty_list');
        const order: OrderPackage = {
          id: crypto.randomUUID(),
          workspace_id: workspace.id,
          order_date: orderDate,
          status: 'ordered',
          created_at: new Date().toISOString(),
          last_status_actor: null,
          last_status_at: null,
          items: moving.map((item) => ({
            id: crypto.randomUUID(),
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            photo_id: item.photo_id,
            created_at: item.created_at,
            returned_at: null,
          })),
        };
        db.items = db.items.filter((item) => item.workspace_id !== workspace.id);
        db.orders.push(order);
        persist();
        return order.id;
      }
      case 'workspace_list_orders': {
        const workspace = workspaceForToken(args.p_token);
        return db.orders
          .filter((order) => order.workspace_id === workspace.id)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map((order) => ({
            id: order.id,
            order_date: order.order_date,
            status: order.status,
            created_at: order.created_at,
            last_status_actor: order.last_status_actor,
            last_status_at: order.last_status_at,
            items: [...order.items]
              .sort((a, b) => a.created_at.localeCompare(b.created_at))
              .map((item) => ({
                id: item.id,
                name: item.name,
                quantity: item.quantity,
                unit: item.unit,
                photo_id: item.photo_id,
                returned_at: item.returned_at,
              })),
          }));
      }
      case 'workspace_set_order_status': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'orders');
        const status = text(args.p_status);
        const actor = requireActor(args.p_actor);
        if (!ORDER_STATUSES.has(status)) throw new LocalError('invalid_status');
        const order = db.orders.find((row) => row.id === args.p_order_id && row.workspace_id === workspace.id);
        if (!order) throw new LocalError('order_not_found');
        order.status = status;
        order.last_status_actor = actor;
        order.last_status_at = new Date().toISOString();
        persist();
        return null;
      }
      case 'workspace_delete_order': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'orders');
        const index = db.orders.findIndex((row) => row.id === args.p_order_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('order_not_found');
        db.orders.splice(index, 1);
        persist();
        return null;
      }
      case 'workspace_copy_order': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'orders');
        writableWorkspace(args.p_token, args.p_device, 'list');
        const mode = text(args.p_mode);
        if (mode !== 'add' && mode !== 'replace') throw new LocalError('invalid_mode');
        const order = db.orders.find((row) => row.id === args.p_order_id && row.workspace_id === workspace.id);
        if (!order) throw new LocalError('order_not_found');
        for (const item of [...order.items].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
          mergeMissingItem(workspace.id, item.name, item.quantity, item.unit, item.photo_id, mode);
        }
        persist();
        return order.items.length;
      }
      case 'workspace_return_items': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'orders');
        writableWorkspace(args.p_token, args.p_device, 'returns');
        const actor = requireActor(args.p_actor);
        const ids = Array.isArray(args.p_item_ids) ? args.p_item_ids.filter((id): id is string => typeof id === 'string') : [];
        if (ids.length === 0) throw new LocalError('nothing_selected');
        const order = db.orders.find((row) => row.id === args.p_order_id && row.workspace_id === workspace.id);
        if (!order) throw new LocalError('order_not_found');
        const selected = new Set(ids);
        let count = 0;
        const now = new Date().toISOString();
        for (const item of [...order.items].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
          if (!selected.has(item.id) || item.returned_at) continue;
          mergeMissingItem(workspace.id, item.name, item.quantity, item.unit, item.photo_id, 'add');
          const live = db.items.find(
            (row) => row.workspace_id === workspace.id && row.name.toLowerCase() === item.name.toLowerCase() && row.unit === item.unit,
          );
          if (live) {
            live.last_actor = actor;
            live.last_action = live.last_action ? 'quantity_changed' : 'added';
            live.last_action_at = now;
          }
          item.returned_at = now;
          count += 1;
        }
        if (count === 0) throw new LocalError('nothing_selected');
        persist();
        return count;
      }
      case 'workspace_submit_feedback': {
        workspaceForToken(args.p_token);
        const message = nullableText(args.p_message);
        if (!message && args.p_audio == null && args.p_photo == null) throw new LocalError('empty_feedback');
        return crypto.randomUUID();
      }
      case 'return_items_list': {
        const workspace = workspaceForToken(args.p_token);
        return db.returns
          .filter((item) => item.workspace_id === workspace.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(publicItem);
      }
      case 'return_items_add': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'returns');
        const fields = requireItemFields(args.p_name, args.p_quantity, args.p_unit);
        const actor = requireActor(args.p_actor);
        const now = new Date().toISOString();
        const item: StampedItem = {
          id: crypto.randomUUID(),
          workspace_id: workspace.id,
          ...fields,
          photo_id: savePhoto(workspace.id, args.p_photo),
          created_at: now,
          last_actor: actor,
          last_action: 'added',
          last_action_at: now,
        };
        db.returns.push(item);
        persist();
        return publicItem(item);
      }
      case 'return_items_delete': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'returns');
        const index = db.returns.findIndex((row) => row.id === args.p_item_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('item_not_found');
        db.returns.splice(index, 1);
        persist();
        return null;
      }
      case 'products_list': {
        const workspace = readableWorkspace(args.p_token, args.p_device, 'products');
        return db.products
          .filter((product) => product.workspace_id === workspace.id)
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
          .map(({ workspace_id: _workspaceId, ...product }) => product);
      }
      case 'products_save': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'products');
        const fields = requireItemFields(args.p_name, args.p_quantity, args.p_unit);
        const barcode = nullableText(args.p_barcode);
        if (barcode && barcode.length > 64) throw new LocalError('invalid_barcode');
        const photoArg = args.p_photo;
        if (photoArg != null && photoArg !== '' && (typeof photoArg !== 'string' || !photoArg.startsWith('data:image/'))) {
          throw new LocalError('invalid_photo');
        }
        const duplicate = db.products.find(
          (product) =>
            product.workspace_id === workspace.id &&
            product.id !== args.p_id &&
            barcode !== null &&
            product.barcode === barcode,
        );
        if (duplicate) throw new LocalError('duplicate_barcode', '23505');

        if (args.p_id == null) {
          const product: Product = {
            id: crypto.randomUUID(),
            workspace_id: workspace.id,
            name: fields.name,
            quantity: fields.quantity,
            unit: fields.unit,
            barcode,
            photo_id: savePhoto(workspace.id, photoArg),
            created_at: new Date().toISOString(),
          };
          db.products.push(product);
          persist();
          const { workspace_id: _workspaceId, ...publicProduct } = product;
          return publicProduct;
        }

        const product = db.products.find((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (!product) throw new LocalError('product_not_found');
        product.name = fields.name;
        product.quantity = fields.quantity;
        product.unit = fields.unit;
        product.barcode = barcode;
        if (photoArg === '') product.photo_id = null;
        else if (typeof photoArg === 'string' && photoArg !== '') product.photo_id = savePhoto(workspace.id, photoArg);
        persist();
        const { workspace_id: _workspaceId, ...publicProduct } = product;
        return publicProduct;
      }
      case 'products_delete': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'products');
        const index = db.products.findIndex((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('product_not_found');
        db.products.splice(index, 1);
        persist();
        return null;
      }
      case 'members_touch': {
        const workspace = workspaceForToken(args.p_token);
        const device = text(args.p_device);
        const name = text(args.p_name).trim();
        if (!device || device.length > 100) throw new LocalError('invalid_device');
        if (!name || name.length > 60) throw new LocalError('invalid_name');
        const now = new Date().toISOString();
        const existing = db.members.find((member) => member.workspace_id === workspace.id && member.device_id === device);
        if (!existing) return { removed: true };
        existing.display_name = name;
        existing.last_seen_at = now;
        persist();
        return null;
      }
      case 'members_remove': {
        const workspace = ownerWorkspaceForToken(args.p_token);
        const memberId = text(args.p_member_id);
        const index = db.members.findIndex((row) => row.id === memberId && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('member_not_found');
        db.members.splice(index, 1);
        db.access = db.access.filter((row) => !(row.workspace_id === workspace.id && row.member_id === memberId));
        persist();
        return null;
      }
      case 'access_list': {
        const workspace = ownerWorkspaceForToken(args.p_token);
        return db.members
          .filter((member) => member.workspace_id === workspace.id)
          .map((member) => publicGrant(grantFor(workspace.id, member.id)));
      }
      case 'access_save': {
        const workspace = ownerWorkspaceForToken(args.p_token);
        if (permissionsLocked(asPlan(workspace.plan) ?? readPlan())) throw new LocalError('plan_limit');
        const member = db.members.find((row) => row.id === args.p_member_id && row.workspace_id === workspace.id);
        if (!member) throw new LocalError('member_not_found');
        const next = {
          workspace_id: workspace.id,
          member_id: member.id,
          view_only: args.p_view_only !== false,
          modules: modulesFrom(args.p_modules),
        };
        const index = db.access.findIndex((row) => row.workspace_id === workspace.id && row.member_id === member.id);
        if (index >= 0) db.access[index] = next;
        else db.access.push(next);
        persist();
        return publicGrant(next);
      }
      case 'access_mine': {
        const workspace = workspaceForToken(args.p_token);
        const member = memberByDevice(workspace.id, args.p_device);
        if (!member) return { member_id: '', view_only: true, modules: allModules() };
        return publicGrant(grantFor(workspace.id, member.id));
      }
      case 'members_list': {
        const workspace = ownerWorkspaceForToken(args.p_token);
        return db.members
          .filter((member) => member.workspace_id === workspace.id)
          .sort((a, b) => a.joined_at.localeCompare(b.joined_at))
          .map(({ workspace_id: _workspaceId, ...member }) => member);
      }
      case 'suppliers_list': {
        const workspace = readableWorkspace(args.p_token, args.p_device, 'suppliers');
        return db.suppliers
          .filter((supplier) => supplier.workspace_id === workspace.id)
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
          .map(({ workspace_id: _workspaceId, ...supplier }) => supplier);
      }
      case 'suppliers_save': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'suppliers');
        const name = text(args.p_name).trim();
        const phone = nullableText(args.p_phone);
        const email = nullableText(args.p_email);
        const notes = nullableText(args.p_notes);
        if (!name || name.length > 200) throw new LocalError('invalid_name');
        if (phone && phone.length > 50) throw new LocalError('invalid_phone');
        if (email && (email.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) throw new LocalError('invalid_email');
        if (notes && notes.length > 1000) throw new LocalError('invalid_notes');
        if (args.p_id == null) {
          const supplier: Supplier = {
            id: crypto.randomUUID(),
            workspace_id: workspace.id,
            name,
            phone,
            email,
            notes,
            created_at: new Date().toISOString(),
          };
          db.suppliers.push(supplier);
          persist();
          const { workspace_id: _workspaceId, ...publicSupplier } = supplier;
          return publicSupplier;
        }
        const supplier = db.suppliers.find((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (!supplier) throw new LocalError('supplier_not_found');
        supplier.name = name;
        supplier.phone = phone;
        supplier.email = email;
        supplier.notes = notes;
        persist();
        const { workspace_id: _workspaceId, ...publicSupplier } = supplier;
        return publicSupplier;
      }
      case 'purchases_list': {
        const workspace = readableWorkspace(args.p_token, args.p_device, 'purchases');
        if (!Array.isArray(db.purchases)) db.purchases = [];
        return db.purchases
          .filter((row) => row.workspace_id === workspace.id)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map(({ workspace_id: _workspaceId, ...row }) => ({
            ...row,
            lines: Array.isArray(row.lines) ? row.lines : [],
          }));
      }
      case 'purchases_save': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'purchases');
        if (!Array.isArray(db.purchases)) db.purchases = [];
        const lines = requirePurchaseLines(args.p_lines);
        const fileName = text(args.p_file_name).trim().slice(0, 180) || 'fatura';
        const record: PurchaseRecord = {
          id: crypto.randomUUID(),
          workspace_id: workspace.id,
          file_name: fileName,
          created_at: new Date().toISOString(),
          lines,
        };
        db.purchases.push(record);
        persist();
        const { workspace_id: _workspaceId, ...publicRecord } = record;
        return publicRecord;
      }
      case 'purchases_delete': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'purchases');
        if (!Array.isArray(db.purchases)) db.purchases = [];
        const index = db.purchases.findIndex((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('purchase_not_found');
        db.purchases.splice(index, 1);
        persist();
        return null;
      }
      case 'stock_items_list': {
        const workspace = readableWorkspace(args.p_token, args.p_device, 'stocks');
        return db.stockItems
          .filter((item) => item.workspace_id === workspace.id)
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
          .map(({ workspace_id: _workspaceId, ...item }) => ({ ...item, photo_id: item.photo_id ?? null }));
      }
      case 'stock_items_save': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'stocks');
        const fields = requireItemFields(args.p_name, args.p_quantity, args.p_unit);
        const photoArg = args.p_photo;
        if (photoArg != null && photoArg !== '' && (typeof photoArg !== 'string' || !photoArg.startsWith('data:image/'))) {
          throw new LocalError('invalid_photo');
        }
        if (args.p_id == null) {
          const item: StockItem = {
            id: crypto.randomUUID(),
            workspace_id: workspace.id,
            ...fields,
            photo_id: savePhoto(workspace.id, photoArg),
            created_at: new Date().toISOString(),
          };
          db.stockItems.push(item);
          persist();
          const { workspace_id: _workspaceId, ...publicItem } = item;
          return publicItem;
        }
        const item = db.stockItems.find((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (!item) throw new LocalError('stock_not_found');
        item.name = fields.name;
        item.quantity = fields.quantity;
        item.unit = fields.unit;
        if (photoArg === '') item.photo_id = null;
        else if (typeof photoArg === 'string' && photoArg !== '') item.photo_id = savePhoto(workspace.id, photoArg);
        persist();
        const { workspace_id: _workspaceId, ...publicItem } = item;
        return { ...publicItem, photo_id: item.photo_id ?? null };
      }
      case 'stock_items_delete': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'stocks');
        const index = db.stockItems.findIndex((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('stock_not_found');
        db.stockItems.splice(index, 1);
        persist();
        return null;
      }
      case 'stocks_list': {
        const workspace = readableWorkspace(args.p_token, args.p_device, 'brands');
        return db.stocks
          .filter((brand) => brand.workspace_id === workspace.id)
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
          .map(({ workspace_id: _workspaceId, ...brand }) => brand);
      }
      case 'stocks_save': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'brands');
        const name = text(args.p_name).trim();
        const contact = nullableText(args.p_contact);
        const phone = nullableText(args.p_phone);
        const email = nullableText(args.p_email);
        if (!name || name.length > 200) throw new LocalError('invalid_name');
        if (contact && contact.length > 120) throw new LocalError('invalid_name');
        if (phone && phone.length > 50) throw new LocalError('invalid_phone');
        if (email && (email.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) throw new LocalError('invalid_email');
        if (args.p_id == null) {
          const brand: StockBrand = {
            id: crypto.randomUUID(),
            workspace_id: workspace.id,
            name,
            contact_name: contact,
            phone,
            email,
            created_at: new Date().toISOString(),
          };
          db.stocks.push(brand);
          persist();
          const { workspace_id: _workspaceId, ...publicBrand } = brand;
          return publicBrand;
        }
        const brand = db.stocks.find((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (!brand) throw new LocalError('stock_not_found');
        brand.name = name;
        brand.contact_name = contact;
        brand.phone = phone;
        brand.email = email;
        persist();
        const { workspace_id: _workspaceId, ...publicBrand } = brand;
        return publicBrand;
      }
      case 'stocks_delete': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'brands');
        const index = db.stocks.findIndex((row) => row.id === args.p_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('stock_not_found');
        db.stocks.splice(index, 1);
        persist();
        return null;
      }
      case 'suppliers_delete': {
        const workspace = writableWorkspace(args.p_token, args.p_device, 'suppliers');
        const index = db.suppliers.findIndex((row) => row.id === args.p_item_id && row.workspace_id === workspace.id);
        if (index < 0) throw new LocalError('supplier_not_found');
        db.suppliers.splice(index, 1);
        persist();
        return null;
      }
      case 'activity_add': {
        const workspace = workspaceForToken(args.p_token);
        const actor = text(args.p_actor).trim();
        const device = text(args.p_device);
        const action = text(args.p_action);
        const subject = nullableText(args.p_subject);
        if (!actor || actor.length > 60) throw new LocalError('invalid_actor');
        if (!device || device.length > 100) throw new LocalError('invalid_device');
        if (!ACTIVITY_ACTIONS.has(action)) throw new LocalError('invalid_action');
        if (subject && subject.length > 200) throw new LocalError('invalid_subject');
        const entry: Activity = {
          id: crypto.randomUUID(),
          workspace_id: workspace.id,
          actor_name: actor,
          device_id: device,
          action,
          subject,
          quantity: asNumber(args.p_quantity),
          created_at: new Date().toISOString(),
        };
        db.activity.push(entry);
        persist();
        const { workspace_id: _workspaceId, ...publicEntry } = entry;
        return publicEntry;
      }
      case 'activity_list': {
        const workspace = workspaceForToken(args.p_token);
        return db.activity
          .filter((entry) => entry.workspace_id === workspace.id)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, 100)
          .map(({ workspace_id: _workspaceId, ...entry }) => entry);
      }
      default:
        throw new LocalError('unknown_function');
    }
  };

  return {
    auth: {
      async getSession() {
        return { data: { session }, error: null };
      },
      onAuthStateChange(callback: Listener) {
        listeners.add(callback);
        callback('INITIAL_SESSION', session);
        return {
          data: {
            subscription: {
              unsubscribe: () => listeners.delete(callback),
            },
          },
        };
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        const normalized = email.trim().toLowerCase();
        const user = db.users.find((row) => row.email === normalized);
        if (!user) {
          await passwordMatches(password, UNKNOWN_PASSWORD_HASH);
          return { data: { session: null, user: null }, error: { message: 'Invalid login credentials' } };
        }
        if (!(await acceptPassword(user, password))) {
          return { data: { session: null, user: null }, error: { message: 'Invalid login credentials' } };
        }
        const next = { user: { id: user.id, email: user.email } };
        setSession(next, 'SIGNED_IN');
        return { data: { session: next, user: next.user }, error: null };
      },
      async beginEmailLogin({ email, password }: { email: string; password: string }) {
        const normalized = email.trim().toLowerCase();
        const user = db.users.find((row) => row.email === normalized);
        if (!user) {
          await passwordMatches(password, UNKNOWN_PASSWORD_HASH);
          return { data: null, error: { message: 'Invalid login credentials' } };
        }
        if (!(await acceptPassword(user, password))) return { data: null, error: { message: 'Invalid login credentials' } };
        const code = oneTimeCode();
        loginCodes.set(normalized, { code, expires: Date.now() + 5 * 60 * 1000 });
        try {
          await deliverLoginCode(normalized, code);
        } catch {
          loginCodes.delete(normalized);
          return { data: null, error: { message: 'email_failed' } };
        }
        return { data: { email: normalized }, error: null };
      },
      async finishEmailLogin({ email, code }: { email: string; code: string }) {
        const normalized = email.trim().toLowerCase();
        const entry = loginCodes.get(normalized);
        const user = db.users.find((row) => row.email === normalized);
        if (!entry || entry.expires < Date.now() || !user) {
          loginCodes.delete(normalized);
          return { data: { session: null, user: null }, error: { message: 'code_expired' } };
        }
        if (entry.code !== code.trim()) {
          return { data: { session: null, user: null }, error: { message: 'invalid_code' } };
        }
        loginCodes.delete(normalized);
        const next = { user: { id: user.id, email: user.email } };
        setSession(next, 'SIGNED_IN');
        return { data: { session: next, user: next.user }, error: null };
      },
      async beginEmailSignup({ email, password }: { email: string; password: string }) {
        const normalized = email.trim().toLowerCase();
        if (!normalized.includes('@') || password.length < 6) {
          return { data: null, error: { message: 'Signup failed' } };
        }
        if (db.users.some((row) => row.email === normalized)) {
          return { data: null, error: { message: 'User already registered' } };
        }
        const code = oneTimeCode();
        const expires = Date.now() + 5 * 60 * 1000;
        db.pendingSignups = db.pendingSignups.filter((row) => row.email !== normalized);
        db.pendingSignups.push({
          email: normalized,
          passwordHash: await hashPassword(password),
          code: '',
          expires,
        });
        signupCodes.set(normalized, { code, expires });
        persist();
        try {
          await deliverLoginCode(normalized, code);
        } catch {
          signupCodes.delete(normalized);
          db.pendingSignups = db.pendingSignups.filter((row) => row.email !== normalized);
          persist();
          return { data: null, error: { message: 'email_failed' } };
        }
        return { data: { email: normalized }, error: null };
      },
      async finishEmailSignup({ email, code }: { email: string; code: string }) {
        const normalized = email.trim().toLowerCase();
        const pending = db.pendingSignups.find((row) => row.email === normalized);
        const entry = signupCodes.get(normalized);
        if (!pending || !entry || pending.expires < Date.now() || entry.expires < Date.now()) {
          signupCodes.delete(normalized);
          db.pendingSignups = db.pendingSignups.filter((row) => row.email !== normalized);
          persist();
          return { data: { session: null, user: null }, error: { message: 'code_expired' } };
        }
        if (entry.code !== code.trim()) {
          return { data: { session: null, user: null }, error: { message: 'invalid_code' } };
        }
        if (db.users.some((row) => row.email === normalized)) {
          signupCodes.delete(normalized);
          db.pendingSignups = db.pendingSignups.filter((row) => row.email !== normalized);
          persist();
          return { data: { session: null, user: null }, error: { message: 'User already registered' } };
        }
        const user: LocalUser = { id: crypto.randomUUID(), email: normalized, passwordHash: pending.passwordHash };
        db.users.push(user);
        signupCodes.delete(normalized);
        db.pendingSignups = db.pendingSignups.filter((row) => row.email !== normalized);
        persist();
        const next = { user: { id: user.id, email: user.email } };
        setSession(next, 'SIGNED_IN');
        return { data: { session: next, user: next.user }, error: null };
      },
      async beginPasswordReset({ email }: { email: string }) {
        const normalized = email.trim().toLowerCase();
        const user = db.users.find((row) => row.email === normalized);
        if (!user) return { data: null, error: { message: 'account_missing' } };
        const code = oneTimeCode();
        const expires = Date.now() + 10 * 60 * 1000;
        resetCodes.set(normalized, { code, expires, verified: false });
        try {
          await deliverResetCode(normalized, code);
        } catch {
          resetCodes.delete(normalized);
          return { data: null, error: { message: 'email_failed' } };
        }
        return { data: { email: normalized }, error: null };
      },
      async verifyPasswordReset({ email, code }: { email: string; code: string }) {
        const normalized = email.trim().toLowerCase();
        const reset = resetCodes.get(normalized);
        if (!reset || reset.expires < Date.now()) {
          resetCodes.delete(normalized);
          return { data: null, error: { message: 'code_expired' } };
        }
        if (reset.code !== code.trim()) return { data: null, error: { message: 'invalid_code' } };
        reset.verified = true;
        return { data: { email: normalized }, error: null };
      },
      async completePasswordReset({ email, code, password }: { email: string; code: string; password: string }) {
        const normalized = email.trim().toLowerCase();
        const reset = resetCodes.get(normalized);
        if (!reset || reset.code !== code.trim() || !reset.verified || reset.expires < Date.now() || password.length < 6) {
          if (reset && reset.expires < Date.now()) resetCodes.delete(normalized);
          return { data: null, error: { message: 'reset_invalid' } };
        }
        const user = db.users.find((row) => row.email === normalized);
        if (!user) return { data: null, error: { message: 'reset_invalid' } };
        if (await passwordMatches(password, user.passwordHash)) {
          return { data: null, error: { message: 'password_reused' } };
        }
        user.passwordHash = await hashPassword(password);
        resetCodes.delete(normalized);
        persist();
        return { data: { email: user.email }, error: null };
      },
      async signUp({ email, password }: { email: string; password: string }) {
        const normalized = email.trim().toLowerCase();
        if (!normalized.includes('@') || password.length < 6) {
          return { data: { session: null, user: null }, error: { message: 'Signup failed' } };
        }
        if (db.users.some((row) => row.email === normalized)) {
          return { data: { session: null, user: null }, error: { message: 'User already registered' } };
        }
        const user: LocalUser = { id: crypto.randomUUID(), email: normalized, passwordHash: await hashPassword(password) };
        db.users.push(user);
        persist();
        const next = { user: { id: user.id, email: user.email } };
        setSession(next, 'SIGNED_IN');
        return { data: { session: next, user: next.user }, error: null };
      },
      async signOut() {
        setSession(null, 'SIGNED_OUT');
        return { error: null };
      },
      async deleteAccount({ password }: { password: string }) {
        if (!session) return { error: { message: 'not_authenticated' } };
        const userId = session.user.id;
        const email = session.user.email;
        const account = db.users.find((row) => row.id === userId && row.email === email);
        if (!account || !(await acceptPassword(account, password))) {
          return { error: { message: !account ? 'not_authenticated' : 'Invalid login credentials' } };
        }
        const workspaceIds = new Set(db.workspaces.filter((row) => row.owner_id === userId).map((row) => row.id));
        const keep = <T extends { workspace_id: string }>(rows: T[]) => rows.filter((row) => !workspaceIds.has(row.workspace_id));
        db.photos = keep(db.photos);
        db.items = keep(db.items);
        db.returns = keep(db.returns);
        db.orders = keep(db.orders);
        db.products = keep(db.products);
        db.members = keep(db.members);
        db.suppliers = keep(db.suppliers);
        db.stocks = keep(db.stocks);
        db.stockItems = keep(db.stockItems);
        db.purchases = keep(db.purchases);
        db.activity = keep(db.activity);
        db.access = keep(db.access);
        db.workspaces = db.workspaces.filter((row) => row.owner_id !== userId);
        db.users = db.users.filter((row) => row.id !== userId);
        db.pendingSignups = db.pendingSignups.filter((row) => row.email !== email);
        db.passwordResets = [];
        loginCodes.delete(email);
        signupCodes.delete(email);
        resetCodes.delete(email);
        for (const workspaceId of workspaceIds) {
          try {
            await retireWorkspaceCloud({ workspaceId, ownerKey: ownerKeyFor(workspaceId) });
          } catch {
            // The local account is still removed when the cloud workspace cannot be reached.
          }
        }
        persist();
        setSession(null, 'SIGNED_OUT');
        return { error: null };
      },
    },
    async rpc(fn: string, args: Record<string, unknown> = {}) {
      const failure: { error: LocalError | null } = { error: null };
      let data: unknown = null;
      const run = async () => {
        mutated = false;
        const token = typeof args.p_token === 'string' ? args.p_token : '';
        if (token) {
          const workspace = db.workspaces.find((row) => row.invite_token === token);
          if (workspace) await pullOne(workspace, true);
        }
        data = call(fn, args);
        if (fn === 'get_or_create_workspace' && data && typeof data === 'object' && 'id' in data) {
          const workspace = db.workspaces.find((row) => row.id === (data as { id?: string }).id);
          if (workspace) {
            try {
              await ensureOwnerCloud(workspace);
            } catch {
              // The owner can keep working locally until the cloud workspace is reachable.
            }
            data = { id: workspace.id, invite_token: workspace.invite_token, pin: workspace.pin ?? '' };
          }
        }
        if (fn === 'rotate_invite_token') {
          const workspace = db.workspaces.find((row) => row.owner_id === session?.user.id);
          if (!workspace) throw new LocalError('workspace_not_found');
          if (!workspace.pin) await ensureOwnerCloud(workspace);
          else await rotateOwnerCloud(workspace);
          data = workspace.invite_token;
        }
        if (mutated || fn === 'get_or_create_workspace' || fn === 'rotate_invite_token') {
          const pushed = await pushAll();
          if (!pushed && fn !== 'rotate_invite_token' && fn !== 'get_or_create_workspace') throw new LocalError('conflict');
        }
      };
      await enqueue(async () => {
        try {
          await run();
        } catch (error) {
          if (error instanceof LocalError && error.message === 'conflict') {
            try {
              await run();
              return;
            } catch (retryError) {
              failure.error = retryError instanceof LocalError ? retryError : new LocalError('request_failed');
              return;
            }
          }
          failure.error = error instanceof LocalError ? error : new LocalError('request_failed');
        }
      });
      if (failure.error) return { data: null, error: { message: failure.error.message, code: failure.error.code } };
      return { data, error: null };
    },
  };
}
