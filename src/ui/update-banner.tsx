import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, R } from '../lib/theme';
import { checkUpdate, installUpdate, type Update } from '../lib/update';
import { tap } from './kit';

/** "New version ready" card; shows only when GitHub has a newer APK. */
export function UpdateBanner({ style }: { style?: any }) {
  const [up, setUp] = useState<Update | null>(null);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    checkUpdate()
      .then(setUp)
      .catch(() => {});
  }, []);
  if (!up || hide) return null;
  return (
    <View style={[{ backgroundColor: C.ink, borderRadius: R.lg, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.12)', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="arrow-down-circle" size={22} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>New version ready</Text>
        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, marginTop: 2 }}>
          {up.version} · {(up.size / 1048576).toFixed(0)} MB
        </Text>
      </View>
      <Pressable
        onPress={() => {
          tap();
          installUpdate(up);
        }}
        style={({ pressed }) => ({ backgroundColor: '#fff', paddingHorizontal: 14, height: 36, borderRadius: 999, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
      >
        <Text maxFontSizeMultiplier={1.15} style={{ color: C.ink, fontWeight: '800' }}>
          Update
        </Text>
      </Pressable>
      <Pressable onPress={() => setHide(true)} hitSlop={10}>
        <Ionicons name="close" size={18} color="rgba(255,255,255,.6)" />
      </Pressable>
    </View>
  );
}
