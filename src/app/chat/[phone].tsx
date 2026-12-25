import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, authedSource } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { money } from '../../lib/format';
import type { WaMessage, WaThread } from '../../lib/types';
import { Sheet, tap, toast } from '../../ui/kit';
import { call } from '../../ui/order-card';
import { Avatar, WA } from '../../ui/wa';

type Row = { kind: 'day'; key: string; day: string } | { kind: 'msg'; key: string; m: WaMessage };

function Ticks({ status }: { status: string }) {
  if (status === 'failed') return <Ionicons name="alert-circle" size={14} color="#D93025" />;
  if (status === 'read') return <Ionicons name="checkmark-done" size={15} color={WA.tick} />;
  if (status === 'delivered') return <Ionicons name="checkmark-done" size={15} color={WA.muted} />;
  if (status === 'sent') return <Ionicons name="checkmark" size={15} color={WA.muted} />;
  return <Ionicons name="time-outline" size={13} color={WA.muted} />;
}

function Bubble({ m }: { m: WaMessage }) {
  const out = m.dir === 'out';
  const img = m.media && /^image\//.test(m.mime);
  const src = m.media ? authedSource(`wa/media/${m.id}`) : null;
  return (
    <View style={{ alignItems: out ? 'flex-end' : 'flex-start', paddingHorizontal: 10, marginVertical: 2 }}>
      <View
        style={{
          maxWidth: '82%',
          backgroundColor: out ? WA.outBubble : WA.inBubble,
          borderRadius: 10,
          borderTopRightRadius: out ? 2 : 10,
          borderTopLeftRadius: out ? 10 : 2,
          paddingHorizontal: img ? 4 : 9,
          paddingTop: img ? 4 : 6,
          paddingBottom: 5,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 1,
          shadowOffset: { width: 0, height: 1 },
          elevation: 1,
        }}
      >
        {m.template ? <Text style={{ color: WA.green, fontSize: 11, fontWeight: '700', marginBottom: 2, paddingHorizontal: img ? 5 : 0 }}>Template · {m.template}</Text> : null}
        {img && src ? <Image source={src} style={{ width: 230, height: 230, borderRadius: 8, backgroundColor: WA.search }} resizeMode="cover" /> : null}
        {m.media && !img ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: out ? '#C8F0C0' : WA.search, borderRadius: 8, padding: 8, marginBottom: 4 }}>
            <Ionicons name={/^audio\//.test(m.mime) ? 'mic' : /^video\//.test(m.mime) ? 'videocam' : 'document-text'} size={20} color={WA.green} />
            <Text style={{ color: WA.ink, flexShrink: 1 }} numberOfLines={1}>
              {m.filename || (/^audio\//.test(m.mime) ? 'Voice message' : /^video\//.test(m.mime) ? 'Video' : 'File')}
            </Text>
          </View>
        ) : null}
        {m.body && !(m.media && m.body === m.filename) ? (
          <Text selectable style={{ color: WA.ink, fontSize: 15, lineHeight: 21, paddingHorizontal: img ? 5 : 0, paddingTop: img ? 4 : 0 }}>
            {m.body}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 3, marginTop: 2, paddingHorizontal: img ? 5 : 0 }}>
          {out && m.by ? <Text style={{ color: WA.muted, fontSize: 11 }}>{m.by} ·</Text> : null}
          <Text style={{ color: WA.muted, fontSize: 11 }}>{m.time}</Text>
          {out ? <Ticks status={m.status} /> : null}
        </View>
        {m.error ? <Text style={{ color: '#D93025', fontSize: 12, marginTop: 2 }}>{m.error}</Text> : null}
      </View>
    </View>
  );
}

export default function Chat() {
  const { phone, name } = useLocalSearchParams<{ phone: string; name?: string }>();
  const { me } = useAuth();
  const cur = me?.site.currency || '৳';
  const [t, setT] = useState<WaThread | null>(null);
  const [msgs, setMsgs] = useState<WaMessage[]>([]);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const lastId = useRef(0);
  const list = useRef<FlatList<Row>>(null);

  const load = useCallback(
    async (full = false) => {
      try {
        const r = await api<WaThread>('wa/thread', { query: { phone, after: full ? 0 : lastId.current } });
        setT(r);
        setMsgs((cur) => {
          let next = full || !lastId.current ? r.messages : [...cur, ...r.messages];
          if (r.states?.length) {
            const st = new Map(r.states.map((s) => [Number(s.id), s]));
            next = next.map((m) => (st.has(m.id) ? { ...m, status: st.get(m.id)!.status, error: st.get(m.id)!.error || '' } : m));
          }
          if (next.length) lastId.current = next[next.length - 1].id;
          return next;
        });
        setError('');
      } catch (e: any) {
        if (full) setError(e.message);
      }
    },
    [phone],
  );

  useEffect(() => {
    lastId.current = 0;
    load(true);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      const id = setInterval(() => load(false), 5000);
      return () => clearInterval(id);
    }, [load]),
  );

  const rows: Row[] = [];
  let day = '';
  for (const m of msgs) {
    if (m.day !== day) {
      day = m.day;
      rows.push({ kind: 'day', key: 'd' + m.id, day });
    }
    rows.push({ kind: 'msg', key: 'm' + m.id, m });
  }
  const reversed = rows.slice().reverse();

  const open = (t?.window || 0) > 0;
  const hours = Math.floor((t?.window || 0) / 3600);
  const title = t?.contact.name || name || phone;

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await api('wa/reply', { body: { phone, text: body } });
      setText('');
      tap('ok');
      load(false);
    } catch (e: any) {
      tap('warn');
      toast(e.message);
    } finally {
      setSending(false);
    }
  };

  const attach = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (r.canceled || !r.assets?.length) return;
    const a = r.assets[0];
    const form = new FormData();
    form.append('phone', String(phone));
    if (text.trim()) form.append('caption', text.trim());
    form.append('file', { uri: a.uri, name: a.fileName || `photo-${Date.now()}.jpg`, type: a.mimeType || 'image/jpeg' } as any);
    setSending(true);
    try {
      await api('wa/send', { form, method: 'POST' });
      setText('');
      tap('ok');
      load(false);
    } catch (e: any) {
      toast(e.message);
    } finally {
      setSending(false);
    }
  };

  const sendTemplate = (mapId: number, label: string) => {
    Alert.alert(`Send "${label}"?`, `It goes to ${title} on WhatsApp now, filled from the latest order.`, [
      { text: 'Not now', style: 'cancel' },
      {
        text: 'Send',
        onPress: async () => {
          setTplOpen(false);
          try {
            await api('wa/template', { body: { phone, map_id: mapId } });
            toast('Template sent');
            load(false);
          } catch (e: any) {
            toast(e.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: WA.wall }}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: '#fff' },
          headerTitle: () => (
            <Pressable onPress={() => setInfoOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={String(title)} size={36} />
              <View>
                <Text style={{ fontSize: 16, fontWeight: '700', color: WA.ink }} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={{ fontSize: 12, color: WA.muted }}>{open ? `Can reply for ${hours} h` : 'Reply window closed'}</Text>
              </View>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable onPress={() => call(String(phone))} hitSlop={10} style={{ paddingHorizontal: 6 }}>
              <Ionicons name="call-outline" size={22} color={WA.green} />
            </Pressable>
          ),
        }}
      />
      {error ? (
        <Text style={{ color: '#D93025', padding: 16 }}>{error}</Text>
      ) : !t ? (
        <ActivityIndicator color={WA.green} style={{ marginTop: 40 }} />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
          {t.orders.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: WA.line }} contentContainerStyle={{ padding: 8, gap: 8 }}>
              {t.orders.map((o) => (
                <Pressable key={o.id} onPress={() => router.push(`/order/${o.id}`)} style={{ backgroundColor: WA.search, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
                  <Text style={{ fontWeight: '700', color: WA.ink, fontSize: 13 }}>
                    #{o.number} · {money(o.total, cur)}
                  </Text>
                  <Text style={{ color: WA.muted, fontSize: 12 }}>{o.status.replace(/^[^\p{L}\p{N}]+/u, '')}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <FlatList
            ref={list}
            inverted
            data={reversed}
            keyExtractor={(r) => r.key}
            contentContainerStyle={{ paddingVertical: 10 }}
            renderItem={({ item }) =>
              item.kind === 'day' ? (
                <View style={{ alignItems: 'center', marginVertical: 8 }}>
                  <Text style={{ backgroundColor: '#fff', color: WA.muted, fontSize: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' }}>{item.day}</Text>
                </View>
              ) : (
                <Bubble m={item.m} />
              )
            }
          />
          {open ? (
            <>
              {t.quick.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 8, gap: 6, paddingBottom: 6 }}>
                  {t.quick.map((qr, i) => (
                    <Pressable key={i} onPress={() => setText(qr)} style={{ backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, maxWidth: 240 }}>
                      <Text style={{ color: WA.ink, fontSize: 13 }} numberOfLines={1}>
                        {qr}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingHorizontal: 6, paddingBottom: 6 }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#fff', borderRadius: 24, paddingLeft: 14, paddingRight: 6, minHeight: 48 }}>
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder="Message"
                    placeholderTextColor={WA.muted}
                    multiline
                    style={{ flex: 1, fontSize: 16, color: WA.ink, maxHeight: 120, paddingTop: 13, paddingBottom: 13 }}
                  />
                  <Pressable onPress={attach} hitSlop={8} style={{ padding: 10 }}>
                    <Ionicons name="image-outline" size={22} color={WA.muted} />
                  </Pressable>
                </View>
                <Pressable
                  onPress={send}
                  disabled={sending || !text.trim()}
                  style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: WA.green, alignItems: 'center', justifyContent: 'center', opacity: text.trim() ? 1 : 0.6 }}
                >
                  {sending ? <ActivityIndicator color="#fff" /> : <Ionicons name="send" size={20} color="#fff" />}
                </Pressable>
              </View>
            </>
          ) : (
            <View style={{ backgroundColor: '#fff', padding: 14, gap: 10, borderTopWidth: 1, borderTopColor: WA.line }}>
              <Text style={{ color: WA.muted, textAlign: 'center', lineHeight: 19 }}>The customer has not written in the last 24 hours, so WhatsApp only allows an approved template.</Text>
              <Pressable onPress={() => setTplOpen(true)} disabled={!t.maps.length} style={{ height: 46, borderRadius: 23, backgroundColor: WA.green, alignItems: 'center', justifyContent: 'center', opacity: t.maps.length ? 1 : 0.5 }}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>{t.maps.length ? 'Send a template' : 'No templates set up'}</Text>
              </Pressable>
            </View>
          )}
        </KeyboardAvoidingView>
      )}

      <Sheet visible={tplOpen} onClose={() => setTplOpen(false)} title="Templates">
        {(t?.maps || []).map((m) => (
          <Pressable key={m.id} onPress={() => sendTemplate(m.id, m.name)} style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: WA.line }}>
            <Text style={{ color: WA.ink, fontWeight: '600' }}>{m.name}</Text>
            {m.trigger ? <Text style={{ color: WA.muted, fontSize: 12, marginTop: 2 }}>Used for: {m.trigger}</Text> : null}
          </Pressable>
        ))}
      </Sheet>

      <Sheet visible={infoOpen} onClose={() => setInfoOpen(false)} title={String(title)}>
        <Text selectable style={{ fontSize: 18, fontWeight: '700', color: WA.ink }}>
          {phone}
        </Text>
        {t ? (
          <Text style={{ color: WA.muted, marginTop: 6 }}>
            {t.profile.orders} orders · {t.profile.delivered} delivered · {t.profile.cancelled} cancelled
            {t.profile.score !== null ? ` · ${t.profile.score}% courier success` : ''}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          <Pressable onPress={() => call(String(phone))} style={{ flex: 1, height: 46, borderRadius: 12, backgroundColor: WA.search, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontWeight: '700', color: WA.ink }}>Call</Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              setInfoOpen(false);
              try {
                await api('wa/mark', { body: { phone, unread: 1 } });
                toast('Marked unread');
                router.back();
              } catch (e: any) {
                toast(e.message);
              }
            }}
            style={{ flex: 1, height: 46, borderRadius: 12, backgroundColor: WA.search, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontWeight: '700', color: WA.ink }}>Mark unread</Text>
          </Pressable>
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
