import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'store_admin_session';

export type Session = { site: string; token: string };

let session: Session | null = null;
let onSignedOut: (() => void) | null = null;

async function storeGet(): Promise<string | null> {
  if (Platform.OS === 'web') return typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
  return SecureStore.getItemAsync(KEY);
}
async function storeSet(v: string | null) {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') return;
    if (v === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v);
    return;
  }
  if (v === null) await SecureStore.deleteItemAsync(KEY);
  else await SecureStore.setItemAsync(KEY, v);
}

export async function loadSession(): Promise<Session | null> {
  const raw = await storeGet();
  if (!raw) return null;
  try {
    session = JSON.parse(raw);
    return session;
  } catch {
    return null;
  }
}

export async function saveSession(s: Session | null) {
  session = s;
  await storeSet(s ? JSON.stringify(s) : null);
}

export function setSignedOutHandler(fn: () => void) {
  onSignedOut = fn;
}

/** "mozhubd.com" or "https://mozhubd.com/" -> "https://mozhubd.com" */
export function normalizeSite(input: string): string {
  let s = input.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  return s;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Opts = { method?: string; body?: unknown; query?: Record<string, string | number | undefined>; site?: string; form?: FormData };

export async function api<T = any>(path: string, opts: Opts = {}): Promise<T> {
  const site = opts.site || session?.site;
  if (!site) throw new ApiError('Not signed in', 401);
  let url = `${site}/wp-json/product-glide/v1/app/${path}`;
  if (opts.query) {
    const q = Object.entries(opts.query)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (q) url += (url.includes('?') ? '&' : '?') + q;
  }
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (session?.token && !opts.site) headers['X-PG-Token'] = session.token;
  let body: any;
  if (opts.form) {
    body = opts.form;
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(url, { method: opts.method || (body ? 'POST' : 'GET'), headers, body });
  } catch {
    throw new ApiError('No internet connection, or the website did not answer.', 0);
  }
  let data: any = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401 && session && !opts.site) {
      await saveSession(null);
      onSignedOut?.();
    }
    if (res.status === 404 && data?.code === 'rest_no_route') {
      throw new ApiError('This website does not have the app connection yet. This needs Product Glide 1.40 or newer on the website.', 404);
    }
    throw new ApiError(data?.message || `Something went wrong (${res.status}).`, res.status);
  }
  return data as T;
}

/** Full URL of an app route plus the sign-in header, for images that need it. */
export function authedSource(path: string): { uri: string; headers: Record<string, string> } | null {
  if (!session) return null;
  return { uri: `${session.site}/wp-json/product-glide/v1/app/${path}`, headers: { 'X-PG-Token': session.token } };
}
