import React from 'react';
import { Text, View } from 'react-native';

/** WhatsApp-like light colours for the chat screens. */
export const WA = {
  green: '#008069',
  accent: '#25D366',
  ink: '#111B21',
  muted: '#667781',
  line: '#E9EDEF',
  search: '#F0F2F5',
  wall: '#EFEAE2',
  inBubble: '#FFFFFF',
  outBubble: '#D9FDD3',
  tick: '#53BDEB',
  avatar: '#9AA8B0',
};

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const letter = (name || '?').trim().slice(0, 1).toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: WA.avatar, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.4 }}>{letter}</Text>
    </View>
  );
}
