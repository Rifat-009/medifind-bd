import type { Language, Profile } from '@/types/database';

const LOCAL_ACCOUNTS_KEY = 'medifind_bd_local_accounts_v1';

interface StoredLocalAccount {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  preferred_language: Language;
  role: 'user' | 'admin';
  salt: string;
  password_hash: string;
  created_at: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function readAccounts(): StoredLocalAccount[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredLocalAccount[]): void {
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toProfile(account: StoredLocalAccount): Profile {
  return {
    id: account.id,
    full_name: account.full_name,
    email: account.email,
    phone: account.phone,
    preferred_language: account.preferred_language,
    role: account.role,
    created_at: account.created_at,
  };
}

export async function registerLocalAccount(input: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  language: Language;
}): Promise<{ profile?: Profile; error?: string }> {
  const email = normalizeEmail(input.email);
  const fullName = input.fullName.trim();
  if (!fullName) return { error: 'Please enter your full name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (input.password.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => normalizeEmail(a.email) === email)) {
    return { error: 'An account with this email already exists in this browser. Please sign in instead.' };
  }

  const salt = generateSalt();
  const password_hash = await hashPassword(input.password, salt);
  const created: StoredLocalAccount = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    full_name: fullName,
    email,
    phone: input.phone?.trim() ?? '',
    preferred_language: input.language,
    role: 'user',
    salt,
    password_hash,
    created_at: new Date().toISOString(),
  };

  writeAccounts([created, ...accounts]);
  return { profile: toProfile(created) };
}

export async function signInLocalAccount(
  rawEmail: string,
  password: string
): Promise<{ profile?: Profile; error?: string }> {
  const email = normalizeEmail(rawEmail);
  const accounts = readAccounts();
  const match = accounts.find((a) => normalizeEmail(a.email) === email);
  if (!match) {
    return { error: 'No account found with this email in this browser. Please register first.' };
  }

  const candidateHash = await hashPassword(password, match.salt);
  if (!constantTimeEquals(candidateHash, match.password_hash)) {
    return { error: 'Incorrect password. Please try again or reset your password.' };
  }

  return { profile: toProfile(match) };
}

export async function resetLocalPassword(
  rawEmail: string,
  newPassword: string
): Promise<{ message?: string; error?: string }> {
  const email = normalizeEmail(rawEmail);
  if (newPassword.length < 6) {
    return { error: 'New password must be at least 6 characters.' };
  }
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => normalizeEmail(a.email) === email);
  if (idx === -1) {
    return { error: 'No account found with this email in this browser.' };
  }

  const salt = generateSalt();
  const password_hash = await hashPassword(newPassword, salt);
  accounts[idx] = { ...accounts[idx], salt, password_hash };
  writeAccounts(accounts);
  return { message: 'Password updated for this browser account. You can now sign in.' };
}

export function updateLocalAccountProfile(
  id: string,
  updates: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferred_language'>>
): void {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === id);
  if (idx === -1) return;
  accounts[idx] = { ...accounts[idx], ...updates };
  writeAccounts(accounts);
}
