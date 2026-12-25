import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cleanLabel, money } from '../../lib/format';
import { C, R } from '../../lib/theme';
import type { Order } from '../../lib/types';
import { useLoad } from '../../lib/use-load';
import { Badge, Btn, Card, Chips, Divider, ErrorBox, Field, IconBtn, Loading, Pill, Row, Section } from '../../ui/kit';
import { call, copy, FraudLine, useOrderActions, useWhatsApp } from '../../ui/order-card';

function Line({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
      <Text style={{ color: C.muted }}>{k}</Text>
      <Text style={{ color: C.ink, fontWeight: bold ? '800' : '600', fontSize: bold ? 17 : 15 }}>{v}</Text>
    </Row>
  );
}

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
  const o = data?.order;

  if (loading) return <Loading />;
  if (error || !o) return <ErrorBox message={error || 'Order not found'} onRetry={reload} />;
  const confirmed = !!(o.confirm && o.confirm.how);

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
          <View style={{ marginTop: 14, padding: 14, borderRadius: R.md, backgroundColor: C.soft, flexDirection: 'row', alignItems: 'center' }}>
            <Pressable onPress={() => copy(o.phone, 'Number copied')} style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: C.muted, fontWeight: '600' }}>Phone</Text>
              <Text selectable style={{ fontSize: 22, fontWeight: '800', color: C.ink, marginTop: 2 }}>
                {o.phone}
              </Text>
              {o.alt_phone && o.alt_phone !== o.phone ? <Text style={{ color: C.muted, marginTop: 2 }}>Alt: {o.alt_phone}</Text> : null}
            </Pressable>
            <Row style={{ gap: 12 }}>
              <IconBtn icon="copy-outline" label="Copy" bg="#fff" onPress={() => copy(o.phone, 'Number copied')} />
              <IconBtn icon="call" label="Call" color="#fff" bg={C.ink} onPress={() => call(o.phone)} />
              <IconBtn icon="logo-whatsapp" label="WhatsApp" color="#fff" bg={C.wa} onPress={() => wa(o)} />
            </Row>
          </View>
          <View style={{ marginTop: 12 }}>
            <FraudLine o={o} />
          </View>
          {o.customer_note ? (
            <View style={{ marginTop: 12, backgroundColor: C.goldSoft, borderRadius: 10, padding: 10 }}>
              <Text style={{ color: C.gold, fontWeight: '600' }}>Customer note: {o.customer_note}</Text>
            </View>
          ) : null}
        </Card>

        <Section title="Actions">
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
            <Row style={{ gap: 8 }}>
              <Btn label="Change status" icon="swap-horizontal" kind="ghost" small flex onPress={() => setStatusOpen(true)} />
              {!o.courier && me?.couriers?.length ? (
                <Btn
                  label="Send to courier"
                  icon="cube-outline"
                  kind="dark"
                  small
                  flex
                  onPress={() => {
                    setCod(String(Math.round(o.cod || o.total)));
                    setCourierOpen(true);
                  }}
                />
              ) : null}
            </Row>
            {o.status !== 'cancelled' ? <Btn label="Cancel order" icon="close-circle-outline" kind="danger" small onPress={() => a.cancel(o)} loading={a.busy === 'cancel'} /> : null}
          </Card>
        </Section>

        {o.courier ? (
          <Section title="Courier">
            <Card>
              <Line k={o.courier.label} v={o.courier.status || 'Sent'} />
              <Line k="Tracking" v={o.courier.tracking || '–'} />
              <Line k="Consignment" v={o.courier.cid || '–'} />
              {o.courier.message ? <Text style={{ color: C.muted, marginTop: 4 }}>{o.courier.message}</Text> : null}
              <Row style={{ marginTop: 10, gap: 8 }}>
                {o.courier.tracking ? <Btn label="Copy tracking" icon="copy-outline" kind="soft" small flex onPress={() => copy(o.courier!.tracking, 'Tracking copied')} /> : null}
                {o.courier.url ? <Btn label="Track" icon="open-outline" kind="soft" small flex onPress={() => Linking.openURL(o.courier!.url)} /> : null}
              </Row>
            </Card>
          </Section>
        ) : null}

        <Section title={`Items (${o.item_count})`}>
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
            <View style={{ marginTop: -4, marginBottom: 12 }}>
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

      <Modal visible={statusOpen} transparent animationType="slide" onRequestClose={() => setStatusOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.35)' }} onPress={() => setStatusOpen(false)} />
        <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '70%' }}>
          <Text style={{ fontSize: 18, fontWeight: '800', marginBottom: 12, color: C.ink }}>Move to</Text>
          <ScrollView>
            {(me?.statuses || []).filter((st) => st.key !== 'checkout-draft').map((st) => (
              <Pressable
                key={st.key}
                onPress={() => {
                  setStatusOpen(false);
                  a.status(o, st.key, st.label);
                }}
                style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center' }}
              >
                <Badge status={st.key} label={cleanLabel(st.label)} />
                {st.key === o.status ? <Ionicons name="checkmark" size={18} color={C.green} style={{ marginLeft: 'auto' }} /> : null}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={courierOpen} transparent animationType="slide" onRequestClose={() => setCourierOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.35)' }} onPress={() => setCourierOpen(false)} />
        <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', marginBottom: 12, color: C.ink }}>Send to courier</Text>
          {(me?.couriers || []).length > 1 ? (
            <View style={{ marginBottom: 12, marginHorizontal: -16 }}>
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
        </View>
      </Modal>
    </SafeAreaView>
  );
}
