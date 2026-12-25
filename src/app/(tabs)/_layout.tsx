import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { C } from '../../lib/theme';

export default function TabsLayout() {
  const { me } = useAuth();
  const shop = !!me?.can.products;
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.red,
        tabBarInactiveTintColor: C.faint,
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: C.line, height: 62 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarAllowFontScaling: false,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, size }) => <Ionicons name="home" color={String(color)} size={size} /> }} />
      <Tabs.Screen name="confirm" options={{ title: 'Confirm', tabBarIcon: ({ color, size }) => <Ionicons name="call" color={String(color)} size={size} /> }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: ({ color, size }) => <Ionicons name="receipt" color={String(color)} size={size} /> }} />
      <Tabs.Screen name="products" options={{ title: 'Products', href: shop ? undefined : null, tabBarIcon: ({ color, size }) => <Ionicons name="book" color={String(color)} size={size} /> }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: ({ color, size }) => <Ionicons name="grid" color={String(color)} size={size} /> }} />
    </Tabs>
  );
}
