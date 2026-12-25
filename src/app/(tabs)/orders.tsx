import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { C, R } from '../../lib/theme';
import type { Order } from '../../lib/types';
import { Chips, Empty, ErrorBox, Loading, s } from '../../ui/kit';
import { OrderRow } from '../../ui/order-card';

type ListRes = { orders: Order[]; total: number; pages: number; page: number; counts: Record<string, number> };

export default function Orders() {
  const { me } = useAuth();
  const params = useLocalSearchParams<{ status?: string }>();
  const tabs = (me?.tabs || []).map((t) => ({ key: t.key, label: t.label }));
  const zones = me?.zones || [];
  const [status, setStatus] = useState(params.status || 'all');
  const [zone, setZone] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (params.status) setStatus(params.status);
  }, [params.status]);

  const load = useCallback(
    async (p = 1, mode: 'load' | 'refresh' | 'more' | 'quiet' = 'load') => {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      try {
        const r = await api<ListRes>('orders', { query: { status, zone, q: query, page: p, per_page: 25 } });
        setOrders((cur) => (p === 1 ? r.orders : [...cur, ...r.orders]));
        const { _areas, ...rest } = (r.counts || {}) as any;
        setCounts(rest);
        setTotal(r.total);
        setPage(r.page);
        setPages(r.pages);
        setError('');
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [status, zone, query],
  );

  useEffect(() => {
    load(1, 'load');
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      load(1, 'quiet');
    }, [load]),
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.h1}>Orders</Text>
          <Pressable onPress={() => router.push('/order-form')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.red, paddingHorizontal: 14, height: 38, borderRadius: 999, opacity: pressed ? 0.8 : 1 })}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text maxFontSizeMultiplier={1.15} style={{ color: '#fff', fontWeight: '700' }}>New order</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: R.md, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, marginTop: 12 }}>
          <Ionicons name="search" size={18} color={C.faint} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => setQuery(q.trim())}
            returnKeyType="search"
            placeholder="Order no, phone or name"
            placeholderTextColor={C.faint}
            style={{ flex: 1, height: 46, paddingHorizontal: 10, fontSize: 15, color: C.ink }}
          />
          {q ? (
            <Ionicons
              name="close-circle"
              size={18}
              color={C.faint}
              onPress={() => {
                setQ('');
                setQuery('');
              }}
            />
          ) : null}
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Chips items={tabs} value={status} onChange={setStatus} counts={counts} />
        {zones.length ? <Chips items={zones} value={zone} onChange={setZone} /> : null}
      </View>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => load(1)} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => String(o.id)}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 30 }}
          ListHeaderComponent={<Text style={{ color: C.muted, marginHorizontal: 18, marginBottom: 8, fontSize: 12, fontWeight: '600' }}>{total} orders</Text>}
          renderItem={({ item }) => <OrderRow o={item} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh')} tintColor={C.red} />}
          onEndReached={() => page < pages && load(page + 1, 'more')}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Empty icon="receipt-outline" title="No orders here" />}
        />
      )}
    </SafeAreaView>
  );
}
