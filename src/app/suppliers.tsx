import React, { useState } from 'react';
import { Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money } from '../lib/format';
import { C, R } from '../lib/theme';
import { useLoad } from '../lib/use-load';
import { Btn, Card, Chips, Divider, Empty, ErrorBox, Field, Loading, Pill, Row, Section, tap, toast } from '../ui/kit';

type Rep = {
  from: string;
  to: string;
  suppliers: {
    id: string;
    name: string;
    basis: 'sold' | 'received';
    start: string;
    opening: number;
    qty: number;
    sales: number;
    cost: number;
    paid: number;
    paid_all: number;
    owed_all: number;
    recv_all: number;
    recv_qty_all: number;
    due: number;
    products: { id: number; name: string; qty: number; sales: number; cost: number }[];
  }[];
};
type Sup = {
  id: string;
  name: string;
  products: { id: number; name: string }[];
  payments: { id: string; amount: number; date: string; note: string }[];
  receipts: { id: string; name: string; qty: number; unit_cost: number; total: number; date: string; note: string; product: number }[];
};

const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

export default function Suppliers() {
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  const { data, error, loading, refreshing, refresh, reload } = useLoad<{ rep: Rep; sups: Sup[] }>(async () => {
    const [rep, s] = await Promise.all([api<Rep>('suppliers/report'), api<{ suppliers: Sup[] }>('suppliers')]);
    return { rep, sups: s.suppliers };
  });
  const [open, setOpen] = useState<{ kind: 'pay' | 'rcv'; sup: Sup } | null>(null);
  const [tab, setTab] = useState<Record<string, string>>({});
  const [amount, setAmount] = useState('');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [book, setBook] = useState('');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error} onRetry={reload} />;
  const total = data.rep.suppliers.reduce((a, s) => a + s.due, 0);

  const submit = async () => {
    if (!open) return;
    setBusy(true);
    try {
      if (open.kind === 'pay') await api(`suppliers/${open.sup.id}/payments`, { body: { amount, date, note } });
      else await api(`suppliers/${open.sup.id}/receipts`, { body: { product: book || open.sup.products[0]?.id, qty, unit_cost: price, date, note } });
      tap('ok');
      toast(open.kind === 'pay' ? 'Payment saved' : 'Delivery saved');
      setOpen(null);
      setAmount('');
      setQty('');
      setPrice('');
      setNote('');
      refresh();
    } catch (e: any) {
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.red} />}>
        {!data.rep.suppliers.length ? (
          <Empty icon="people-outline" title="No suppliers yet" text="Add suppliers on the website: Product Glide → Suppliers." />
        ) : (
          <>
            <View style={{ backgroundColor: C.ink, borderRadius: R.xl, padding: 20, marginBottom: 18 }}>
              <Text style={{ color: 'rgba(255,255,255,.7)', fontWeight: '700', fontSize: 12, letterSpacing: 0.6 }}>YOU OWE SUPPLIERS</Text>
              <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 4 }}>{money(total, cur)}</Text>
              <View style={{ marginTop: 10, gap: 6 }}>
                {data.rep.suppliers.map((s) => (
                  <Row key={s.id} style={{ justifyContent: 'space-between' }}>
                    <Text style={{ color: 'rgba(255,255,255,.85)' }}>{s.name}</Text>
                    <Text style={{ color: '#fff', fontWeight: '700' }}>{money(s.due, cur)}</Text>
                  </Row>
                ))}
              </View>
            </View>

            {data.rep.suppliers.map((r) => {
              const sup = data.sups.find((x) => x.id === r.id);
              const t = tab[r.id] || 'rcv';
              return (
                <Section key={r.id}>
                  <Card style={{ padding: 0, overflow: 'hidden' }}>
                    <View style={{ padding: 16 }}>
                      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{r.name}</Text>
                          <Text style={{ color: C.muted, marginTop: 2, fontSize: 12 }}>
                            Since {r.start} · {r.basis === 'received' ? 'by books received' : 'by books sold'}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ fontSize: 22, fontWeight: '800', color: r.due > 0 ? C.red : C.green }}>{money(r.due, cur)}</Text>
                          <Text style={{ color: C.muted, fontSize: 12 }}>you owe</Text>
                        </View>
                      </Row>
                      <Row style={{ marginTop: 14, gap: 8, flexWrap: 'wrap' }}>
                        {r.opening ? <Pill text={`Opening ${money(r.opening, cur)}`} /> : null}
                        {r.basis === 'received' ? <Pill text={`Received ${money(r.recv_all, cur)} · ${r.recv_qty_all} copies`} fg={C.blue} bg={C.blueSoft} /> : <Pill text={`Sold at cost ${money(r.owed_all, cur)}`} fg={C.blue} bg={C.blueSoft} />}
                        <Pill text={`Paid ${money(r.paid_all, cur)}`} fg={C.green} bg={C.greenSoft} />
                        <Pill text={`Sold this month ${r.qty}`} />
                      </Row>
                      <Row style={{ marginTop: 14, gap: 8 }}>
                        <Btn label="Add delivery" icon="cube-outline" kind="soft" small flex onPress={() => sup && (setBook(String(sup.products[0]?.id || '')), setOpen({ kind: 'rcv', sup }))} />
                        <Btn label="Add payment" icon="cash-outline" kind="dark" small flex onPress={() => sup && setOpen({ kind: 'pay', sup })} />
                      </Row>
                    </View>
                    <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
                      <Chips
                        items={[
                          { key: 'rcv', label: 'Deliveries' },
                          { key: 'pay', label: 'Payments' },
                          { key: 'sold', label: 'Sold this month' },
                        ]}
                        value={t}
                        onChange={(k) => setTab((c) => ({ ...c, [r.id]: k }))}
                      />
                      <View style={{ padding: 16, paddingTop: 8 }}>
                        {t === 'rcv' &&
                          (sup?.receipts.length ? (
                            sup.receipts.map((x, i) => (
                              <View key={x.id}>
                                {i ? <Divider /> : null}
                                <Row style={{ justifyContent: 'space-between' }}>
                                  <View style={{ flex: 1 }}>
                                    <Text style={{ fontWeight: '600', color: C.ink }} numberOfLines={1}>
                                      {x.name} × {x.qty}
                                    </Text>
                                    <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>
                                      {x.date}
                                      {x.note ? ' · ' + x.note : ''}
                                    </Text>
                                  </View>
                                  <Text style={{ fontWeight: '700', color: C.ink }}>{money(x.total, cur)}</Text>
                                </Row>
                              </View>
                            ))
                          ) : (
                            <Text style={{ color: C.muted, paddingVertical: 10 }}>No deliveries yet.</Text>
                          ))}
                        {t === 'pay' &&
                          (sup?.payments.length ? (
                            sup.payments.map((x, i) => (
                              <View key={x.id}>
                                {i ? <Divider /> : null}
                                <Row style={{ justifyContent: 'space-between' }}>
                                  <View style={{ flex: 1 }}>
                                    <Text style={{ fontWeight: '600', color: C.ink }}>{x.date}</Text>
                                    {x.note ? <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{x.note}</Text> : null}
                                  </View>
                                  <Text style={{ fontWeight: '700', color: C.green }}>{money(x.amount, cur)}</Text>
                                </Row>
                              </View>
                            ))
                          ) : (
                            <Text style={{ color: C.muted, paddingVertical: 10 }}>No payments yet.</Text>
                          ))}
                        {t === 'sold' &&
                          (r.products.length ? (
                            r.products.map((x, i) => (
                              <View key={x.id}>
                                {i ? <Divider /> : null}
                                <Row style={{ justifyContent: 'space-between' }}>
                                  <Text style={{ flex: 1, color: C.ink }} numberOfLines={1}>
                                    {x.name}
                                  </Text>
                                  <Text style={{ color: C.muted, fontWeight: '700' }}>{x.qty}</Text>
                                </Row>
                              </View>
                            ))
                          ) : (
                            <Text style={{ color: C.muted, paddingVertical: 10 }}>No sales this month.</Text>
                          ))}
                      </View>
                    </View>
                  </Card>
                </Section>
              );
            })}
          </>
        )}
      </ScrollView>

      <Modal visible={!!open} transparent animationType="slide" onRequestClose={() => setOpen(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.35)' }} onPress={() => setOpen(null)} />
        <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 30 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, marginBottom: 14 }}>
            {open?.kind === 'pay' ? 'Payment to ' : 'Books received from '}
            {open?.sup.name}
          </Text>
          {open?.kind === 'rcv' ? (
            <>
              <View style={{ marginHorizontal: -16, marginBottom: 12 }}>
                <Chips items={(open.sup.products || []).map((p) => ({ key: String(p.id), label: p.name }))} value={book} onChange={setBook} />
              </View>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Field label="Copies" keyboardType="numeric" value={qty} onChangeText={setQty} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Price per copy" keyboardType="numeric" value={price} onChangeText={setPrice} placeholder="Cost price" />
                </View>
              </Row>
            </>
          ) : (
            <Field label="Amount" keyboardType="numeric" value={amount} onChangeText={setAmount} />
          )}
          <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          <Field label="Note" value={note} onChangeText={setNote} placeholder={open?.kind === 'pay' ? 'bKash, cash, bank…' : 'Challan no…'} />
          <Btn label="Save" kind="dark" loading={busy} onPress={submit} />
        </View>
      </Modal>
    </>
  );
}
