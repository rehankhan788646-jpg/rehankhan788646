import type { UserPrivateSettings, UserProfile } from '../types';

export interface LocalAuthPayload {
  profile: UserProfile;
  settings: UserPrivateSettings;
}

export interface AuthStatusInfo {
  instantAccountEnabled: boolean;
  whatsappConfigured: boolean;
}

// Held strictly in JS memory (never localStorage) — HttpOnly cookie persists reloads safely.
let inMemoryToken: string | null = null;

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'ITACHI',
  };
  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return headers;
}

export async function getAuthStatus(): Promise<AuthStatusInfo> {
  try {
    const res = await fetch('/api/auth/status', { cache: 'no-store' });
    if (!res.ok) return { instantAccountEnabled: true, whatsappConfigured: false };
    const data = await res.json();
    return {
      instantAccountEnabled: Boolean(data.instantAccountEnabled),
      whatsappConfigured: Boolean(data.whatsappConfigured),
    };
  } catch {
    return { instantAccountEnabled: true, whatsappConfigured: false };
  }
}

export async function restoreLocalSession(): Promise<LocalAuthPayload | null> {
  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: buildHeaders(),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok || !data?.profile?.uid) return null;
    return { profile: data.profile as UserProfile, settings: data.settings as UserPrivateSettings };
  } catch {
    return null;
  }
}

export async function registerLocalAccount(input: {
  phoneOrId: string;
  countryCode: string;
  displayName: string;
  password: string;
}): Promise<LocalAuthPayload> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(),
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'Account create nahi ho paya. Dobara try karein.');
  }
  if (typeof data.token === 'string') {
    inMemoryToken = data.token;
  }
  return { profile: data.profile as UserProfile, settings: data.settings as UserPrivateSettings };
}

export async function loginLocalAccount(input: {
  phoneOrId: string;
  countryCode: string;
  password: string;
}): Promise<LocalAuthPayload> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(),
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'Login fail ho gaya. Number/ID aur password check karein.');
  }
  if (typeof data.token === 'string') {
    inMemoryToken = data.token;
  }
  return { profile: data.profile as UserProfile, settings: data.settings as UserPrivateSettings };
}

export async function sendWhatsAppOtp(input: {
  phone: string;
  countryCode: string;
  displayName?: string;
}): Promise<{ phone: string; expiresInSeconds: number }> {
  const res = await fetch('/api/auth/whatsapp/send-otp', {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(),
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    const err = new Error(data?.error || 'WhatsApp OTP send nahi ho paya.') as Error & {
      configured?: boolean;
    };
    err.configured = data?.configured;
    throw err;
  }
  return {
    phone: String(data.phone || ''),
    expiresInSeconds: Number(data.expiresInSeconds) || 300,
  };
}

export async function verifyWhatsAppOtp(input: {
  phone: string;
  countryCode: string;
  otp: string;
  displayName?: string;
}): Promise<LocalAuthPayload> {
  const res = await fetch('/api/auth/whatsapp/verify-otp', {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(),
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'OTP verify nahi hua.');
  }
  if (typeof data.token === 'string') {
    inMemoryToken = data.token;
  }
  return { profile: data.profile as UserProfile, settings: data.settings as UserPrivateSettings };
}

export async function updateLocalProfile(
  patch: Partial<UserProfile>,
  settings?: Partial<UserPrivateSettings>
): Promise<void> {
  try {
    await fetch('/api/auth/profile', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(),
      body: JSON.stringify({ patch, settings }),
    });
  } catch {
    // Non-fatal network warning
  }
}

export async function logoutLocalSession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(),
    });
  } catch {
    // ignore
  } finally {
    inMemoryToken = null;
  }
}
