import { firebaseWebConfig } from '@/lib/pushNotifications';

export interface CloudSnapshot {
  plan: string;
  photos: unknown[];
  items: unknown[];
  returns: unknown[];
  orders: unknown[];
  products: unknown[];
  members: unknown[];
  suppliers: unknown[];
  stocks: unknown[];
  stockItems: unknown[];
  purchases: unknown[];
  activity: unknown[];
  access: unknown[];
}

export interface CloudWorkspaceRecord {
  workspaceId: string;
  ownerId: string;
  accessKey: string;
  pin: string;
  plan: string;
  revision: number;
  snapshot: CloudSnapshot;
  empty?: boolean;
}

function callableError(error: unknown): Error {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  if (message.includes('plan_limit')) return new Error('plan_limit');
  if (code.includes('not-found')) return new Error('invalid_invite');
  if (code.includes('resource-exhausted')) return new Error('rate_limited');
  return new Error('invite_unavailable');
}

async function callCloud<T>(name: string, payload: object): Promise<T> {
  const config = firebaseWebConfig();
  if (!config) throw new Error('invite_unavailable');
  const { getApps, initializeApp } = await import('firebase/app');
  const { getFunctions, httpsCallable } = await import('firebase/functions');
  const app = getApps()[0] ?? initializeApp(config);
  const functions = getFunctions(app, 'us-central1');
  try {
    const result = await httpsCallable<object, T>(functions, name)(payload);
    return result.data;
  } catch (error) {
    throw callableError(error);
  }
}

export function claimWorkspaceCloud(payload: { workspaceId: string; ownerId: string; ownerKey: string; plan: string }) {
  return callCloud<CloudWorkspaceRecord>('claimWorkspace', payload);
}

export function rotateWorkspaceCloud(payload: { workspaceId: string; ownerKey: string }) {
  return callCloud<{ pin: string; accessKey: string; revision: number }>('rotateWorkspacePin', payload);
}

export interface JoinRequestRow {
  id: string;
  name: string;
  createdAt: number;
}

export interface JoinWatchResult {
  status: 'pending' | 'approved' | 'rejected';
  workspaceId?: string;
  ownerId?: string;
  accessKey?: string;
  pin?: string;
  plan?: string;
  revision?: number;
  snapshot?: CloudSnapshot;
}

export function requestJoinCloud(payload: { pin: string; name: string; deviceId: string }) {
  return callCloud<{ status: 'pending' | 'approved'; requestId: string }>('requestWorkspaceJoin', payload);
}

export function watchJoinCloud(payload: { requestId: string; deviceId: string }) {
  return callCloud<JoinWatchResult>('watchJoinRequest', payload);
}

export function listJoinRequestsCloud(payload: { workspaceId: string; ownerKey: string }) {
  return callCloud<{ requests: JoinRequestRow[] }>('listJoinRequests', payload);
}

export function decideJoinCloud(payload: { workspaceId: string; ownerKey: string; requestId: string; decision: 'approve' | 'reject' }) {
  return callCloud<{ status: string }>('decideJoinRequest', payload);
}

export function registerPushCloud(payload: { token: string; deviceId: string; name: string; accessKey?: string; ownerKey?: string; requestId?: string }) {
  return callCloud<{ ok: boolean }>('registerPushDevice', payload);
}

export function announceWorkspaceCloud(payload: { accessKey: string; title: string; body: string; senderId: string }) {
  return callCloud<{ ok: boolean }>('announceWorkspace', payload);
}

export async function pullWorkspaceCloud(accessKey: string): Promise<CloudWorkspaceRecord | 'missing' | null> {
  try {
    return await callCloud<CloudWorkspaceRecord>('pullWorkspace', { accessKey });
  } catch (error) {
    if (error instanceof Error && error.message === 'invalid_invite') return 'missing';
    return null;
  }
}

export function pushWorkspaceCloud(payload: { accessKey: string; revision: number; snapshot: CloudSnapshot }) {
  return callCloud<{ conflict: boolean; revision: number; snapshot?: CloudSnapshot }>('pushWorkspace', payload);
}

export function retireWorkspaceCloud(payload: { workspaceId: string; ownerKey: string }) {
  return callCloud<{ ok: boolean }>('retireWorkspace', payload);
}
