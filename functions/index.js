const crypto = require('node:crypto');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();

const SCOPE = /^[0-9a-f]{64}$/;

function clip(value, max) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max);
}

exports.pushProductNotice = onDocumentCreated('pushEvents/{id}', async (event) => {
  const data = event.data?.data();
  if (!data || typeof data.scopeId !== 'string' || !SCOPE.test(data.scopeId)) return;
  const title = clip(data.title, 80);
  const body = clip(data.body, 240);
  const senderId = clip(data.senderId, 80);
  if (!title || !senderId) return;

  const tokens = await getFirestore().collection('pushTokens').where('scopeId', '==', data.scopeId).limit(100).get();
  const targets = tokens.docs
    .map((row) => ({ token: row.get('token'), deviceId: row.get('deviceId') }))
    .filter((row) => typeof row.token === 'string' && row.token && row.deviceId !== senderId)
    .map((row) => row.token);
  if (targets.length === 0) return;
  await getMessaging().sendEachForMulticast({
    tokens: targets,
    notification: { title, body },
    data: { senderId, title, body },
    android: { priority: 'high', notification: { icon: 'ic_stat_nomiss', color: '#38BDF8' } },
    webpush: { fcmOptions: { link: '/' } },
  });
});

const CALL = { region: 'us-central1', invoker: 'public', cors: true };
const PIN_WINDOW_MS = 15 * 60 * 1000;
const PIN_ATTEMPT_LIMIT = 8;
const PLANS = new Set(['free', 'entry', 'mid', 'premium', 'team12', 'team25']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SECRET = /^[0-9a-f]{64}$/;
const SNAPSHOT_KEYS = ['photos', 'items', 'returns', 'orders', 'products', 'members', 'suppliers', 'stocks', 'stockItems', 'purchases', 'activity', 'access'];

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function randomSecret() {
  return crypto.randomBytes(32).toString('hex');
}

function randomPin() {
  return crypto.randomInt(0, 1_000_000_0000).toString().padStart(10, '0');
}

function requireSecret(value, name) {
  if (typeof value !== 'string' || !SECRET.test(value)) {
    throw new HttpsError('invalid-argument', name);
  }
  return value;
}

function requireUuid(value, name) {
  if (typeof value !== 'string' || !UUID.test(value)) {
    throw new HttpsError('invalid-argument', name);
  }
  return value;
}

function emptySnapshot() {
  return {
    plan: 'free',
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
  };
}

function cleanSnapshot(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpsError('invalid-argument', 'snapshot');
  }
  const source = value;
  const snapshot = emptySnapshot();
  snapshot.plan = PLANS.has(source.plan) ? source.plan : 'free';
  for (const key of SNAPSHOT_KEYS) {
    const rows = source[key];
    if (rows == null) continue;
    if (!Array.isArray(rows) || rows.length > 2000) throw new HttpsError('invalid-argument', key);
    snapshot[key] = rows.filter((row) => row && typeof row === 'object' && !Array.isArray(row)).slice(0, key === 'photos' ? 40 : 2000);
  }
  for (const photo of snapshot.photos) {
    if (typeof photo.data === 'string' && photo.data.length > 700_000) delete photo.data;
  }
  return snapshot;
}

async function readSnapshot(workspaceRef) {
  const state = await workspaceRef.collection('state').doc('current').get();
  const stored = state.exists ? state.get('snapshot') : null;
  const snapshot = stored && typeof stored === 'object' ? { ...emptySnapshot(), ...stored } : emptySnapshot();
  const photos = await workspaceRef.collection('photos').limit(40).get();
  snapshot.photos = photos.docs.map((doc) => ({
    id: doc.id,
    workspace_id: doc.get('workspace_id') || '',
    data: doc.get('data') || '',
  }));
  return { snapshot, empty: !state.exists };
}

async function writeSnapshot(workspaceRef, snapshot) {
  const photos = Array.isArray(snapshot.photos) ? snapshot.photos : [];
  const rest = { ...snapshot, photos: photos.map((photo) => ({ id: photo.id || '', workspace_id: photo.workspace_id || '' })) };
  await workspaceRef.collection('state').doc('current').set({ snapshot: rest, updatedAt: Date.now() });
  const existing = await workspaceRef.collection('photos').get();
  const keep = new Set(photos.map((photo) => photo.id).filter((id) => typeof id === 'string' && id));
  const batch = getFirestore().batch();
  for (const doc of existing.docs) {
    if (!keep.has(doc.id)) batch.delete(doc.ref);
  }
  for (const photo of photos) {
    if (typeof photo.id !== 'string' || !photo.id || typeof photo.data !== 'string' || !photo.data.startsWith('data:image/')) continue;
    batch.set(workspaceRef.collection('photos').doc(photo.id), {
      data: photo.data,
      workspace_id: typeof photo.workspace_id === 'string' ? photo.workspace_id : '',
    });
  }
  await batch.commit();
}

async function workspaceByAccessKey(accessKey) {
  const lookup = await getFirestore().collection('accessKeys').doc(sha256(accessKey)).get();
  if (!lookup.exists) return null;
  const workspaceId = lookup.get('workspaceId');
  if (typeof workspaceId !== 'string') return null;
  const ref = getFirestore().collection('workspaces').doc(workspaceId);
  const workspace = await ref.get();
  if (!workspace.exists || workspace.get('accessKeyHash') !== sha256(accessKey)) return null;
  return { ref, workspace };
}

async function guardPinAttempts(request) {
  const ip = request.rawRequest?.ip || request.rawRequest?.headers?.['x-forwarded-for'] || 'unknown';
  const ref = getFirestore().collection('pinAttempts').doc(sha256(String(ip).slice(0, 200)));
  const now = Date.now();
  const snap = await ref.get();
  const start = snap.exists && typeof snap.get('start') === 'number' && now - snap.get('start') < PIN_WINDOW_MS ? snap.get('start') : now;
  const count = start === snap.get('start') ? Number(snap.get('count') || 0) + 1 : 1;
  if (count > PIN_ATTEMPT_LIMIT) throw new HttpsError('resource-exhausted', 'rate');
  await ref.set({ count, start });
}

exports.claimWorkspace = onCall(CALL, async (request) => {
  const workspaceId = requireUuid(request.data?.workspaceId, 'workspaceId');
  const ownerId = requireUuid(request.data?.ownerId, 'ownerId');
  const ownerKey = requireSecret(request.data?.ownerKey, 'ownerKey');
  const plan = PLANS.has(request.data?.plan) ? request.data.plan : 'free';
  const db = getFirestore();
  const ref = db.collection('workspaces').doc(workspaceId);
  const current = await ref.get();
  if (current.exists) {
    if (current.get('ownerId') !== ownerId || current.get('ownerKeyHash') !== sha256(ownerKey)) {
      throw new HttpsError('permission-denied', 'owner');
    }
    const loaded = await readSnapshot(ref);
    return {
      pin: current.get('pin'),
      accessKey: current.get('accessKey'),
      revision: current.get('revision') || 0,
      empty: loaded.empty,
      snapshot: loaded.snapshot,
    };
  }
  const pin = randomPin();
  const accessKey = randomSecret();
  await ref.set({
    ownerId,
    ownerKeyHash: sha256(ownerKey),
    accessKeyHash: sha256(accessKey),
    accessKey,
    pin,
    plan,
    revision: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  await db.collection('pins').doc(pin).set({ workspaceId });
  await db.collection('accessKeys').doc(sha256(accessKey)).set({ workspaceId });
  return { pin, accessKey, revision: 0, empty: true, snapshot: emptySnapshot() };
});

exports.rotateWorkspacePin = onCall(CALL, async (request) => {
  const workspaceId = requireUuid(request.data?.workspaceId, 'workspaceId');
  const ownerKey = requireSecret(request.data?.ownerKey, 'ownerKey');
  const db = getFirestore();
  const ref = db.collection('workspaces').doc(workspaceId);
  const current = await ref.get();
  if (!current.exists || current.get('ownerKeyHash') !== sha256(ownerKey)) {
    throw new HttpsError('permission-denied', 'owner');
  }
  const nextPin = randomPin();
  const nextKey = randomSecret();
  const previousPin = current.get('pin');
  const previousHash = current.get('accessKeyHash');
  await ref.set(
    {
      pin: nextPin,
      accessKey: nextKey,
      accessKeyHash: sha256(nextKey),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
  if (typeof previousPin === 'string') await db.collection('pins').doc(previousPin).delete();
  if (typeof previousHash === 'string') await db.collection('accessKeys').doc(previousHash).delete();
  await db.collection('pins').doc(nextPin).set({ workspaceId });
  await db.collection('accessKeys').doc(sha256(nextKey)).set({ workspaceId });
  return { pin: nextPin, accessKey: nextKey, revision: current.get('revision') || 0 };
});

const JOIN_LIMITS = { free: 2, entry: 2, mid: 5, premium: null, team12: 12, team25: 25 };

function cleanName(value) {
  const name = clip(value, 60).trim();
  if (!name) throw new HttpsError('invalid-argument', 'name');
  return name;
}

function cleanDevice(value) {
  const deviceId = clip(value, 79).trim();
  if (!deviceId) throw new HttpsError('invalid-argument', 'device');
  return deviceId;
}

async function notifyTokens(tokens, title, body) {
  const targets = [...new Set(tokens.filter((token) => typeof token === 'string' && token.length > 20))].slice(0, 100);
  if (targets.length === 0) return;
  await getMessaging().sendEachForMulticast({
    tokens: targets,
    notification: { title: clip(title, 80), body: clip(body, 240) },
    data: { title: clip(title, 80), body: clip(body, 240) },
    android: { priority: 'high', notification: { icon: 'ic_stat_nomiss', color: '#38BDF8' } },
    apns: { payload: { aps: { sound: 'default' } } },
  });
}

async function tokensFor(filter) {
  const rows = await getFirestore().collection('pushTokens').where('workspaceId', '==', filter.workspaceId).limit(100).get();
  return rows.docs
    .filter((doc) => {
      if (filter.role && doc.get('role') !== filter.role) return false;
      if (filter.exceptDevice && doc.get('deviceId') === filter.exceptDevice) return false;
      if (filter.role !== 'pending' && doc.get('role') === 'pending') return false;
      return true;
    })
    .map((doc) => doc.get('token'));
}

async function workspaceFromPin(pin) {
  const pinDoc = await getFirestore().collection('pins').doc(pin).get();
  if (!pinDoc.exists) throw new HttpsError('not-found', 'pin');
  const workspaceId = pinDoc.get('workspaceId');
  const ref = getFirestore().collection('workspaces').doc(workspaceId);
  const workspace = await ref.get();
  if (!workspace.exists || workspace.get('pin') !== pin) throw new HttpsError('not-found', 'pin');
  return { ref, workspace, workspaceId };
}

function memberExists(snapshot, deviceId) {
  return Array.isArray(snapshot.members) && snapshot.members.some((member) => member && member.device_id === deviceId);
}

exports.requestWorkspaceJoin = onCall(CALL, async (request) => {
  const pin = typeof request.data?.pin === 'string' ? request.data.pin.trim() : '';
  if (!/^\d{10}$/.test(pin)) throw new HttpsError('invalid-argument', 'pin');
  const name = cleanName(request.data?.name);
  const deviceId = cleanDevice(request.data?.deviceId);
  await guardPinAttempts(request);
  const { ref, workspaceId } = await workspaceFromPin(pin);
  const loaded = await readSnapshot(ref);
  const db = getFirestore();
  if (memberExists(loaded.snapshot, deviceId)) {
    const requestId = crypto.randomUUID();
    await db.collection('joinRequests').doc(requestId).set({
      workspaceId,
      deviceId,
      name,
      status: 'approved',
      createdAt: Date.now(),
    });
    return { status: 'approved', requestId };
  }
  const existing = await db.collection('joinRequests').where('workspaceId', '==', workspaceId).limit(100).get();
  const pending = existing.docs.find((doc) => doc.get('deviceId') === deviceId && doc.get('status') === 'pending');
  if (pending) {
    await pending.ref.set({ name, updatedAt: Date.now() }, { merge: true });
    return { status: 'pending', requestId: pending.id };
  }
  const requestId = crypto.randomUUID();
  await db.collection('joinRequests').doc(requestId).set({
    workspaceId,
    deviceId,
    name,
    status: 'pending',
    createdAt: Date.now(),
  });
  const owners = await tokensFor({ workspaceId, role: 'owner' });
  await notifyTokens(owners, 'Nomiss', `${name} ekibinize katılmak için istek gönderdi`);
  return { status: 'pending', requestId };
});

exports.watchJoinRequest = onCall(CALL, async (request) => {
  const requestId = typeof request.data?.requestId === 'string' ? request.data.requestId.trim() : '';
  const deviceId = cleanDevice(request.data?.deviceId);
  if (!requestId || requestId.length > 80) throw new HttpsError('invalid-argument', 'request');
  const row = await getFirestore().collection('joinRequests').doc(requestId).get();
  if (!row.exists || row.get('deviceId') !== deviceId) throw new HttpsError('not-found', 'request');
  const status = row.get('status');
  if (status !== 'approved') return { status: status === 'rejected' ? 'rejected' : 'pending' };
  const ref = getFirestore().collection('workspaces').doc(row.get('workspaceId'));
  const workspace = await ref.get();
  if (!workspace.exists) throw new HttpsError('not-found', 'workspace');
  const loaded = await readSnapshot(ref);
  return {
    status: 'approved',
    workspaceId: workspace.id,
    ownerId: workspace.get('ownerId'),
    accessKey: workspace.get('accessKey'),
    pin: workspace.get('pin'),
    plan: workspace.get('plan') || 'free',
    revision: workspace.get('revision') || 0,
    snapshot: { ...loaded.snapshot, plan: workspace.get('plan') || loaded.snapshot.plan || 'free' },
  };
});

async function ownerWorkspace(workspaceId, ownerKey) {
  const ref = getFirestore().collection('workspaces').doc(requireUuid(workspaceId, 'workspaceId'));
  const workspace = await ref.get();
  if (!workspace.exists || workspace.get('ownerKeyHash') !== sha256(requireSecret(ownerKey, 'ownerKey'))) {
    throw new HttpsError('permission-denied', 'owner');
  }
  return { ref, workspace };
}

exports.listJoinRequests = onCall(CALL, async (request) => {
  const { ref } = await ownerWorkspace(request.data?.workspaceId, request.data?.ownerKey);
  const rows = await getFirestore().collection('joinRequests').where('workspaceId', '==', ref.id).limit(100).get();
  return {
    requests: rows.docs
      .filter((doc) => doc.get('status') === 'pending')
      .map((doc) => ({
        id: doc.id,
        name: clip(doc.get('name'), 60),
        createdAt: doc.get('createdAt') || 0,
      })),
  };
});

exports.decideJoinRequest = onCall(CALL, async (request) => {
  const decision = request.data?.decision === 'approve' ? 'approve' : request.data?.decision === 'reject' ? 'reject' : '';
  if (!decision) throw new HttpsError('invalid-argument', 'decision');
  const requestId = typeof request.data?.requestId === 'string' ? request.data.requestId.trim() : '';
  if (!requestId) throw new HttpsError('invalid-argument', 'request');
  const { ref, workspace } = await ownerWorkspace(request.data?.workspaceId, request.data?.ownerKey);
  const rowRef = getFirestore().collection('joinRequests').doc(requestId);
  const row = await rowRef.get();
  if (!row.exists || row.get('workspaceId') !== ref.id) throw new HttpsError('not-found', 'request');
  if (row.get('status') !== 'pending') return { status: row.get('status') };
  const name = clip(row.get('name'), 60) || 'Çalışan';
  const deviceId = row.get('deviceId');
  if (decision === 'reject') {
    await rowRef.set({ status: 'rejected', updatedAt: Date.now() }, { merge: true });
    const tokenDoc = await getFirestore().collection('pushTokens').doc(String(deviceId || '')).get();
    await notifyTokens([tokenDoc.get('token')], 'Nomiss', 'Yönetici katılım isteğinizi reddetti');
    return { status: 'rejected' };
  }
  const loaded = await readSnapshot(ref);
  const plan = workspace.get('plan') || loaded.snapshot.plan || 'free';
  const members = Array.isArray(loaded.snapshot.members) ? [...loaded.snapshot.members] : [];
  const limit = Object.prototype.hasOwnProperty.call(JOIN_LIMITS, plan) ? JOIN_LIMITS[plan] : 2;
  if (!memberExists(loaded.snapshot, deviceId)) {
    if (limit !== null && members.length >= limit) throw new HttpsError('failed-precondition', 'plan_limit');
    members.push({
      id: crypto.randomUUID(),
      workspace_id: ref.id,
      device_id: deviceId,
      display_name: name,
      joined_at: new Date().toISOString(),
      last_seen_at: new Date().toISOString(),
    });
  }
  const next = { ...loaded.snapshot, plan, members };
  await writeSnapshot(ref, next);
  await ref.set({ revision: (workspace.get('revision') || 0) + 1, plan, updatedAt: Date.now() }, { merge: true });
  await rowRef.set({ status: 'approved', updatedAt: Date.now() }, { merge: true });
  const tokenDoc = await getFirestore().collection('pushTokens').doc(String(deviceId || '')).get();
  await notifyTokens([tokenDoc.get('token')], 'Nomiss', 'Yönetici katılım isteğinizi onayladı');
  return { status: 'approved' };
});

exports.registerPushDevice = onCall(CALL, async (request) => {
  const token = typeof request.data?.token === 'string' ? request.data.token.trim() : '';
  const deviceId = cleanDevice(request.data?.deviceId);
  const name = clip(request.data?.name, 60);
  if (token.length < 20 || token.length > 4096) throw new HttpsError('invalid-argument', 'token');
  let workspaceId = '';
  let role = 'member';
  let requestId = '';
  if (typeof request.data?.accessKey === 'string' && SECRET.test(request.data.accessKey)) {
    const found = await workspaceByAccessKey(request.data.accessKey);
    if (!found) throw new HttpsError('not-found', 'workspace');
    workspaceId = found.workspace.id;
    if (typeof request.data?.ownerKey === 'string' && SECRET.test(request.data.ownerKey) && found.workspace.get('ownerKeyHash') === sha256(request.data.ownerKey)) {
      role = 'owner';
    }
  } else if (typeof request.data?.requestId === 'string' && request.data.requestId.trim()) {
    requestId = request.data.requestId.trim();
    const row = await getFirestore().collection('joinRequests').doc(requestId).get();
    if (!row.exists || row.get('deviceId') !== deviceId) throw new HttpsError('permission-denied', 'request');
    workspaceId = row.get('workspaceId');
    role = 'pending';
  } else {
    throw new HttpsError('invalid-argument', 'target');
  }
  await getFirestore().collection('pushTokens').doc(deviceId).set({
    token,
    deviceId,
    workspaceId,
    role,
    requestId,
    name,
    updatedAt: Date.now(),
  });
  return { ok: true };
});

exports.announceWorkspace = onCall(CALL, async (request) => {
  const accessKey = requireSecret(request.data?.accessKey, 'accessKey');
  const title = clip(request.data?.title, 80);
  const body = clip(request.data?.body, 240);
  const senderId = clip(request.data?.senderId, 79);
  if (!title) throw new HttpsError('invalid-argument', 'title');
  const found = await workspaceByAccessKey(accessKey);
  if (!found) throw new HttpsError('not-found', 'workspace');
  const tokens = await tokensFor({ workspaceId: found.workspace.id, exceptDevice: senderId });
  await notifyTokens(tokens, title, body);
  return { ok: true };
});

exports.pullWorkspace = onCall(CALL, async (request) => {
  const accessKey = requireSecret(request.data?.accessKey, 'accessKey');
  const found = await workspaceByAccessKey(accessKey);
  if (!found) throw new HttpsError('not-found', 'workspace');
  const loaded = await readSnapshot(found.ref);
  return {
    workspaceId: found.workspace.id,
    ownerId: found.workspace.get('ownerId'),
    plan: found.workspace.get('plan') || loaded.snapshot.plan || 'free',
    revision: found.workspace.get('revision') || 0,
    snapshot: { ...loaded.snapshot, plan: found.workspace.get('plan') || loaded.snapshot.plan || 'free' },
  };
});

exports.pushWorkspace = onCall(CALL, async (request) => {
  const accessKey = requireSecret(request.data?.accessKey, 'accessKey');
  const revision = request.data?.revision;
  if (typeof revision !== 'number' || !Number.isInteger(revision) || revision < 0) {
    throw new HttpsError('invalid-argument', 'revision');
  }
  const snapshot = cleanSnapshot(request.data?.snapshot);
  const found = await workspaceByAccessKey(accessKey);
  if (!found) throw new HttpsError('not-found', 'workspace');
  const committed = await getFirestore().runTransaction(async (tx) => {
    const fresh = await tx.get(found.ref);
    const current = fresh.get('revision') || 0;
    if (current !== revision) return current;
    tx.set(
      found.ref,
      { revision: current + 1, plan: snapshot.plan, updatedAt: Date.now() },
      { merge: true },
    );
    return null;
  });
  if (committed !== null) {
    const loaded = await readSnapshot(found.ref);
    return { conflict: true, revision: committed, snapshot: loaded.snapshot };
  }
  await writeSnapshot(found.ref, snapshot);
  return { conflict: false, revision: revision + 1 };
});

exports.retireWorkspace = onCall(CALL, async (request) => {
  const workspaceId = requireUuid(request.data?.workspaceId, 'workspaceId');
  const ownerKey = requireSecret(request.data?.ownerKey, 'ownerKey');
  const db = getFirestore();
  const ref = db.collection('workspaces').doc(workspaceId);
  const current = await ref.get();
  if (!current.exists || current.get('ownerKeyHash') !== sha256(ownerKey)) {
    throw new HttpsError('permission-denied', 'owner');
  }
  const pin = current.get('pin');
  const accessHash = current.get('accessKeyHash');
  if (typeof pin === 'string') await db.collection('pins').doc(pin).delete();
  if (typeof accessHash === 'string') await db.collection('accessKeys').doc(accessHash).delete();
  const photos = await ref.collection('photos').get();
  const batch = db.batch();
  photos.docs.forEach((doc) => batch.delete(doc.ref));
  batch.delete(ref.collection('state').doc('current'));
  batch.delete(ref);
  await batch.commit();
  return { ok: true };
});
