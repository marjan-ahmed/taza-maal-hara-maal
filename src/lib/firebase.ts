import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CommunityTip,
  DeviceWorkspace,
  InspectionResult,
  ScanRecord,
  TipSensoryCategory,
  ToneMode,
} from '../types/produce';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | null;
    email: string | null;
    emailVerified: boolean | null;
    isAnonymous: boolean | null;
    tenantId: string | null;
    providerInfo: Array<{ providerId: string | null; email: string | null }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

const DEVICE_STORAGE_KEY = 'tmhm_device_id_v1';

function generateRandomId(length = 28): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function getDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{24,64}$/.test(existing)) {
      return existing;
    }
    const fresh = generateRandomId(28);
    window.localStorage.setItem(DEVICE_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return generateRandomId(28);
  }
}

function sanitizeStringArray(arr: string[], maxLen: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    const clean = item.trim().slice(0, 64);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

export async function ensureDeviceWorkspace(deviceId: string): Promise<DeviceWorkspace> {
  const docPath = `devices/${deviceId}`;
  const ref = doc(db, 'devices', deviceId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        deviceId,
        savedProduceIds: Array.isArray(data.savedProduceIds) ? data.savedProduceIds : [],
        checklistIds: Array.isArray(data.checklistIds) ? data.checklistIds : [],
        checkedIds: Array.isArray(data.checkedIds) ? data.checkedIds : [],
        preferredTone: data.preferredTone === 'english' ? 'english' : 'mixed',
      };
    }

    const initial: DeviceWorkspace = {
      deviceId,
      savedProduceIds: ['tomato', 'bhindi', 'mango'],
      checklistIds: ['tomato', 'onion', 'bhindi'],
      checkedIds: [],
      preferredTone: 'mixed',
    };

    await setDoc(ref, {
      ...initial,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function saveDeviceWorkspacePatch(
  deviceId: string,
  patch: Partial<Omit<DeviceWorkspace, 'deviceId'>>
): Promise<void> {
  const docPath = `devices/${deviceId}`;
  const ref = doc(db, 'devices', deviceId);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.savedProduceIds !== undefined) {
    payload.savedProduceIds = sanitizeStringArray(patch.savedProduceIds, 40);
  }
  if (patch.checklistIds !== undefined) {
    payload.checklistIds = sanitizeStringArray(patch.checklistIds, 25);
  }
  if (patch.checkedIds !== undefined) {
    payload.checkedIds = sanitizeStringArray(patch.checkedIds, 25);
  }
  if (patch.preferredTone !== undefined) {
    payload.preferredTone = patch.preferredTone === 'english' ? 'english' : 'mixed';
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function logScanRecord(
  deviceId: string,
  result: InspectionResult,
  selectedProduceId: string
): Promise<string> {
  const scanId = `scan_${Date.now()}_${generateRandomId(8)}`;
  const docPath = `devices/${deviceId}/scans/${scanId}`;
  const ref = doc(db, 'devices', deviceId, 'scans', scanId);

  const summary = result.visualObservations.join(' • ').slice(0, 500) || 'Visual surface check completed.';

  try {
    await setDoc(ref, {
      scanId,
      deviceId,
      selectedProduceId: (selectedProduceId || '').slice(0, 64),
      detectedProduceName: (result.detectedProduceName || 'Produce').slice(0, 100),
      varietyHint: (result.varietyHint || '').slice(0, 120),
      matchStatus: result.matchStatus,
      confidence: Math.max(0, Math.min(100, Math.round(result.confidence))),
      visualSummary: summary,
      ripenessStage: (result.ripenessEstimate || '').slice(0, 80),
      beopariLine: (result.beopariLine || '').slice(0, 240),
      feedback: 'none',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return scanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateScanFeedback(
  deviceId: string,
  scanId: string,
  feedback: 'accurate' | 'inaccurate'
): Promise<void> {
  const docPath = `devices/${deviceId}/scans/${scanId}`;
  try {
    await updateDoc(doc(db, 'devices', deviceId, 'scans', scanId), {
      feedback,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export function subscribeScanHistory(
  deviceId: string,
  onData: (records: ScanRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const colPath = `devices/${deviceId}/scans`;
  const q = query(
    collection(db, 'devices', deviceId, 'scans'),
    where('deviceId', '==', deviceId),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: ScanRecord[] = snapshot.docs
        .map((d): ScanRecord => {
          const data = d.data();
          const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          return {
            scanId: String(data.scanId || d.id),
            deviceId: String(data.deviceId || deviceId),
            selectedProduceId: String(data.selectedProduceId || ''),
            detectedProduceName: String(data.detectedProduceName || ''),
            varietyHint: String(data.varietyHint || ''),
            matchStatus: data.matchStatus || 'uncertain',
            confidence: Number(data.confidence || 0),
            visualSummary: String(data.visualSummary || ''),
            ripenessStage: String(data.ripenessStage || ''),
            beopariLine: String(data.beopariLine || ''),
            feedback: data.feedback || 'none',
            createdAtMs: ts,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(records);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    }
  );
}

export function subscribeCommunityTips(
  onData: (tips: CommunityTip[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const colPath = 'tips';
  const q = query(collection(db, 'tips'), where('reportCount', '<', 10000), limit(60));

  return onSnapshot(
    q,
    (snapshot) => {
      const tips: CommunityTip[] = snapshot.docs
        .map((d): CommunityTip => {
          const data = d.data();
          const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          return {
            tipId: String(data.tipId || d.id),
            produceId: String(data.produceId || ''),
            sensoryCategory: (data.sensoryCategory as TipSensoryCategory) || 'visual',
            tipRomanUrdu: String(data.tipRomanUrdu || ''),
            tipEnglish: String(data.tipEnglish || ''),
            reason: String(data.reason || ''),
            city: String(data.city || 'Pakistan'),
            authorAlias: String(data.authorAlias || 'Mandi Regular'),
            verificationTier: data.verificationTier === 'curated_ustad' ? 'curated_ustad' : 'community_submitted',
            helpfulCount: Number(data.helpfulCount || 0),
            reportCount: Number(data.reportCount || 0),
            createdAtMs: ts,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(tips);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    }
  );
}

export interface SubmitTipInput {
  produceId: string;
  sensoryCategory: TipSensoryCategory;
  tipRomanUrdu: string;
  tipEnglish: string;
  reason: string;
  city: string;
  authorAlias: string;
}

export async function submitCommunityTip(input: SubmitTipInput): Promise<string> {
  const tipId = `tip_${Date.now()}_${generateRandomId(8)}`;
  const docPath = `tips/${tipId}`;

  const cleanRoman = input.tipRomanUrdu.trim().slice(0, 240);
  const cleanEnglish = input.tipEnglish.trim().slice(0, 240);
  const cleanReason = input.reason.trim().slice(0, 320);
  const cleanCity = input.city.trim().slice(0, 48);
  const cleanAlias = input.authorAlias.trim().slice(0, 40) || 'Mandi Regular';

  if (cleanRoman.length < 8 || cleanEnglish.length < 8 || cleanReason.length < 8) {
    throw new Error('Please write at least 8 characters in each tip field.');
  }

  try {
    await setDoc(doc(db, 'tips', tipId), {
      tipId,
      produceId: input.produceId.trim().slice(0, 64),
      sensoryCategory: input.sensoryCategory,
      tipRomanUrdu: cleanRoman,
      tipEnglish: cleanEnglish,
      reason: cleanReason,
      city: cleanCity,
      authorAlias: cleanAlias,
      verificationTier: 'community_submitted',
      helpfulCount: 0,
      reportCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return tipId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function voteTipHelpful(tipId: string, currentHelpfulCount: number): Promise<void> {
  const docPath = `tips/${tipId}`;
  try {
    await updateDoc(doc(db, 'tips', tipId), {
      helpfulCount: currentHelpfulCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function reportCommunityTip(tipId: string, currentReportCount: number): Promise<void> {
  const docPath = `tips/${tipId}`;
  try {
    await updateDoc(doc(db, 'tips', tipId), {
      reportCount: currentReportCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export function getToneText(tone: ToneMode, mixed: string, english: string): string {
  return tone === 'mixed' ? mixed : english;
}
