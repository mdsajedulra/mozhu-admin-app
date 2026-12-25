import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { C, R } from '../../lib/theme';
import type { Product } from '../../lib/types';
import { Btn, Card, Chips, ErrorBox, Field, Loading, Row, Section, tap, toast } from '../../ui/kit';

type Sup = { id: string; name: string };

export default function ProductEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const [p, setP] = useState<Partial<Product>>({ status: 'draft', manage_stock: true });
  const [sups, setSups] = useState<Sup[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [prod, s] = await Promise.all([isNew ? Promise.resolve(null) : api<{ product: Product }>(`products/${id}`), api<{ suppliers: Sup[] }>('suppliers').catch(() => ({ suppliers: [] }))]);
        if (prod) setP(prod.product);
        setSups(s.suppliers);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isNew]);

  const set = (k: keyof Product, v: any) => setP((c) => ({ ...c, [k]: v }));

  const pickImage = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: true });
    if (r.canceled || !r.assets?.length) return;
    const asset = r.assets[0];
    setUploading(true);
    try {
      const form = new FormData();
      const name = asset.fileName || `photo-${Date.now()}.jpg`;
      if (Platform.OS === 'web') {
        const blob = await (await fetch(asset.uri)).blob();
        form.append('file', blob, name);
      } else {
        form.append('file', { uri: asset.uri, name, type: asset.mimeType || 'image/jpeg' } as any);
      }
      const up = await api<{ id: number; url: string }>('media', { form, method: 'POST' });
      setP((c) => ({ ...c, image_id: up.id, image: up.url }));
      tap('ok');
    } catch (e: any) {
      toast(e.message);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!p.name?.trim()) {
      toast('Write the product name');
      return;
    }
    setSaving(true);
    try {
      const body = {
        name: p.name,
        status: p.status,
        regular_price: p.regular_price ?? '',
        sale_price: p.sale_price ?? '',
        manage_stock: !!p.manage_stock,
        stock: p.manage_stock ? (p.stock ?? '') : undefined,
        stock_status: p.manage_stock ? undefined : p.stock_status || 'instock',
        sku: p.sku ?? '',
        short_description: p.short_description ?? '',
        image_id: p.image_id ?? 0,
        cost: p.cost ?? '',
        supplier: p.supplier ?? '',
      };
      const r = await api<{ message: string; product: Product }>(isNew ? 'products' : `products/${id}`, { body });
      tap('ok');
      toast(r.message);
      if (isNew) router.replace(`/product/${r.product.id}`);
      else setP(r.product);
    } catch (e: any) {
      toast(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const variable = p.type === 'variable' || p.type === 'grouped';

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: isNew ? 'New product' : 'Edit product' }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={pickImage} style={{ alignSelf: 'center', marginBottom: 18 }}>
          {p.image ? (
            <Image source={{ uri: p.image }} style={{ width: 160, height: 160, borderRadius: R.lg, backgroundColor: C.soft }} />
          ) : (
            <View style={{ width: 160, height: 160, borderRadius: R.lg, backgroundColor: '#fff', borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Ionicons name="image-outline" size={34} color={C.faint} />
              <Text style={{ color: C.muted, fontWeight: '600' }}>Add photo</Text>
            </View>
          )}
          <View style={{ position: 'absolute', right: -6, bottom: -6, backgroundColor: C.ink, borderRadius: 18, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={uploading ? 'hourglass' : 'camera'} size={18} color="#fff" />
          </View>
        </Pressable>

        <Section title="Basics">
          <Card>
            <Field label="Name" value={p.name || ''} onChangeText={(v) => set('name', v)} placeholder="Product name" />
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 }}>Visibility</Text>
            <View style={{ marginHorizontal: -16, marginBottom: 14 }}>
              <Chips
                items={[
                  { key: 'publish', label: 'Live' },
                  { key: 'draft', label: 'Draft' },
                  { key: 'private', label: 'Hidden' },
                ]}
                value={p.status || 'draft'}
                onChange={(k) => set('status', k)}
              />
            </View>
            <Field label="Short description" value={p.short_description || ''} onChangeText={(v) => set('short_description', v)} multiline />
            <Field label="SKU" value={p.sku || ''} onChangeText={(v) => set('sku', v)} autoCapitalize="none" />
          </Card>
        </Section>

        <Section title="Price">
          <Card>
            {variable ? (
              <Text style={{ color: C.muted }}>This product has variations. Change its prices on the website.</Text>
            ) : (
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Field label="Regular price" keyboardType="numeric" value={p.regular_price || ''} onChangeText={(v) => set('regular_price', v)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Sale price" keyboardType="numeric" value={p.sale_price || ''} onChangeText={(v) => set('sale_price', v)} placeholder="Optional" />
                </View>
              </Row>
            )}
            <Field label="Cost price (what you pay)" keyboardType="numeric" value={p.cost === null || p.cost === undefined ? '' : String(p.cost)} onChangeText={(v) => set('cost', v)} help="Used for profit and supplier accounts. Never shown to customers." />
          </Card>
        </Section>

        <Section title="Stock">
          <Card>
            <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ color: C.ink, fontWeight: '600' }}>Track stock quantity</Text>
              <Switch value={!!p.manage_stock} onValueChange={(v) => set('manage_stock', v)} trackColor={{ true: C.green, false: C.line }} thumbColor="#fff" />
            </Row>
            {p.manage_stock ? (
              <Field label="In stock" keyboardType="numeric" value={p.stock === null || p.stock === undefined ? '' : String(p.stock)} onChangeText={(v) => set('stock', v === '' ? null : Number(v.replace(/\D/g, '')))} />
            ) : (
              <View style={{ marginHorizontal: -16 }}>
                <Chips
                  items={[
                    { key: 'instock', label: 'In stock' },
                    { key: 'outofstock', label: 'Out of stock' },
                    { key: 'onbackorder', label: 'Pre-order' },
                  ]}
                  value={p.stock_status || 'instock'}
                  onChange={(k) => set('stock_status', k)}
                />
              </View>
            )}
          </Card>
        </Section>

        {sups.length ? (
          <Section title="Supplier">
            <Card>
              <View style={{ marginHorizontal: -16 }}>
                <Chips items={[{ key: '', label: 'None' }, ...sups.map((x) => ({ key: x.id, label: x.name }))]} value={p.supplier || ''} onChange={(k) => set('supplier', k)} />
              </View>
              {p.is_combo ? <Text style={{ color: C.muted, marginTop: 10, fontSize: 12 }}>This is a combo. Leave it on None and it is counted by its books.</Text> : null}
            </Card>
          </Section>
        ) : null}

        {p.link && !isNew ? <Btn label="View on website" icon="open-outline" kind="ghost" onPress={() => Linking.openURL(p.link!)} /> : null}
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 28, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
        <Btn label={isNew ? 'Add product' : 'Save changes'} icon="checkmark" kind="dark" loading={saving} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}
