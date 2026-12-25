import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money } from '../lib/format';
import { C, R } from '../lib/theme';
import type { Order } from '../lib/types';
import { Btn, Card, Divider, ErrorBox, Field, Loading, Row, Section, Sheet, Stepper, tap, toast } from '../ui/kit';

type Line = { key: string; item_id?: number; product_id: number; name: string; thumb: string; qty: number; price: string };
type PickProduct = { id: number; name: string; price: number; thumb: string; stock: number | null; instock: boolean };
type Geo = { districts: { n: string; b: string; i: number; z: string; t: [string, string, string][] }[]; fees: Record<string, number>; labels: Record<string, string> };

let geoCache: Geo | null = null;

export default function OrderForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';

  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [alt, setAlt] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [delivery, setDelivery] = useState('');
  const [discount, setDiscount] = useState('');
  const [district, setDistrict] = useState<number | null>(null);
  const [thana, setThana] = useState<number | null>(null);

  const [geo, setGeo] = useState<Geo | null>(geoCache);
  const [pickOpen, setPickOpen] = useState(false);
  const [distOpen, setDistOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);

  useEffect(() => {
    if (me?.geo && !geoCache) {
      api<Geo>('geo')
        .then((g) => {
          geoCache = g;
          setGeo(g);
        })
        .catch(() => {});
    }
  }, [me?.geo]);

  useEffect(() => {
    if (!editing) return;
    api<{ order: Order }>(`orders/${id}`)
      .then(({ order: o }) => {
        setOrder(o);
        setName(o.name);
        setPhone(o.phone);
        setAlt(o.alt_phone && o.alt_phone !== o.phone ? o.alt_phone : '');
        setAddress(o.address_1 || o.address);
        setCity(o.city || '');
        setNote(o.customer_note || '');
        setLines(o.items.map((it) => ({ key: 'i' + it.item_id, item_id: it.item_id, product_id: it.product_id, name: it.name, thumb: it.thumb, qty: it.qty, price: String(it.unit) })));
        setDelivery(String(Math.round(o.shipping)));
        setDiscount(o.discount ? String(Math.round(o.discount)) : '');
        if (o.geo && o.geo.d !== null && o.geo.d !== undefined) {
          setDistrict(o.geo.d);
          setThana(o.geo.t ?? null);
        }
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, [editing, id]);

  const dist = useMemo(() => (geo && district !== null ? geo.districts.find((d) => d.i === district) || null : null), [geo, district]);
  const zone = dist ? (thana !== null && dist.t[thana] ? dist.t[thana][2] : dist.z) : '';
  const zoneFee = zone && geo ? geo.fees[zone] : null;

  const gross = lines.reduce((a, l) => a + (Number(l.price) || 0) * l.qty, 0);
  const total = Math.max(0, gross - (Number(discount) || 0)) + (Number(delivery) || 0);

  const pickDistrict = (i: number) => {
    setDistrict(i);
    setThana(null);
    setDistOpen(false);
    const d = geo?.districts.find((x) => x.i === i);
    if (d && geo && !editing && !delivery) setDelivery(String(geo.fees[d.z] ?? ''));
    setTimeout(() => setThanaOpen(true), 350);
  };

  const pickThana = (ti: number) => {
    setThana(ti);
    setThanaOpen(false);
    if (dist) setCity(dist.t[ti][0]);
  };

  const addProduct = (p: PickProduct) => {
    setLines((ls) => {
      const found = ls.find((l) => l.product_id === p.id && !l.item_id);
      if (found) return ls.map((l) => (l === found ? { ...l, qty: l.qty + 1 } : l));
      return [...ls, { key: 'n' + p.id + '-' + Date.now(), product_id: p.id, name: p.name, thumb: p.thumb, qty: 1, price: String(p.price) }];
    });
    setPickOpen(false);
    toast('Added');
  };

  const save = async () => {
    if (!lines.length) return toast('Add at least one product');
    if (!name.trim() || !address.trim()) return toast('Name and address are needed');
    setSaving(true);
    const customer: Record<string, any> = { name: name.trim(), phone: phone.trim(), alt_phone: alt.trim(), address: address.trim(), city: city.trim(), note };
    if (geo && district !== null) {
      customer.district = String(district);
      customer.thana = thana === null ? '' : String(thana);
    }
    const items = lines.map((l) => ({ item_id: l.item_id || 0, product_id: l.product_id, qty: l.qty, price: l.price }));
    try {
      const r = await api<{ message: string; warning?: string; order: Order }>(editing ? `orders/${id}/edit` : 'orders', { body: { customer, items, delivery: Number(delivery) || 0, discount: Number(discount) || 0 } });
      tap('ok');
      toast(r.warning || r.message);
      if (editing) router.back();
      else router.replace(`/order/${r.order.id}`);
    } catch (e: any) {
      tap('warn');
      toast(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{ title: editing ? `Edit #${order?.number || ''}` : 'New order' }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
          <Section title="Customer">
            <Card>
              <Field label="Name" value={name} onChangeText={setName} placeholder="Customer name" />
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="01XXXXXXXXX" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Other phone" value={alt} onChangeText={setAlt} keyboardType="phone-pad" placeholder="Optional" />
                </View>
              </Row>
              <Field label="Address" value={address} onChangeText={setAddress} multiline placeholder="House, road, area" style={{ minHeight: 70 }} />
              {geo ? (
                <Row style={{ marginBottom: 14 }}>
                  <PickBox label="District" value={dist ? dist.n : 'Choose'} onPress={() => setDistOpen(true)} />
                  <PickBox label="Thana / area" value={dist && thana !== null && dist.t[thana] ? dist.t[thana][0] : dist ? 'Choose' : '–'} onPress={() => dist && setThanaOpen(true)} />
                </Row>
              ) : (
                <Field label="City / area" value={city} onChangeText={setCity} />
              )}
              {zone && geo ? (
                <Text style={{ color: C.muted, fontSize: 12, marginTop: -6, marginBottom: 12 }}>
                  {geo.labels[zone]} · delivery {money(zoneFee || 0, cur)}
                </Text>
              ) : null}
              <Field label="Note" value={note} onChangeText={setNote} placeholder="Note from the customer (optional)" />
            </Card>
          </Section>

          <Section
            title={`Products (${lines.reduce((a, l) => a + l.qty, 0)})`}
            right={
              <Pressable onPress={() => setPickOpen(true)} hitSlop={8}>
                <Text style={{ color: C.red, fontWeight: '700' }}>+ Add product</Text>
              </Pressable>
            }
          >
            <Card style={{ paddingVertical: 6 }}>
              {!lines.length ? (
                <Pressable onPress={() => setPickOpen(true)} style={{ paddingVertical: 22, alignItems: 'center', gap: 6 }}>
                  <Ionicons name="add-circle-outline" size={28} color={C.red} />
                  <Text style={{ color: C.muted }}>Add a product</Text>
                </Pressable>
              ) : null}
              {lines.map((l, i) => (
                <View key={l.key} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                  <Row style={{ alignItems: 'flex-start' }}>
                    {l.thumb ? <Image source={{ uri: l.thumb }} style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: C.soft }} /> : <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: C.soft }} />}
                    <Text style={{ flex: 1, color: C.ink, fontWeight: '600', lineHeight: 20 }} numberOfLines={2}>
                      {l.name}
                    </Text>
                    <Pressable onPress={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} hitSlop={8}>
                      <Ionicons name="trash-outline" size={19} color={C.red} />
                    </Pressable>
                  </Row>
                  <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
                    <Stepper value={l.qty} onChange={(n) => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, qty: n } : x)))} />
                    <Row style={{ gap: 6 }}>
                      <Text style={{ color: C.muted }}>{cur}</Text>
                      <TextInput
                        value={l.price}
                        onChangeText={(v) => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, price: v.replace(/[^\d.]/g, '') } : x)))}
                        keyboardType="numeric"
                        style={{ width: 84, height: 38, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 10, textAlign: 'right', fontWeight: '700', color: C.ink, backgroundColor: '#fff' }}
                      />
                      <Text style={{ color: C.muted, fontSize: 12 }}>each</Text>
                    </Row>
                  </Row>
                </View>
              ))}
            </Card>
          </Section>

          <Section title="Charges">
            <Card>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Field label="Delivery charge" value={delivery} onChangeText={(v) => setDelivery(v.replace(/[^\d.]/g, ''))} keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Discount" value={discount} onChangeText={(v) => setDiscount(v.replace(/[^\d.]/g, ''))} keyboardType="numeric" placeholder="0" />
                </View>
              </Row>
              {zoneFee !== null && zoneFee !== undefined && String(zoneFee) !== delivery ? (
                <Pressable onPress={() => setDelivery(String(zoneFee))} style={{ marginTop: -6, marginBottom: 10 }}>
                  <Text style={{ color: C.blue, fontWeight: '600', fontSize: 13 }}>Use {money(zoneFee, cur)} for this area</Text>
                </Pressable>
              ) : null}
              <Divider />
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: C.muted }}>Products</Text>
                <Text style={{ color: C.ink, fontWeight: '600' }}>{money(gross, cur)}</Text>
              </Row>
              <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
                <Text style={{ color: C.ink, fontWeight: '800', fontSize: 17 }}>Total (COD)</Text>
                <Text style={{ color: C.ink, fontWeight: '800', fontSize: 20 }}>{money(total, cur)}</Text>
              </Row>
            </Card>
          </Section>
          {order?.courier ? (
            <Text style={{ color: C.gold, fontSize: 13, marginBottom: 12 }}>This order is already with {order.courier.label}. If the total changes, update the COD in the courier panel too.</Text>
          ) : null}
        </ScrollView>
        <View style={{ padding: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: '#fff' }}>
          <Btn label={editing ? `Save changes · ${money(total, cur)}` : `Create order · ${money(total, cur)}`} kind="dark" icon="checkmark" loading={saving} onPress={save} />
        </View>
      </KeyboardAvoidingView>

      <ProductPicker visible={pickOpen} onClose={() => setPickOpen(false)} onPick={addProduct} cur={cur} />

      <ListPicker
        visible={distOpen}
        title="District"
        items={(geo?.districts || []).map((d) => ({ key: d.i, label: d.n, sub: d.b }))}
        onClose={() => setDistOpen(false)}
        onPick={(k) => pickDistrict(Number(k))}
      />
      <ListPicker
        visible={thanaOpen}
        title={dist ? `Thana in ${dist.n}` : 'Thana'}
        items={(dist?.t || []).map((t, ti) => ({ key: ti, label: t[0], sub: t[1] }))}
        onClose={() => setThanaOpen(false)}
        onPick={(k) => pickThana(Number(k))}
      />
    </SafeAreaView>
  );
}

function PickBox({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, gap: 6 }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted }}>{label}</Text>
      <View style={{ height: 48, borderWidth: 1, borderColor: C.line, borderRadius: R.md, backgroundColor: '#fff', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, color: value === 'Choose' || value === '–' ? C.faint : C.ink, fontSize: 15 }} numberOfLines={1}>
          {value}
        </Text>
        <Ionicons name="chevron-down" size={16} color={C.faint} />
      </View>
    </Pressable>
  );
}

function ListPicker({ visible, title, items, onClose, onPick }: { visible: boolean; title: string; items: { key: number | string; label: string; sub?: string }[]; onClose: () => void; onPick: (k: number | string) => void }) {
  const [q, setQ] = useState('');
  const list = q ? items.filter((it) => (it.label + ' ' + (it.sub || '')).toLowerCase().includes(q.toLowerCase())) : items;
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={C.faint} style={{ height: 44, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 12, marginBottom: 6, color: C.ink }} />
      {list.map((it) => (
        <Pressable
          key={String(it.key)}
          onPress={() => {
            setQ('');
            onPick(it.key);
          }}
          style={{ paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row' }}
        >
          <Text style={{ color: C.ink, fontSize: 15, flex: 1 }}>{it.label}</Text>
          {it.sub ? <Text style={{ color: C.muted }}>{it.sub}</Text> : null}
        </Pressable>
      ))}
    </Sheet>
  );
}

function ProductPicker({ visible, onClose, onPick, cur }: { visible: boolean; onClose: () => void; onPick: (p: PickProduct) => void; cur: string }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<PickProduct[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setBusy(true);
    const t = setTimeout(() => {
      api<{ products: PickProduct[] }>('order-products', { query: { q } })
        .then((r) => setList(r.products))
        .catch((e) => toast(e.message))
        .finally(() => setBusy(false));
    }, 300);
    return () => clearTimeout(t);
  }, [q, visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Add product">
      <TextInput value={q} onChangeText={setQ} placeholder="Search by name or SKU" placeholderTextColor={C.faint} style={{ height: 44, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 12, marginBottom: 6, color: C.ink }} />
      {busy && !list.length ? <ActivityIndicator color={C.red} style={{ marginVertical: 20 }} /> : null}
      {list.map((p) => (
        <Pressable key={p.id} onPress={() => onPick(p)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={{ uri: p.thumb }} style={{ width: 42, height: 42, borderRadius: 9, backgroundColor: C.soft }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.ink, fontWeight: '600' }} numberOfLines={2}>
              {p.name}
            </Text>
            <Text style={{ color: p.instock ? C.muted : C.red, fontSize: 12, marginTop: 2 }}>{p.instock ? (p.stock !== null ? `${p.stock} in stock` : 'In stock') : 'Out of stock'}</Text>
          </View>
          <Text style={{ fontWeight: '700', color: C.ink }}>{money(p.price, cur)}</Text>
        </Pressable>
      ))}
    </Sheet>
  );
}
