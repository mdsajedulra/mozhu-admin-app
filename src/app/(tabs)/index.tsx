import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UpdateBanner } from '../../ui/update-banner';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cleanLabel, money } from '../../lib/format';
import { C, R } from '../../lib/theme';
import { useLoad } from '../../lib/use-load';
import { Badge, Card, ErrorBox, Loading, Row, s, Section } from '../../ui/kit';

type Dash = {
  periods: Record<'today' | 'week' | 'month', { orders: number; sales: number }>;
  days: { date: string; label: string; orders: number }[];
  counts: Record<string, number>;
  calls: Record<string, number>;
  recent: { id: number; number: string; name: string; total: number; status: string; status_label: string; date: string }[];
};

function Stat({ label, orders, sales, cur, dark }: { label: string; orders: number; sales: number; cur: string; dark?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: dark ? C.ink : '#fff', borderRadius: R.lg, padding: 14, borderWidth: dark ? 0 : 1, borderColor: C.line }}>
      <Text style={{ color: dark ? 'rgba(255,255,255,.65)' : C.muted, fontSize: 12, fontWeight: '700' }}>{label}</Text>
      <Text style={{ color: dark ? '#fff' : C.ink, fontSize: 24, fontWeight: '800', marginTop: 6 }}>{orders}</Text>
      <Text style={{ color: dark ? 'rgba(255,255,255,.75)' : C.muted, fontSize: 12, marginTop: 2 }}>orders · {money(sales, cur)}</Text>
    </View>
  );
}

export default function Home() {
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  const { data, error, loading, refreshing, refresh, reload } = useLoad<Dash>(() => api('dashboard'));
  const max = Math.max(1, ...(data?.days || []).map((d) => d.orders));
  const toCall = data?.calls?.call || 0;
  const quick: { key: string; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
    { key: 'processing', label: 'Processing', icon: 'time-outline' },
    { key: 'confirmed', label: 'Confirmed', icon: 'checkmark-circle-outline' },
    { key: 'courier_sent', label: 'Ready to print', icon: 'print-outline' },
    { key: 'courier_pending', label: 'At courier', icon: 'cube-outline' },
  ];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.red} />}>
        <UpdateBanner style={{ marginBottom: 16 }} />
        <Row style={{ marginBottom: 18 }}>
          {me?.site.logo || me?.site.icon ? (
            <Image source={{ uri: me?.site.icon || me?.site.logo }} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff' }} />
          ) : (
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.red }} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.muted, fontSize: 13 }}>Hello, {me?.user.name?.split(' ')[0]}</Text>
            <Text style={[s.h1, { fontSize: 22 }]} numberOfLines={1}>
              {me?.site.name}
            </Text>
          </View>
        </Row>

        {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data ? (
          <>
            <Pressable onPress={() => router.push('/confirm')} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
              <View style={{ backgroundColor: toCall ? C.red : C.green, borderRadius: R.xl, padding: 20, marginBottom: 16, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: 'rgba(255,255,255,.8)', fontWeight: '700', fontSize: 13 }}>{toCall ? 'Orders to confirm' : 'All caught up'}</Text>
                  <Text style={{ color: '#fff', fontSize: 40, fontWeight: '800', marginTop: 2 }}>{toCall}</Text>
                  <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13 }}>
                    {data.calls.later || 0} call later · {data.calls.unreachable || 0} not reachable
                  </Text>
                </View>
                <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.18)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={toCall ? 'call' : 'checkmark-done'} size={26} color="#fff" />
                </View>
              </View>
            </Pressable>

            <Row style={{ marginBottom: 10 }}>
              <Stat label="TODAY" orders={data.periods.today.orders} sales={data.periods.today.sales} cur={cur} dark />
              <Stat label="7 DAYS" orders={data.periods.week.orders} sales={data.periods.week.sales} cur={cur} />
            </Row>
            <Row style={{ marginBottom: 20 }}>
              <Stat label="30 DAYS" orders={data.periods.month.orders} sales={data.periods.month.sales} cur={cur} />
              <View style={{ flex: 1 }} />
            </Row>

            <Section title="Last 7 days">
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 8 }}>
                  {data.days.map((d, i) => (
                    <View key={d.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                      <Text style={{ fontSize: 11, color: C.muted, marginBottom: 4, fontWeight: '700' }}>{d.orders}</Text>
                      <View style={{ width: '100%', height: Math.max(4, (d.orders / max) * 84), borderRadius: 8, backgroundColor: i === data.days.length - 1 ? C.red : '#E9DFCF' }} />
                      <Text style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>{d.label}</Text>
                    </View>
                  ))}
                </View>
              </Card>
            </Section>

            <Section title="Order status">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {quick.map((q) => (
                  <Pressable key={q.key} onPress={() => router.push({ pathname: '/orders', params: { status: q.key } })} style={{ width: '48%', flexGrow: 1 }}>
                    <Card style={{ padding: 14 }}>
                      <Row>
                        <Ionicons name={q.icon} size={20} color={C.red} />
                        <Text style={{ color: C.muted, fontWeight: '600', flex: 1 }}>{q.label}</Text>
                      </Row>
                      <Text style={{ fontSize: 24, fontWeight: '800', color: C.ink, marginTop: 8 }}>{data.counts[q.key] ?? 0}</Text>
                    </Card>
                  </Pressable>
                ))}
              </View>
            </Section>

            <Section title="Latest orders" right={<Text onPress={() => router.push('/orders')} style={{ color: C.red, fontWeight: '700' }}>See all</Text>}>
              <Card style={{ padding: 4 }}>
                {data.recent.map((o, i) => (
                  <Pressable key={o.id} onPress={() => router.push(`/order/${o.id}`)} style={{ padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text style={{ fontWeight: '700', color: C.ink, flex: 1 }} numberOfLines={1}>
                        #{o.number} · {o.name}
                      </Text>
                      <Text style={{ fontWeight: '800', color: C.ink }}>{money(o.total, cur)}</Text>
                    </Row>
                    <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
                      <Badge status={o.status} label={cleanLabel(o.status_label)} />
                      <Text style={{ color: C.faint, fontSize: 12 }}>{o.date}</Text>
                    </Row>
                  </Pressable>
                ))}
              </Card>
            </Section>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
