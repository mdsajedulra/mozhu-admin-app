import React, { useState } from 'react';
import { Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money } from '../lib/format';
import { C, R } from '../lib/theme';
import { useLoad } from '../lib/use-load';
import { Btn, Card, Chips, Empty, ErrorBox, Field, Loading, Row, Section, tap, toast } from '../ui/kit';

type Line = { date: string; type: 'opening' | 'in' | 'return' | 'payment' | 'sold'; text: string; qty: number; price?: number; amount: number; balance: number; note?: string; id: string };
type Ledger = {
  supplier: { id: string; name: string; phone: string };
  start: string;
  basis: 'received' | 'sold';
  due: number;
  lines: Line[];
  stock: { id: number; name: string; in: number; returned: number; sold: number; left: number }[];
  books: { id: number; name: string }[];
};

const TYPES: Record<Line['type'], { label: string; fg: string; bg: string }> = {
  opening: { label: 'Opening', fg: C.muted, bg: C.soft },
  in: { label: 'Books in', fg: C.blue, bg: C.blueSoft },
  return: { label: 'Returned', fg: C.gold, bg: C.goldSoft },
  payment: { label: 'Payment', fg: C.green, bg: C.greenSoft },
  sold: { label: 'Sold', fg: C.muted, bg: C.soft },
};

const todayBD = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

export default function Suppliers() {
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  const { data, error, loading, refreshing, refresh, reload } = useLoad<{ suppliers: Ledger[]; total: number }>(() => api('ledgers'));
  const [open, setOpen] = useState<Ledger | null>(null);
  const [kind, setKind] = useState<'in' | 'return' | 'payment'>('in');
  const [book, setBook] = useState('');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayBD());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState<Record<string, boolean>>({});

  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error} onRetry={reload} />;

  const start = (l: Ledger, k: 'in' | 'return' | 'payment') => {
    setKind(k);
    setBook(String(l.books[0]?.id || ''));
    setQty('');
    setPrice('');
    setAmount('');
    setNote('');
    setDate(todayBD());
    setOpen(l);
  };

  const submit = async () => {
    if (!open) return;
    setBusy(true);
    try {
      if (kind === 'payment') await api(`suppliers/${open.supplier.id}/payments`, { body: { amount, date, note } });
      else await api(`suppliers/${open.supplier.id}/receipts`, { body: { product: book, qty, unit_cost: price, date, note, type: kind } });
      tap('ok');
      toast(kind === 'payment' ? 'Payment added' : kind === 'return' ? 'Return added' : 'Books in added');
      setOpen(null);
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
        {!data.suppliers.length ? (
          <Empty icon="people-outline" title="No suppliers yet" text="Add suppliers on the website: Product Glide → Suppliers." />
        ) : (
          <>
            <View style={{ backgroundColor: C.ink, borderRadius: R.xl, padding: 20, marginBottom: 18 }}>
              <Text style={{ color: 'rgba(255,255,255,.7)', fontWeight: '700', fontSize: 12, letterSpacing: 0.6 }}>YOU OWE IN TOTAL</Text>
              <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 4 }}>{money(data.total, cur)}</Text>
              <View style={{ marginTop: 10, gap: 6 }}>
                {data.suppliers.map((l) => (
                  <Row key={l.supplier.id} style={{ justifyContent: 'space-between' }}>
                    <Text style={{ color: 'rgba(255,255,255,.85)' }}>{l.supplier.name}</Text>
                    <Text style={{ color: '#fff', fontWeight: '700' }}>{money(l.due, cur)}</Text>
                  </Row>
                ))}
              </View>
            </View>

            {data.suppliers.map((l) => {
              const stock = l.stock.filter((b) => b.in || b.returned);
              const lines = more[l.supplier.id] ? l.lines : l.lines.slice(0, 10);
              return (
                <Section key={l.supplier.id}>
                  <Card style={{ padding: 0, overflow: 'hidden' }}>
                    <View style={{ padding: 16 }}>
                      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{l.supplier.name}</Text>
                          <Text style={{ color: C.muted, marginTop: 2, fontSize: 12 }}>{l.basis === 'received' ? 'You owe for books received' : 'You owe for books sold'}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ fontSize: 24, fontWeight: '800', color: l.due > 0 ? C.red : C.green }}>{money(l.due, cur)}</Text>
                          <Text style={{ color: C.muted, fontSize: 12 }}>you owe now</Text>
                        </View>
                      </Row>
                      <Row style={{ marginTop: 14, gap: 8 }}>
                        <Btn label="Books in" icon="arrow-down-circle-outline" kind="soft" small flex onPress={() => start(l, 'in')} />
                        <Btn label="Return" icon="arrow-up-circle-outline" kind="soft" small flex onPress={() => start(l, 'return')} />
                        <Btn label="Payment" icon="cash-outline" kind="dark" small flex onPress={() => start(l, 'payment')} />
                      </Row>
                      {stock.length ? (
                        <View style={{ marginTop: 12, gap: 6 }}>
                          {stock.map((b) => (
                            <Row key={b.id} style={{ justifyContent: 'space-between', backgroundColor: C.soft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 }}>
                              <Text style={{ flex: 1, color: C.ink, fontSize: 13 }} numberOfLines={1}>
                                {b.name}
                              </Text>
                              <Text style={{ fontWeight: '700', color: C.ink, fontSize: 13 }}>{b.left} in hand</Text>
                            </Row>
                          ))}
                        </View>
                      ) : null}
                    </View>
                    <View style={{ borderTopWidth: 1, borderTopColor: C.line }}>
                      {lines.map((x, i) => {
                        const t = TYPES[x.type];
                        return (
                          <View key={i} style={{ paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: '#F4EFE6' }}>
                            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <View style={{ flex: 1, paddingRight: 10 }}>
                                <Row style={{ gap: 6 }}>
                                  <View style={{ backgroundColor: t.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                                    <Text style={{ color: t.fg, fontSize: 11, fontWeight: '700' }}>{t.label}</Text>
                                  </View>
                                  <Text style={{ color: C.faint, fontSize: 12 }}>{x.date}</Text>
                                </Row>
                                {x.type !== 'payment' && x.type !== 'opening' ? (
                                  <Text style={{ color: C.ink, marginTop: 4, fontSize: 13 }} numberOfLines={2}>
                                    {x.text}
                                    {x.type !== 'sold' && x.qty ? ` × ${x.qty}` : ''}
                                  </Text>
                                ) : null}
                                {x.note ? <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{x.note}</Text> : null}
                              </View>
                              <View style={{ alignItems: 'flex-end' }}>
                                {x.amount ? (
                                  <Text style={{ fontWeight: '700', color: x.amount > 0 ? C.red : C.green }}>
                                    {x.amount > 0 ? '+' : '−'}
                                    {money(Math.abs(x.amount), cur)}
                                  </Text>
                                ) : (
                                  <Text style={{ color: C.faint }}>{x.type === 'sold' ? `${x.qty} copies` : '—'}</Text>
                                )}
                                <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>owe {money(x.balance, cur)}</Text>
                              </View>
                            </Row>
                          </View>
                        );
                      })}
                      {l.lines.length > 10 ? (
                        <Pressable onPress={() => setMore((c) => ({ ...c, [l.supplier.id]: !c[l.supplier.id] }))} style={{ padding: 14, alignItems: 'center', borderTopWidth: 1, borderTopColor: C.line }}>
                          <Text style={{ color: C.red, fontWeight: '700' }}>{more[l.supplier.id] ? 'Show fewer' : 'Show all entries'}</Text>
                        </Pressable>
                      ) : null}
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
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, marginBottom: 12 }}>{open?.supplier.name}</Text>
          <View style={{ marginHorizontal: -16, marginBottom: 14 }}>
            <Chips
              items={[
                { key: 'in', label: 'Books in' },
                { key: 'return', label: 'Return to supplier' },
                { key: 'payment', label: 'Payment' },
              ]}
              value={kind}
              onChange={(k) => setKind(k as any)}
            />
          </View>
          {kind !== 'payment' ? (
            <>
              <View style={{ marginHorizontal: -16, marginBottom: 12 }}>
                <Chips items={(open?.books || []).map((b) => ({ key: String(b.id), label: b.name }))} value={book} onChange={setBook} />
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
            <Field label="Amount paid" keyboardType="numeric" value={amount} onChangeText={setAmount} />
          )}
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Field label="Date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" />
            </View>
            <View style={{ flex: 1.4 }}>
              <Field label="Note" value={note} onChangeText={setNote} placeholder="Optional" />
            </View>
          </Row>
          <Btn label="Add" kind="dark" loading={busy} onPress={submit} />
        </View>
      </Modal>
    </>
  );
}
