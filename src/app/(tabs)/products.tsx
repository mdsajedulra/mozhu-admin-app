import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, RefreshControl, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { money } from '../../lib/format';
import { C, R } from '../../lib/theme';
import type { Product } from '../../lib/types';
import { Btn, Card, Chips, Empty, ErrorBox, Loading, Pill, Row, s } from '../../ui/kit';

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'publish', label: 'Live' },
  { key: 'draft', label: 'Draft' },
  { key: 'private', label: 'Hidden' },
  { key: 'outofstock', label: 'Out of stock' },
];

export default function Products() {
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  const [list, setList] = useState<Product[]>([]);
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (p = 1, mode: 'load' | 'refresh' | 'more' | 'quiet' = 'load') => {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      try {
        const r = await api<{ products: Product[]; pages: number }>('products', { query: { q: query, status: filter, page: p } });
        setList((c) => (p === 1 ? r.products : [...c, ...r.products]));
        setPage(p);
        setPages(r.pages || 1);
        setError('');
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [query, filter],
  );
  useEffect(() => {
    load(1);
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      load(1, 'quiet');
    }, [load]),
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.h1}>Products</Text>
          <Btn label="Add" icon="add" small onPress={() => router.push('/product/new')} />
        </Row>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: R.md, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, marginTop: 12 }}>
          <Ionicons name="search" size={18} color={C.faint} />
          <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => setQuery(q.trim())} returnKeyType="search" placeholder="Search products" placeholderTextColor={C.faint} style={{ flex: 1, height: 46, paddingHorizontal: 10, fontSize: 15, color: C.ink }} />
        </View>
      </View>
      <Chips items={FILTERS} value={filter} onChange={setFilter} />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => load(1)} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh')} tintColor={C.red} />}
          onEndReached={() => page < pages && load(page + 1, 'more')}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Empty icon="book-outline" title="No products" />}
          renderItem={({ item: p }) => (
            <Card style={{ marginBottom: 10, padding: 12 }} onPress={() => router.push(`/product/${p.id}`)}>
              <Row style={{ alignItems: 'flex-start' }}>
                {p.image ? <Image source={{ uri: p.image }} style={{ width: 64, height: 64, borderRadius: 12, backgroundColor: C.soft }} /> : <View style={{ width: 64, height: 64, borderRadius: 12, backgroundColor: C.soft }} />}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: C.ink, fontSize: 15 }} numberOfLines={2}>
                    {p.name}
                  </Text>
                  <Row style={{ marginTop: 6, gap: 8 }}>
                    <Text style={{ fontWeight: '800', color: C.ink }}>{p.price ? money(p.price, cur) : '–'}</Text>
                    {p.sale_price ? <Text style={{ color: C.faint, textDecorationLine: 'line-through' }}>{money(p.regular_price, cur)}</Text> : null}
                  </Row>
                  <Row style={{ marginTop: 8, gap: 6, flexWrap: 'wrap' }}>
                    {p.status !== 'publish' ? <Pill text={p.status === 'draft' ? 'Draft' : 'Hidden'} fg={C.gold} bg={C.goldSoft} /> : null}
                    {p.stock_status === 'outofstock' ? (
                      <Pill text="Out of stock" fg={C.red} bg={C.redSoft} />
                    ) : p.manage_stock ? (
                      <Pill text={`${p.stock ?? 0} in stock`} fg={C.green} bg={C.greenSoft} />
                    ) : (
                      <Pill text="In stock" fg={C.green} bg={C.greenSoft} />
                    )}
                    {p.is_combo ? <Pill text="Combo" /> : null}
                    <Pill text={`${p.total_sales} sold`} />
                  </Row>
                </View>
              </Row>
            </Card>
          )}
        />
      )}
    </SafeAreaView>
  );
}
