export function money(n: number | string | null | undefined, cur = '৳'): string {
  const v = Number(n || 0);
  return `${cur}${Math.round(v).toLocaleString('en-IN')}`;
}

/** WhatsApp number in international form for wa.me (BD numbers get 88). */
export function waNumber(phone: string): string {
  const d = (phone || '').replace(/\D/g, '');
  if (d.startsWith('880')) return d;
  if (d.startsWith('01') && d.length === 11) return '88' + d;
  if (d.startsWith('1') && d.length === 10) return '880' + d;
  return d;
}

export function fill(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
}

/** Strip HTML tags from a note. */
export function plain(html: string): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8211;/g, '–')
    .trim();
}

export function cleanLabel(s: string): string {
  return (s || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
}
