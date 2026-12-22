import crypto from 'node:crypto';
import { dbStore } from '../db/store';
import { getFirestoreDb } from '../db/firebase';
import { env } from '../config/env';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, type TokenPayload } from '../utils/security';

export interface AuthSession {
  id: string;
  userId: string;
  collection: 'users' | 'volunteerApplications';
  authVersion: string;
  role: string;
  systemRole: string;
  expiresAt: number;
  revoked: boolean;
}

function cloud() {
  if (env.NODE_ENV === 'test' || env.DATA_STORE !== 'firebase') return null;
  const db = getFirestoreDb();
  if (!db) throw new Error('Authentication store unavailable');
  return db;
}

async function record(collection: 'users' | 'volunteerApplications', id: string): Promise<any> {
  await dbStore.flushAuthWrites(collection, id);
  const db = cloud();
  if (db) return (await db.collection(collection).doc(id).get()).data() || null;
  return dbStore.getState()[collection].find(item => item.id === id) || null;
}

function active(account: any, collection: AuthSession['collection']) {
  return account && (collection === 'users' ? account.isActive && account.status !== 'suspended' : !account.is_deleted && account.status === 'accepted');
}

export async function issueTokens(payload: TokenPayload) {
  let collection: AuthSession['collection'] = 'users';
  let account = await record(collection, payload.userId);
  if (!account && payload.role === 'volunteer') {
    collection = 'volunteerApplications';
    account = await record(collection, payload.userId);
  }
  const local = dbStore.getState()[collection].find(item => item.id === payload.userId);
  if (!active(account, collection) || !local || (local.authVersion || '') !== (account.authVersion || '')) {
    throw new Error('Account inactive or changed');
  }
  const sid = crypto.randomUUID();
  const identity = { ...payload, sid, role: collection === 'users' ? account.role : 'volunteer', systemRole: collection === 'users' ? (account.systemRole || (account.role === 'super_admin' ? 'superadmin' : account.isStaff ? 'staff' : 'user')) : 'user' };
  const access = generateAccessToken(identity);
  const refresh = generateRefreshToken(identity);
  const expiresAt = (verifyRefreshToken(refresh) as TokenPayload & { exp: number }).exp * 1000;
  const session: AuthSession = { id: sid, userId: payload.userId, collection, authVersion: account.authVersion || '', role: identity.role, systemRole: identity.systemRole, expiresAt, revoked: false };
  const db = cloud();
  if (db) await db.collection('authSessions').doc(sid).set(session);
  if (!db) dbStore.update(state => {
    const sessions = state.authSessions ??= {};
    for (const [id, entry] of Object.entries(sessions)) {
      if (entry.revoked || entry.expiresAt <= Date.now()) delete sessions[id];
    }
    sessions[sid] = session;
  });
  return { access, refresh };
}

export async function validateSession(payload: TokenPayload): Promise<TokenPayload> {
  if (!payload.sid) throw new Error('Session required');
  const db = cloud();
  const session = (db ? (await db.collection('authSessions').doc(payload.sid).get()).data() : dbStore.getState().authSessions?.[payload.sid]) as AuthSession | undefined;
  if (!session || session.revoked || session.expiresAt <= Date.now() || session.userId !== payload.userId) throw new Error('Session revoked or expired');
  const account = await record(session.collection, session.userId);
  if (!active(account, session.collection) || (account.authVersion || '') !== session.authVersion) throw new Error('Account changed');
  const role = session.collection === 'users' ? account.role : 'volunteer';
  const systemRole = session.collection === 'users' ? (account.systemRole || (role === 'super_admin' ? 'superadmin' : account.isStaff ? 'staff' : 'user')) : 'user';
  if (role !== session.role || systemRole !== session.systemRole) throw new Error('Permissions changed');
  return { ...payload, email: account.email, role, systemRole };
}

export async function revokeSession(sid: string) {
  const db = cloud();
  if (db) {
    await db.collection('authSessions').doc(sid).update({ revoked: true });
    return;
  }
  dbStore.update(state => { if (state.authSessions?.[sid]) state.authSessions[sid].revoked = true; });
}
