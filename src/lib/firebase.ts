import { initializeApp } from 'firebase/app';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  getRedirectResult,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  type ConfirmationResult,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback silently if storage is restricted
});
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('email');
facebookProvider.addScope('public_profile');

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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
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
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

const LAST_AUTH_KEY = 'itachi_last_auth_method';
export const PENDING_DISPLAY_NAME_KEY = 'itachi_pending_display_name';

export type AuthMethod = 'google' | 'facebook' | 'email' | 'phone';

export function getLastAuthMethod(): AuthMethod | null {
  try {
    const v = localStorage.getItem(LAST_AUTH_KEY);
    return v === 'google' || v === 'facebook' || v === 'email' || v === 'phone' ? v : null;
  } catch {
    return null;
  }
}

function setLastAuthMethod(method: AuthMethod) {
  try {
    localStorage.setItem(LAST_AUTH_KEY, method);
  } catch {
    // ignore
  }
}

export function isAndroidWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android/i.test(ua) && (/; wv\)/i.test(ua) || /Version\/\d+\.\d+/.test(ua));
}

export async function consumeRedirectAuthResult() {
  try {
    const res = await getRedirectResult(auth);
    if (res?.user) {
      const pid = res.providerId || '';
      if (pid.includes('facebook')) setLastAuthMethod('facebook');
      else if (pid.includes('google')) setLastAuthMethod('google');
    }
    return res;
  } catch (err) {
    console.warn('Redirect auth result warning:', err);
    return null;
  }
}

export async function loginWithGoogle(loginHint?: string) {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters(
    loginHint
      ? { prompt: 'select_account', login_hint: loginHint }
      : { prompt: 'select_account' }
  );
  // Always use signInWithPopup — cross-origin signInWithRedirect triggers
  // "missing initial state" in storage-partitioned Android Chrome & WebViews.
  const cred = await signInWithPopup(auth, provider);
  setLastAuthMethod('google');
  return cred;
}

export async function loginWithFacebook() {
  const provider = new FacebookAuthProvider();
  provider.addScope('email');
  provider.addScope('public_profile');
  provider.setCustomParameters({ display: 'popup' });
  const cred = await signInWithPopup(auth, provider);
  setLastAuthMethod('facebook');
  return cred;
}

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

export function clearPhoneRecaptcha() {
  try {
    activeRecaptchaVerifier?.clear();
  } catch {
    // ignore
  }
  activeRecaptchaVerifier = null;
}

export async function sendPhoneOtp(
  fullE164Phone: string,
  containerId = 'itachi-recaptcha-container'
): Promise<ConfirmationResult> {
  clearPhoneRecaptcha();
  const container = document.getElementById(containerId);
  if (container) container.innerHTML = '';
  activeRecaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  await activeRecaptchaVerifier.render();
  const confirmation = await signInWithPhoneNumber(auth, fullE164Phone, activeRecaptchaVerifier);
  return confirmation;
}

export async function verifyPhoneOtp(
  confirmation: ConfirmationResult,
  otpCode: string,
  displayName?: string
) {
  const cleanName = (displayName || '').trim().slice(0, 40);
  if (cleanName) {
    try {
      localStorage.setItem(PENDING_DISPLAY_NAME_KEY, cleanName);
    } catch {
      // ignore
    }
  }
  const cred = await confirmation.confirm(otpCode.trim());
  if (cleanName && !cred.user.displayName) {
    try {
      await updateProfile(cred.user, { displayName: cleanName });
    } catch {
      // ignore
    }
  }
  setLastAuthMethod('phone');
  clearPhoneRecaptcha();
  return cred;
}

export async function registerWithEmail(email: string, password: string, displayName: string) {
  const cleanName = displayName.trim().slice(0, 40);
  if (cleanName) {
    try {
      localStorage.setItem(PENDING_DISPLAY_NAME_KEY, cleanName);
    } catch {
      // ignore
    }
  }
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  setLastAuthMethod('email');
  return cred;
}

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  setLastAuthMethod('email');
  return cred;
}

export async function logoutAccount() {
  return signOut(auth);
}

export function makeSafeId(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || 'id_' + Date.now();
}

export function makePairId(a: string, b: string): string {
  const sorted = [makeSafeId(a), makeSafeId(b)].sort();
  return `${sorted[0]}__${sorted[1]}`.slice(0, 128);
}
