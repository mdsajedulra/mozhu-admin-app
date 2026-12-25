import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { C } from '../../lib/theme';
import { useLoad } from '../../lib/use-load';
import { Card, ErrorBox, Loading } from '../../ui/kit';

export type Group = { id: string; title: string; icon: string; help: string; fields: any[]; values: Record<string, any> };

const ICONS: Record<string, any> = {
  storefront: 'storefront-outline',
  'local-shipping': 'car-outline',
  'phone-in-talk': 'call-outline',
  chat: 'chatbubbles-outline',
  shield: 'shield-checkmark-outline',
  image: 'image-outline',
  link: 'link-outline',
  settings: 'settings-outline',
};

export default function SettingsIndex() {
  const { data, error, loading, refreshing, refresh, reload } = useLoad<{ groups: Group[] }>(() => api('settings'));
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error} onRetry={reload} />;
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.red} />}>
      <Card style={{ paddingVertical: 4 }}>
        {data.groups.map((g, i) => (
          <Pressable key={g.id} onPress={() => router.push(`/settings/${g.id}`)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line, opacity: pressed ? 0.6 : 1 }]}>
            <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={ICONS[g.icon] || 'settings-outline'} size={20} color={C.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: C.ink, fontSize: 15 }}>{g.title}</Text>
              <Text style={{ color: C.muted, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
                {g.fields.map((f: any) => f.label).slice(0, 3).join(', ')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.faint} />
          </Pressable>
        ))}
      </Card>
    </ScrollView>
  );
}
