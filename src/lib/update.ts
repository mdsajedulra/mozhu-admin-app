import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';

export type Update = { build: number; version: string; url: string; size: number; notes: string };

const extra: any = Constants.expoConfig?.extra || {};

/** Build number of this app, stamped by the GitHub build (0 in development). */
export const BUILD: number = Number(extra.build || 0);
export const VERSION: string = Constants.expoConfig?.version || '';

let cached: { at: number; up: Update | null } | null = null;

/** Newest APK on the repo's GitHub Releases, when it is newer than this app. */
export async function checkUpdate(force = false): Promise<Update | null> {
  if (Platform.OS !== 'android' || !extra.updateRepo || !BUILD) return null;
  if (!force && cached && Date.now() - cached.at < 30 * 60 * 1000) return cached.up;
  const res = await fetch(`https://api.github.com/repos/${extra.updateRepo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('Could not check for updates right now.');
  const r = await res.json();
  const m = /build(\d+)/.exec(r.tag_name || '');
  const apk = (r.assets || []).find((a: any) => /\.apk$/i.test(a.name));
  const build = m ? Number(m[1]) : 0;
  const up = apk && build > BUILD ? { build, version: (r.tag_name || '').replace(/^v/, ''), url: apk.browser_download_url, size: apk.size, notes: r.body || '' } : null;
  cached = { at: Date.now(), up };
  return up;
}

/** Opens the APK download; Android then asks to install it. */
export function installUpdate(u: Update) {
  return Linking.openURL(u.url);
}
