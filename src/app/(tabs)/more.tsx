import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { toast } from '../../ui/kit';
import { BUILD, checkUpdate, installUpdate, VERSION } from '../../lib/update';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { C } from '../../lib/theme';
import { Card, IconName, Row, s, Section } from '../../ui/kit';

function Item({ icon, title, sub, onPress, danger }: { icon: IconName; title: string; sub?: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: danger ? C.redSoft : C.soft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={20} color={danger ? C.red : C.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: danger ? C.red : C.ink, fontSize: 15 }}>{title}</Text>
        {sub ? <Text style={{ color: C.muted, fontSize: 13, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {!danger ? <Ionicons name="chevron-forward" size={18} color={C.faint} /> : null}
    </Pressable>
  );
}

export default function More() {
  const { me, signOut } = useAuth();
  const out = () => {
    if (Platform.OS === 'web') {
      signOut();
      return;
    }
    Alert.alert('Sign out?', 'You will need your password to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  };
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={[s.h1, { marginBottom: 16 }]}>More</Text>
        <Card style={{ marginBottom: 18 }}>
          <Row>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 20 }}>{(me?.user.name || '?').slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{me?.user.name}</Text>
              <Text style={{ color: C.muted, marginTop: 2 }} numberOfLines={1}>
                {me?.site.url.replace(/^https?:\/\//, '').replace(/\/$/, '')} · {me?.user.role === 'admin' ? 'Admin' : 'Order manager'}
              </Text>
            </View>
          </Row>
        </Card>

        {me?.can.suppliers || me?.can.settings || (me?.can.products && me?.whatsapp) ? (
          <Section title="Store">
            <Card style={{ paddingVertical: 4 }}>
              {me?.can.products && me?.whatsapp ? <Item icon="book-outline" title="Products" sub="Prices, stock, photos" onPress={() => router.push('/(tabs)/products')} /> : null}
              {me?.can.suppliers ? <Item icon="people-outline" title="Suppliers" sub="Who you owe, deliveries and payments" onPress={() => router.push('/suppliers')} /> : null}
              {me?.can.settings ? <Item icon="settings-outline" title="Settings" sub="Delivery charges, confirmation, WhatsApp, banner, links" onPress={() => router.push('/settings')} /> : null}
            </Card>
          </Section>
        ) : null}

        <Section title="Website">
          <Card style={{ paddingVertical: 4 }}>
            <Item icon="globe-outline" title="Open website" onPress={() => me && Linking.openURL(me.site.url)} />
            <Item icon="speedometer-outline" title="Open WordPress admin" onPress={() => me && Linking.openURL(me.site.url.replace(/\/$/, '') + '/wp-admin/')} />
          </Card>
        </Section>

        <Section title="App">
          <Card style={{ paddingVertical: 4 }}>
            <Item
              icon="arrow-down-circle-outline"
              title="Check for updates"
              sub={`This app: ${VERSION}${BUILD ? ' · build ' + BUILD : ''}`}
              onPress={async () => {
                try {
                  const up = await checkUpdate(true);
                  if (!up) {
                    toast('You have the newest version.');
                    return;
                  }
                  Alert.alert('New version ready', `${up.version} (${(up.size / 1048576).toFixed(0)} MB). It downloads now, then Android asks you to install it.`, [
                    { text: 'Not now', style: 'cancel' },
                    { text: 'Update', onPress: () => installUpdate(up) },
                  ]);
                } catch (e: any) {
                  toast(e.message);
                }
              }}
            />
          </Card>
        </Section>

        <Card style={{ paddingVertical: 4 }}>
          <Item icon="log-out-outline" title="Sign out" onPress={out} danger />
        </Card>
        <Text style={{ color: C.faint, textAlign: 'center', marginTop: 20, fontSize: 12 }}>Store Admin {VERSION}{BUILD ? ' (' + BUILD + ')' : ''} · Product Glide {me?.version}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
