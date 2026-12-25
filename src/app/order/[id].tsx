import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cleanLabel, money } from '../../lib/format';
import { C, R } from '../../lib/theme';
import type { Order } from '../../lib/types';
import { useLoad } from '../../lib/use-load';
import { Badge, Btn, Card, Chips, Divider, ErrorBox, Field, Loading, MenuRow, Pill, Row, Section, Sheet } from '../../ui/kit';
import { call, copy, FraudLine, useOrderActions, useWhatsApp } from '../../ui/order-card';

function Line({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
      <Text style={{ color: C.muted }}>{k}</Text>
      <Text style={{ color: C.ink, fontWeight: bold ? '800' : '600', fontSize: bold ? 17 : 15, flexShrink: 1, textAlign: 'right' }}>{v}</Text>
    </Row>
  );
}

function BigAction({ icon, label, color, bg, onPress }: { icon: any; label: string; color: string; bg: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flex: 1, height: 54, borderRadius: R.md, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', gap: 2, opacity: pressed ? 0.8 : 1 })}>
      <Ionicons name={icon} size={20} color={color} />
      <Text maxFontSizeMultiplier={1.15} style={{ color, fontWeight: '700', fontSize: 12 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Dhaka calendar date, n days from today, as YYYY-MM-DD. */
function dhakaDate(n: number) {
  return new Date(Date.now() + 6 * 3600 * 1000 + n * 86400 * 1000).toISOString().slice(0, 10);
}

const DAY_CHIPS = [
  { key: '1', label: 'Tomorrow' },
  { key: '2', label: 'In 2 days' },
  { key: '3', label: 'In 3 days' },
  { key: '7', label: 'In a week' },
];
const TIME_CHIPS = [
  { key: '10:00', label: '10 AM' },
  { key: '14:00', label: '2 PM' },
  { key: '18:00', label: '6 PM' },
];

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  const wa = useWhatsApp();
  const { data, setData, error, loading, refreshing, refresh, reload } = useLoad<{ order: Order }>(() => api(`orders/${id}`), [id]);
  const a = useOrderActions((o) => o && setData({ order: o }));
  const [note, setNote] = useState('');
  const [statusOpen, setStatusOpen] = useState(false);
  const [courierOpen, setCourierOpen] = useState(false);
  const [cod, setCod] = useState('');
  const [cnote, setCnote] = useState('');
  const [courier, setCourier] = useState(me?.default_courier || 'steadfast');
  const [rsOpen, setRsOpen] = useState(false);
  const [rsDay, setRsDay] = useState('1');
  const [rsDate, setRsDate] = useState(dhakaDate(1));
  const [rsTime, setRsTime] = useState('10:00');
  const [rsNote, setRsNote] = useState('');
  const o = data?.order;

  if (loading) return <Loading />;
  if (error || !o) return <ErrorBox message={error || 'Order not found'} onRetry={reload} />;
  const confirmed = !!(o.confirm && o.confirm.how);
  const liveParcel = !!o.courier && !['cancelled', 'voided'].includes(o.courier.status);
  const closed = ['cancelled', 'completed', 'refunded', 'failed'].includes(o.status);
  const edit = () => router.push({ pathname: '/order-form', params: { id: String(o.id) } });

  const openReschedule = () => {
    setRsDay('1');
    setRsDate(dhakaDate(1));
    setRsTime('10:00');
    setRsNote('');
    setRsOpen(true);
  };

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{ title: `#${o.number}` }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.red} />}>
        <Card style={{ marginBottom: 16 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge status={o.status} label={cleanLabel(o.status_label)} />
            <Text style={{ color: C.muted, fontSize: 12 }}>{o.date}</Text>
          </Row>
          <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink, marginTop: 12 }}>{o.name}</Text>
          <Pressable onPress={() => copy(o.address, 'Address copied')}>
            <Text style={{ color: C.muted, marginTop: 4, lineHeight: 20 }}>{o.address}</Text>
          </Pressable>
          <Pressable onPress={() => copy(o.phone, 'Number copied')} style={{ marginTop: 14, paddingVertical: 12, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: C.soft }}>
            <Text style={{ fontSize: 12, color: C.muted, fontWeight: '600' }}>Phone · tap to copy</Text>
            <Text selectable style={{ fontSize: 24, fontWeight: '800', color: C.ink, marginTop: 2, letterSpacing: 0.5 }}>
              {o.phone}
            </Text>
            {o.alt_phone && o.alt_phone !== o.phone ? <Text style={{ color: C.muted, marginTop: 2 }}>Other: {o.alt_phone}</Text> : null}
          </Pressable>
          <Row style={{ marginTop: 10, gap: 8 }}>
            <BigAction icon="copy-outline" label="Copy" color={C.ink} bg={C.soft} onPress={() => copy(o.phone, 'Number copied')} />
            <BigAction icon="call" label="Call" color="#fff" bg={C.ink} onPress={() => call(o.phone)} />
            <BigAction icon="logo-whatsapp" label="WhatsApp" color="#fff" bg={C.wa} onPress={() => wa(o)} />
          </Row>
          <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <FraudLine o={o} />
            </View>
            <Pressable onPress={() => a.fraud(o)} hitSlop={8}>
              <Text style={{ color: C.blue, fontWeight: '600', fontSize: 13 }}>{a.busy === 'fraud' ? 'Checking…' : 'Check courier history'}</Text>
            </Pressable>
          </Row>
          {o.customer_note ? (
            <View style={{ marginTop: 12, backgroundColor: C.goldSoft, borderRadius: 10, padding: 10 }}>
              <Text style={{ color: C.gold, fontWeight: '600' }}>Customer note: {o.customer_note}</Text>
            </View>
          ) : null}
        </Card>

        {o.resched ? (
          <Card style={{ marginBottom: 16, backgroundColor: C.goldSoft, borderColor: '#F0DFB5' }}>
            <Row>
              <Ionicons name="calendar" size={20} color={C.gold} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.ink, fontWeight: '800' }}>Follow up {o.resched.relative}</Text>
                <Text style={{ color: C.muted, marginTop: 2 }}>{o.resched.label}</Text>
                {o.resched.note ? <Text style={{ color: C.ink, marginTop: 4 }}>{o.resched.note}</Text> : null}
              </View>
            </Row>
            <Row style={{ marginTop: 12, gap: 8 }}>
              <Btn label="Ready to ship" icon="checkmark" kind="success" small flex loading={a.busy === 'followup'} onPress={() => a.followup(o, 'processing')} />
              <Btn label="Change date" icon="calendar-outline" kind="ghost" small flex onPress={openReschedule} style={{ backgroundColor: '#fff' }} />
            </Row>
          </Card>
        ) : null}

        <Section title="Confirm">
          <Card style={{ gap: 10 }}>
            {confirmed ? (
              <Row>
                <Pill icon="checkmark-circle" text={`Confirmed ${o.confirm.how === 'wa' ? 'on WhatsApp' : 'by call'}${o.confirm.when ? ' · ' + o.confirm.when : ''}`} fg={C.green} bg={C.greenSoft} />
                <Btn label="Undo" kind="ghost" small onPress={() => a.undoConfirm(o)} loading={a.busy === 'undo'} style={{ marginLeft: 'auto' }} />
              </Row>
            ) : (
              <Btn label="Confirm order" icon="checkmark-circle" kind="success" onPress={() => a.confirm(o)} loading={a.busy === 'confirm'} />
            )}
            <Row style={{ gap: 8 }}>
              {(me?.call_outcomes || []).map((oc) => (
                <Btn key={oc.key} label={oc.label} kind="soft" small flex onPress={() => a.callResult(o, oc.key)} loading={a.busy === oc.key} />
              ))}
            </Row>
            {o.calls ? <Text style={{ color: C.muted, fontSize: 12 }}>{`${o.calls.tries}/${o.calls.max} calls${o.calls.next ? ' · next try ' + o.calls.next : ''}`}</Text> : null}
          </Card>
        </Section>

        <Section title="Order">
          <Card style={{ paddingVertical: 4 }}>
            <MenuRow icon="create-outline" label="Edit order" value="Products, address, charge" onPress={edit} />
            {!liveParcel && !closed ? <MenuRow icon="calendar-outline" label={o.resched ? 'Change follow-up date' : 'Reschedule'} onPress={openReschedule} /> : null}
            {!liveParcel && !closed && me?.couriers?.length ? (
              <MenuRow
                icon="cube-outline"
                label="Send to courier"
                onPress={() => {
                  setCod(String(Math.round(o.cod || o.total)));
                  setCourierOpen(true);
                }}
              />
            ) : null}
            <MenuRow icon="swap-horizontal" label="Change status" value={cleanLabel(o.status_label)} onPress={() => setStatusOpen(true)} />
            {o.status !== 'cancelled' && !liveParcel ? <MenuRow icon="close-circle-outline" label="Cancel order" tone={C.red} onPress={() => a.cancel(o)} /> : null}
          </Card>
        </Section>

        {o.courier ? (
          <Section title="Courier">
            <Card>
              <Line k={o.courier.label} v={o.courier.status || 'Sent'} />
              <Line k="Tracking" v={o.courier.tracking || '–'} />
              <Line k="Consignment" v={o.courier.cid || '–'} />
              {o.courier.message ? <Text style={{ color: C.muted, marginTop: 4 }}>{o.courier.message}</Text> : null}
              <Row style={{ marginTop: 12, gap: 8 }}>
                <Btn label="Refresh" icon="refresh" kind="soft" small flex loading={a.busy === 'refresh'} onPress={() => a.refresh(o)} />
                {o.courier.tracking ? <Btn label="Copy" icon="copy-outline" kind="soft" small flex onPress={() => copy(o.courier!.tracking, 'Tracking copied')} /> : null}
                {o.courier.url ? <Btn label="Track" icon="open-outline" kind="soft" small flex onPress={() => Linking.openURL(o.courier!.url)} /> : null}
              </Row>
              {liveParcel ? <Btn label="Cancel parcel" icon="close-circle-outline" kind="danger" small style={{ marginTop: 8 }} loading={a.busy === 'void'} onPress={() => a.voidParcel(o)} /> : null}
            </Card>
          </Section>
        ) : null}

        <Section
          title={`Items (${o.item_count})`}
          right={
            <Pressable onPress={edit} hitSlop={8}>
              <Text style={{ color: C.red, fontWeight: '700' }}>Edit</Text>
            </Pressable>
          }
        >
          <Card>
            {o.items.map((it) => (
              <Row key={it.item_id} style={{ marginBottom: 12 }}>
                {it.thumb ? <Image source={{ uri: it.thumb }} style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: C.soft }} /> : <View style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: C.soft }} />}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.ink, fontWeight: '600' }} numberOfLines={2}>
                    {it.name}
                  </Text>
                  <Text style={{ color: C.muted, marginTop: 2 }}>
                    {it.qty} × {money(it.unit, cur)}
                  </Text>
                </View>
                <Text style={{ fontWeight: '700', color: C.ink }}>{money(it.total, cur)}</Text>
              </Row>
            ))}
            <Divider />
            <Line k="Subtotal" v={money(o.subtotal, cur)} />
            <Line k="Delivery" v={money(o.shipping, cur)} />
            {o.discount ? <Line k="Discount" v={'−' + money(o.discount, cur)} /> : null}
            <Line k="Total" v={money(o.total, cur)} bold />
            <Text style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{o.payment}</Text>
          </Card>
        </Section>

        <Section title="Notes">
          <Card>
            <Field placeholder="Write a note for the team…" value={note} onChangeText={setNote} multiline />
            <View style={{ marginTop: -4, marginBottom: 12, marginHorizontal: -16 }}>
              <Chips items={(me?.quick_notes || []).slice(0, 8).map((n) => ({ key: n, label: n }))} value="" onChange={(k) => setNote(k)} />
            </View>
            <Btn
              label="Save note"
              kind="dark"
              small
              disabled={!note.trim()}
              loading={a.busy === 'note'}
              onPress={() => {
                a.note(o, note.trim());
                setNote('');
              }}
            />
            <View style={{ marginTop: 14 }}>
              {(o.notes || []).slice(0, 25).map((n: any) => (
                <View key={n.id} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text style={{ fontWeight: '700', color: n.type === 'system' ? C.faint : C.ink, fontSize: 13 }}>{n.by}</Text>
                    <Text style={{ color: C.faint, fontSize: 12 }}>{n.short}</Text>
                  </Row>
                  <Text style={{ color: n.type === 'system' ? C.muted : C.ink, marginTop: 3, lineHeight: 19 }}>{n.content}</Text>
                </View>
              ))}
            </View>
          </Card>
        </Section>
      </ScrollView>

      <Sheet visible={statusOpen} onClose={() => setStatusOpen(false)} title="Move to">
        {(me?.statuses || [])
          .filter((st) => st.key !== 'checkout-draft')
          .map((st) => (
            <Pressable
              key={st.key}
              onPress={() => {
                setStatusOpen(false);
                if (st.key === 'rescheduled') openReschedule();
                else a.status(o, st.key, st.label);
              }}
              style={{ paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center' }}
            >
              <Badge status={st.key} label={cleanLabel(st.label)} />
              {st.key === o.status ? <Ionicons name="checkmark" size={18} color={C.green} style={{ marginLeft: 'auto' }} /> : null}
            </Pressable>
          ))}
      </Sheet>

      <Sheet visible={rsOpen} onClose={() => setRsOpen(false)} title="Reschedule">
        <Text style={{ color: C.muted, marginBottom: 12 }}>The order moves to Rescheduled and you get a reminder on that day.</Text>
        <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 }}>When</Text>
        <View style={{ marginHorizontal: -20, marginBottom: 12 }}>
          <Chips
            items={DAY_CHIPS}
            value={rsDay}
            onChange={(k) => {
              setRsDay(k);
              setRsDate(dhakaDate(Number(k)));
            }}
          />
        </View>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Field
              label="Date"
              value={rsDate}
              onChangeText={(v) => {
                setRsDay('');
                setRsDate(v);
              }}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Time" value={rsTime} onChangeText={setRsTime} placeholder="10:00" />
          </View>
        </Row>
        <View style={{ marginHorizontal: -20, marginTop: -4, marginBottom: 14 }}>
          <Chips items={TIME_CHIPS} value={rsTime} onChange={setRsTime} />
        </View>
        <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 }}>Reason</Text>
        <View style={{ marginHorizontal: -20, marginBottom: 10 }}>
          <Chips items={(me?.resched_reasons || []).map((r) => ({ key: r, label: r }))} value={rsNote} onChange={setRsNote} />
        </View>
        <Field value={rsNote} onChangeText={setRsNote} placeholder="Or write a reason" />
        <Btn
          label="Reschedule"
          icon="calendar"
          kind="dark"
          loading={a.busy === 'resched'}
          onPress={() => {
            setRsOpen(false);
            a.reschedule(o, rsDate, rsTime, rsNote);
          }}
        />
      </Sheet>

      <Sheet visible={courierOpen} onClose={() => setCourierOpen(false)} title="Send to courier">
        {(me?.couriers || []).length > 1 ? (
          <View style={{ marginBottom: 12, marginHorizontal: -20 }}>
            <Chips items={me!.couriers} value={courier} onChange={setCourier} />
          </View>
        ) : null}
        <Field label="Cash to collect (COD)" keyboardType="numeric" value={cod} onChangeText={setCod} />
        <Field label="Note for the courier" value={cnote} onChangeText={setCnote} placeholder="Optional" />
        <Btn
          label="Send"
          icon="paper-plane"
          kind="dark"
          loading={a.busy === 'courier'}
          onPress={() => {
            setCourierOpen(false);
            a.courier(o, courier, cod, cnote);
          }}
        />
      </Sheet>
    </SafeAreaView>
  );
}
