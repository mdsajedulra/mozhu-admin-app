import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import type { WaContact } from '../../lib/types';
import { Chips, Empty, ErrorBox, Loading } from '../../ui/kit';
import { Avatar, WA } from '../../ui/wa';

type Inbox = { contacts: WaContact[]; counts: Record<string, number>; more: boolean; unread: number; ready: boolean; hook: boolean };

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'open', label: 'Can reply' },
];

export default function Chats() {
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<Inbox | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(
    async (mode: 'load' | 'refresh' | 'quiet' = 'quiet') => {
      if (mode === 'refresh') setRefreshing(true);
      try {
        const r = await api<Inbox>('wa/inbox', { query: { filter, q: query } });
        setData(r);
        setError('');
      } catch (e: any) {
        if (mode !== 'quiet') setError(e.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filter, query],
  );

  useEffect(() => {
    setLoading(true);
    load('load');
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load('quiet');
      timer.current = setInterval(() => load('quiet'), 15000);
      return () => {
        if (timer.current) clearInterval(timer.current);
      };
    }, [load]),
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: WA.green, letterSpacing: -0.5 }}>WhatsApp</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: WA.search, borderRadius: 999, paddingHorizontal: 14, marginTop: 12 }}>
          <Ionicons name="search" size={18} color={WA.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => setQuery(q.trim())}
            returnKeyType="search"
            placeholder="Search name or number"
            placeholderTextColor={WA.muted}
            style={{ flex: 1, height: 44, paddingHorizontal: 10, fontSize: 15, color: WA.ink }}
          />
          {q ? (
            <Ionicons
              name="close-circle"
              size={18}
              color={WA.muted}
              onPress={() => {
                setQ('');
                setQuery('');
              }}
            />
          ) : null}
        </View>
      </View>
      <Chips items={FILTERS} value={filter} onChange={setFilter} counts={data ? { unread: data.counts.unread, open: data.counts.open } : undefined} />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => load('load')} />
      ) : (
        <FlatList
          data={data?.contacts || []}
          keyExtractor={(c) => c.phone}
          contentContainerStyle={{ paddingTop: 6, paddingBottom: 30 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load('refresh')} tintColor={WA.green} />}
          ListEmptyComponent={<Empty icon="chatbubbles-outline" title="No chats here" text={data && !data.hook ? 'Incoming messages need the webhook set up in Product Glide → WhatsApp.' : undefined} />}
          renderItem={({ item: c }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/chat/[phone]', params: { phone: c.phone, name: c.name } })}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: pressed ? WA.search : '#fff' })}
            >
              <Avatar name={c.name || c.phone} />
              <View style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: WA.line, paddingBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: WA.ink }} numberOfLines={1}>
                    {c.name || c.phone}
                  </Text>
                  <Text style={{ fontSize: 12, color: c.unread ? WA.green : WA.muted, fontWeight: c.unread ? '700' : '400' }}>{c.when}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 6 }}>
                  {c.dir === 'out' ? <Ionicons name="checkmark-done" size={16} color={WA.muted} /> : null}
                  <Text style={{ flex: 1, color: WA.muted, fontSize: 14 }} numberOfLines={1}>
                    {c.has_wa === 0 ? 'Not on WhatsApp' : c.preview}
                  </Text>
                  {c.unread ? (
                    <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: WA.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                      <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{c.unread}</Text>
                    </View>
                  ) : null}
                </View>
                {c.onum ? (
                  <Text style={{ color: WA.muted, fontSize: 12, marginTop: 3 }} numberOfLines={1}>
                    #{c.onum} · {c.ostatus.replace(/^[^\p{L}\p{N}]+/u, '')}
                    {c.open ? ' · can reply' : ''}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}
