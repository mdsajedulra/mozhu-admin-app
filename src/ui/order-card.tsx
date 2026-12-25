import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Linking, Platform, Pressable, Text, View } from 'react-native';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cleanLabel, fill, money, waNumber } from '../lib/format';
import { C, R } from '../lib/theme';
import type { Order } from '../lib/types';
import { Badge, Btn, Card, IconBtn, Pill, Row, tap, toast } from './kit';

export async function copy(text: string, what = 'Copied') {
  await Clipboard.setStringAsync(text);
  tap('ok');
  toast(what);
}

export function call(phone: string) {
  Linking.openURL(`tel:${phone}`).catch(() => toast('Could not open the phone app'));
}

export function useWhatsApp() {
  const { me } = useAuth();
  return (o: Order) => {
    const text = fill(me?.wa_confirm_text || '', {
      name: o.name,
      number: o.number,
      items: o.items.map((i) => `${i.name}${i.qty > 1 ? ' × ' + i.qty : ''}`).join(', '),
      total: String(Math.round(o.total)),
      address: o.address,
      brand: me?.site.name || '',
    });
    const url = `https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(text)}`;
    Linking.openURL(url).catch(() => toast('Could not open WhatsApp'));
  };
}

function confirmAsk(title: string, msg: string, ok: string, fn: () => void) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${msg}`)) fn();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Not now', style: 'cancel' },
    { text: ok, style: 'destructive', onPress: fn },
  ]);
}

export function useOrderActions(onChanged: (o: Order | null, msg?: string) => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, path: string, body: any) => {
    setBusy(key);
    try {
      const r = await api<{ message: string; order: Order }>(path, { body });
      tap('ok');
      toast(r.message);
      onChanged(r.order, r.message);
    } catch (e: any) {
      tap('warn');
      toast(e.message || 'Something went wrong');
    } finally {
      setBusy(null);
    }
  };
  return {
    busy,
    confirm: (o: Order) => run('confirm', `orders/${o.id}/confirm`, {}),
    undoConfirm: (o: Order) => run('undo', `orders/${o.id}/confirm`, { undo: 1 }),
    callResult: (o: Order, outcome: string) => run(outcome, `orders/${o.id}/call`, { outcome }),
    status: (o: Order, status: string, label: string) =>
      confirmAsk(`Move #${o.number} to ${label}?`, 'The customer may get the WhatsApp message set for this status.', 'Move', () => run('status', `orders/${o.id}/status`, { status })),
    cancel: (o: Order) =>
      confirmAsk(`Cancel order #${o.number}?`, `${o.name} · ${money(o.total)}`, 'Cancel order', () => run('cancel', `orders/${o.id}/status`, { status: 'cancelled' })),
    note: (o: Order, text: string) => run('note', `orders/${o.id}/notes`, { text }),
    reschedule: (o: Order, date: string, time: string, note: string) => run('resched', `orders/${o.id}/reschedule`, { date, time, note }),
    followup: (o: Order, status = 'processing') => run('followup', `orders/${o.id}/followup`, { status }),
    refresh: (o: Order) => run('refresh', `orders/${o.id}/refresh`, {}),
    fraud: (o: Order) => run('fraud', `orders/${o.id}/fraud`, {}),
    voidParcel: (o: Order) =>
      confirmAsk(`Cancel the ${o.courier?.label || 'courier'} parcel?`, 'The parcel is cancelled and the order goes back to Processing, so you can reschedule or send it again.', 'Cancel parcel', () =>
        run('void', `orders/${o.id}/void`, {}),
      ),
    courier: (o: Order, courier: string, cod?: string, note?: string) =>
      confirmAsk(`Send #${o.number} to ${courier === 'carrybee' ? 'Carrybee' : 'Steadfast'}?`, `COD ${money(cod !== undefined && cod !== '' ? Number(cod) : o.cod)} · ${o.name}`, 'Send', () =>
        run('courier', `orders/${o.id}/courier`, { courier, cod_amount: cod, note }),
      ),
  };
}

function Reasons({ o }: { o: Order }) {
  const list: any[] = Array.isArray(o.call_why) ? o.call_why : [];
  if (!list.length) return null;
  return (
    <View style={{ gap: 6, marginTop: 10 }}>
      {list.slice(0, 2).map((r, i) => {
        const tone = r[2] === 'bad' ? { fg: C.red, bg: C.redSoft } : r[2] === 'warn' ? { fg: C.gold, bg: C.goldSoft } : { fg: C.blue, bg: C.blueSoft };
        return (
          <View key={i} style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start', backgroundColor: tone.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 }}>
            <Ionicons name="information-circle" size={15} color={tone.fg} style={{ marginTop: 1 }} />
            <Text style={{ color: tone.fg, fontSize: 13, fontWeight: '600', flex: 1 }}>{String(r[1])}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function FraudLine({ o }: { o: Order }) {
  const f: any = o.fraud;
  if (!f || (f.delivered === 0 && f.cancelled === 0 && !f.total_reports)) {
    if (o.dup && o.dup.count > 1) return <Pill icon="repeat" text={`${o.dup.type === 'duplicate' ? 'Duplicate' : 'Repeat'} · ${o.dup.count} orders`} fg={C.gold} bg={C.goldSoft} />;
    return null;
  }
  const ratio = typeof f.delivery_ratio === 'number' ? f.delivery_ratio : null;
  const good = ratio === null ? true : ratio >= 70;
  return (
    <Row style={{ flexWrap: 'wrap', gap: 6 }}>
      <Pill icon={good ? 'shield-checkmark' : 'warning'} text={`${ratio === null ? '–' : ratio + '%'} delivered · ${f.delivered}✓ ${f.cancelled}✕`} fg={good ? C.green : C.red} bg={good ? C.greenSoft : C.redSoft} />
      {f.total_reports ? <Pill icon="alert-circle" text={`${f.total_reports} fraud reports`} fg={C.red} bg={C.redSoft} /> : null}
      {o.dup && o.dup.count > 1 ? <Pill icon="repeat" text={`${o.dup.type === 'duplicate' ? 'Duplicate' : 'Repeat'} · ${o.dup.count}`} fg={C.gold} bg={C.goldSoft} /> : null}
    </Row>
  );
}

export function BigAction({ icon, label, color, bg, onPress }: { icon: any; label: string; color: string; bg: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: R.md, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', gap: 2, opacity: pressed ? 0.8 : 1 })}
    >
      <Ionicons name={icon} size={20} color={color} />
      <Text maxFontSizeMultiplier={1.15} style={{ color, fontWeight: '700', fontSize: 12 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** The big card on the Confirm screen: everything needed to confirm in one place. */
export function ConfirmCard({ o, onChanged }: { o: Order; onChanged: (o: Order | null) => void }) {
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  const wa = useWhatsApp();
  const a = useOrderActions((n) => onChanged(n));
  const confirmed = !!(o.confirm && o.confirm.how);
  const outcomes = me?.call_outcomes?.length ? me.call_outcomes : [
    { key: 'noans', label: 'No answer' },
    { key: 'off', label: 'Switched off' },
    { key: 'busy', label: 'Busy' },
  ];
  return (
    <Card style={{ marginHorizontal: 16, marginBottom: 14, padding: 0, overflow: 'hidden' }}>
      <Pressable onPress={() => router.push(`/order/${o.id}`)} style={{ padding: 16, paddingBottom: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row style={{ gap: 8 }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: C.ink }}>#{o.number}</Text>
            <Badge status={o.status} label={cleanLabel(o.status_label)} />
          </Row>
          <Text style={{ color: C.muted, fontSize: 12 }}>{o.date}</Text>
        </Row>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink, marginTop: 10 }} numberOfLines={1}>
          {o.name}
        </Text>
        <Text style={{ color: C.muted, marginTop: 3, lineHeight: 19 }} numberOfLines={2}>
          {o.address}
        </Text>
      </Pressable>

      <View style={{ marginHorizontal: 16 }}>
        <Pressable onPress={() => copy(o.phone, 'Number copied')} style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: C.soft }}>
          <Text style={{ fontSize: 12, color: C.muted, fontWeight: '600' }}>Phone · tap to copy</Text>
          <Text selectable style={{ fontSize: 24, fontWeight: '800', color: C.ink, letterSpacing: 0.5, marginTop: 2 }}>
            {o.phone}
          </Text>
        </Pressable>
        <Row style={{ marginTop: 8, gap: 8 }}>
          <BigAction icon="copy-outline" label="Copy" color={C.ink} bg={C.soft} onPress={() => copy(o.phone, 'Number copied')} />
          <BigAction icon="call" label="Call" color="#fff" bg={C.ink} onPress={() => call(o.phone)} />
          <BigAction icon="logo-whatsapp" label="WhatsApp" color="#fff" bg={C.wa} onPress={() => wa(o)} />
        </Row>
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        {o.items.map((it) => (
          <Row key={it.item_id} style={{ marginBottom: 8 }}>
            {it.thumb ? <Image source={{ uri: it.thumb }} style={{ width: 38, height: 38, borderRadius: 8, backgroundColor: C.soft }} /> : <View style={{ width: 38, height: 38, borderRadius: 8, backgroundColor: C.soft }} />}
            <Text style={{ flex: 1, color: C.ink, fontSize: 14 }} numberOfLines={2}>
              {it.name}
            </Text>
            <Text style={{ color: C.muted, fontWeight: '600' }}>× {it.qty}</Text>
          </Row>
        ))}
        <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
          <FraudLine o={o} />
          <View style={{ alignItems: 'flex-end', marginLeft: 'auto' }}>
            <Text style={{ fontSize: 12, color: C.muted }}>Total (COD)</Text>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>{money(o.cod || o.total, cur)}</Text>
          </View>
        </Row>
        {o.customer_note ? (
          <View style={{ marginTop: 10, backgroundColor: C.goldSoft, borderRadius: 10, padding: 10 }}>
            <Text style={{ color: C.gold, fontWeight: '600', fontSize: 13 }}>Customer note: {o.customer_note}</Text>
          </View>
        ) : null}
        <Reasons o={o} />
      </View>

      <View style={{ padding: 16, gap: 10 }}>
        {confirmed && o.status === 'confirmed' ? (
          <Row>
            <Pill icon="checkmark-circle" text={`Confirmed ${o.confirm.how === 'wa' ? 'on WhatsApp' : 'by call'}${o.confirm.when ? ' · ' + o.confirm.when : ''}`} fg={C.green} bg={C.greenSoft} />
            <Btn label="Undo" kind="ghost" small onPress={() => a.undoConfirm(o)} loading={a.busy === 'undo'} style={{ marginLeft: 'auto' }} />
          </Row>
        ) : (
          <Btn label="Confirm order" icon="checkmark-circle" kind="success" onPress={() => a.confirm(o)} loading={a.busy === 'confirm'} />
        )}
        <Row style={{ gap: 8 }}>
          {outcomes.map((oc) => (
            <Btn key={oc.key} label={oc.label} kind="soft" small flex onPress={() => a.callResult(o, oc.key)} loading={a.busy === oc.key} />
          ))}
        </Row>
        <Row style={{ gap: 8 }}>
          <Btn label="Details" icon="document-text-outline" kind="ghost" small flex onPress={() => router.push(`/order/${o.id}`)} />
          <Btn label="Cancel" icon="close-circle-outline" kind="danger" small flex onPress={() => a.cancel(o)} loading={a.busy === 'cancel'} />
        </Row>
      </View>
    </Card>
  );
}

/** Compact row for the Orders list. */
export function OrderRow({ o, onLongPress }: { o: Order; onLongPress?: () => void }) {
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  return (
    <Card style={{ marginHorizontal: 16, marginBottom: 10, padding: 14 }} onPress={() => router.push(`/order/${o.id}`)}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: 8, flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 15, color: C.ink }}>#{o.number}</Text>
          <Badge status={o.status} label={cleanLabel(o.status_label)} />
        </Row>
        <Text style={{ fontWeight: '800', fontSize: 16, color: C.ink }}>{money(o.total, cur)}</Text>
      </Row>
      <Row style={{ marginTop: 8, justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '600', color: C.ink }} numberOfLines={1}>
            {o.name}
          </Text>
          <Pressable onPress={() => copy(o.phone, 'Number copied')} onLongPress={onLongPress} hitSlop={6}>
            <Text style={{ color: C.muted, marginTop: 2 }}>
              {o.phone} · {o.city || o.addr_zone}
            </Text>
          </Pressable>
        </View>
        <Row style={{ gap: 8 }}>
          <IconBtn icon="copy-outline" size={36} onPress={() => copy(o.phone, 'Number copied')} />
          <IconBtn icon="call" size={36} color="#fff" bg={C.ink} onPress={() => call(o.phone)} />
        </Row>
      </Row>
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 8 }} numberOfLines={1}>
        {o.items.map((i) => `${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}`).join(', ')}
      </Text>
      <Row style={{ marginTop: 8, justifyContent: 'space-between' }}>
        <Text style={{ color: C.faint, fontSize: 12 }}>{o.date}</Text>
        {o.courier ? <Pill icon="cube-outline" text={`${o.courier.label}: ${o.courier.status || 'sent'}`} fg={C.blue} bg={C.blueSoft} /> : null}
      </Row>
    </Card>
  );
}
