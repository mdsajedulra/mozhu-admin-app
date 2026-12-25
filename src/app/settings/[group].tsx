import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { C, R } from '../../lib/theme';
import { Btn, Card, Chips, ErrorBox, Field, Loading, Row, tap, toast } from '../../ui/kit';
import type { Group } from './index';

export default function SettingsGroup() {
  const { group } = useLocalSearchParams<{ group: string }>();
  const [g, setG] = useState<Group | null>(null);
  const [vals, setVals] = useState<Record<string, any>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<{ key: string; label: string }[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const r = await api<{ groups: Group[] }>('settings');
        const found = r.groups.find((x) => x.id === group) || null;
        setG(found);
        setVals(found?.values || {});
        if (found?.fields.some((f: any) => f.type === 'product')) {
          const p = await api<{ products: { id: number; name: string }[] }>('products', { query: { status: 'publish' } });
          setProducts(p.products.map((x) => ({ key: String(x.id), label: x.name })));
        }
      } catch (e: any) {
        setError(e.message);
      }
    })();
  }, [group]);

  const set = (k: string, v: any) => setVals((c) => ({ ...c, [k]: v }));

  const pick = async (key: string) => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (r.canceled || !r.assets?.length) return;
    const a = r.assets[0];
    try {
      const form = new FormData();
      const name = a.fileName || `image-${Date.now()}.jpg`;
      if (Platform.OS === 'web') form.append('file', await (await fetch(a.uri)).blob(), name);
      else form.append('file', { uri: a.uri, name, type: a.mimeType || 'image/jpeg' } as any);
      const up = await api<{ id: number; url: string }>('media', { form, method: 'POST' });
      set(key, { id: up.id, url: up.url });
    } catch (e: any) {
      toast(e.message);
    }
  };

  const save = async () => {
    if (!g) return;
    setSaving(true);
    try {
      const out: Record<string, any> = {};
      for (const f of g.fields) {
        const v = vals[f.key];
        out[f.key] = f.type === 'image' || f.type === 'product' ? (v && typeof v === 'object' ? v.id : v) : v;
      }
      const r = await api<{ message: string; values: Record<string, any> }>(`settings/${g.id}`, { body: { values: out } });
      setVals(r.values);
      tap('ok');
      toast('Saved');
    } catch (e: any) {
      toast(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorBox message={error} />;
  if (!g) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: g.title }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        {g.help ? <Text style={{ color: C.muted, marginBottom: 12 }}>{g.help}</Text> : null}
        <Card>
          {g.fields.map((f: any) => {
            const v = vals[f.key];
            if (f.type === 'toggle') {
              return (
                <Row key={f.key} style={{ justifyContent: 'space-between', marginBottom: 16 }}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={{ color: C.ink, fontWeight: '600' }}>{f.label}</Text>
                    {f.help ? <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{f.help}</Text> : null}
                  </View>
                  <Switch value={!!v} onValueChange={(x) => set(f.key, x)} trackColor={{ true: C.green, false: C.line }} thumbColor="#fff" />
                </Row>
              );
            }
            if (f.type === 'select') {
              return (
                <View key={f.key} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 }}>{f.label}</Text>
                  <View style={{ marginHorizontal: -16 }}>
                    <Chips items={(f.options || []).map((o: any) => ({ key: String(o.value), label: o.label }))} value={String(v ?? '')} onChange={(k) => set(f.key, k)} />
                  </View>
                </View>
              );
            }
            if (f.type === 'image') {
              return (
                <View key={f.key} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 }}>{f.label}</Text>
                  <Pressable onPress={() => pick(f.key)}>
                    {v?.url ? (
                      <Image source={{ uri: v.url }} style={{ width: '100%', height: 150, borderRadius: R.md, backgroundColor: C.soft }} resizeMode="cover" />
                    ) : (
                      <View style={{ height: 120, borderRadius: R.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: C.muted, fontWeight: '600' }}>Choose image</Text>
                      </View>
                    )}
                  </Pressable>
                  <Text style={{ color: C.faint, fontSize: 12, marginTop: 6 }}>Tap to change</Text>
                </View>
              );
            }
            if (f.type === 'product') {
              return (
                <View key={f.key} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 }}>{f.label}</Text>
                  <View style={{ marginHorizontal: -16 }}>
                    <Chips items={[{ key: '0', label: 'None' }, ...products]} value={String(v?.id ?? v ?? '0')} onChange={(k) => set(f.key, { id: Number(k), name: '' })} />
                  </View>
                </View>
              );
            }
            return (
              <Field
                key={f.key}
                label={f.label}
                help={f.help}
                value={v === undefined || v === null ? '' : String(v)}
                onChangeText={(x) => set(f.key, x)}
                multiline={f.type === 'textarea'}
                keyboardType={f.type === 'number' ? 'numeric' : f.type === 'url' ? 'url' : 'default'}
                autoCapitalize={f.type === 'url' ? 'none' : 'sentences'}
              />
            );
          })}
        </Card>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 28, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
        <Btn label="Save" icon="checkmark" kind="dark" loading={saving} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}
