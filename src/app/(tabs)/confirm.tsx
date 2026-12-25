import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { C } from '../../lib/theme';
import type { Order } from '../../lib/types';
import { Chips, Empty, ErrorBox, Loading, s } from '../../ui/kit';
import { ConfirmCard } from '../../ui/order-card';
import { useFocusEffect } from 'expo-router';

type ListRes = { orders: Order[]; total: number; pages: number; page: number; call_counts: Record<string, number> };

export default function Confirm() {
  const { me } = useAuth();
  const tabs = me?.call_tabs?.length ? me.call_tabs : [
    { key: 'call', label: 'To call' },
    { key: 'later', label: 'Call later' },
    { key: 'unreachable', label: 'Not reachable' },
  ];
  const zones = me?.zones || [];
  const [tab, setTab] = useState('call');
  const [zone, setZone] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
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
        const r = await api<ListRes>('orders', { query: { status: tab, zone, page: p, per_page: 25 } });
        setOrders((cur) => (p === 1 ? r.orders : [...cur, ...r.orders]));
        setCounts(r.call_counts || {});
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
    [tab, zone],
  );

  useEffect(() => {
    load(1, 'load');
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      load(1, 'quiet');
    }, [load]),
  );

  const changed = (o: Order | null) => {
    if (!o) return;
    // Keep the card only while it still belongs to this list; refresh counts quietly.
    const stays = (tab === 'call' && ['processing', 'on-hold', 'pending'].includes(o.status) && !o.confirm?.how) || (tab === 'later' && o.status === 'call-later') || (tab === 'unreachable' && o.status === 'unreachable');
    setOrders((cur) => (stays ? cur.map((x) => (x.id === o.id ? o : x)) : cur.filter((x) => x.id !== o.id)));
    setTimeout(() => load(1, 'quiet'), 600);
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 }}>
        <Text style={s.h1}>Confirm</Text>
        <Text style={{ color: C.muted, marginTop: 2 }}>Call, confirm and move on. Most urgent first.</Text>
      </View>
      <Chips items={tabs} value={tab} onChange={setTab} counts={counts} />
      {zones.length ? (
        <View style={{ marginTop: 8 }}>
          <Chips items={zones} value={zone} onChange={setZone} />
        </View>
      ) : null}
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => load(1)} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => String(o.id)}
          contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}
          renderItem={({ item }) => <ConfirmCard o={item} onChanged={changed} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh')} tintColor={C.red} />}
          onEndReached={() => page < pages && load(page + 1, 'more')}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Empty title={tab === 'call' ? 'No one to call right now' : 'Nothing here'} text={tab === 'call' ? 'New orders that need a call show up here.' : undefined} />}
        />
      )}
    </SafeAreaView>
  );
}
