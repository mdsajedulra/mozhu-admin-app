import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, shadow, statusTone } from '../lib/theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function tap(kind: 'light' | 'ok' | 'warn' = 'light') {
  if (Platform.OS === 'web') return;
  if (kind === 'ok') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else if (kind === 'warn') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function T({ style, children, ...p }: React.ComponentProps<typeof Text>) {
  return (
    <Text style={[{ color: C.ink, fontSize: 15 }, style]} {...p}>
      {children}
    </Text>
  );
}

export function Card({ style, children, onPress }: { style?: StyleProp<ViewStyle>; children: React.ReactNode; onPress?: () => void }) {
  const body = <View style={[s.card, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.995 : 1 }] }]}>
      {body}
    </Pressable>
  );
}

type BtnKind = 'primary' | 'dark' | 'ghost' | 'soft' | 'danger' | 'success' | 'wa';

export function Btn({
  label,
  icon,
  kind = 'primary',
  onPress,
  loading,
  disabled,
  style,
  small,
  flex,
}: {
  label?: string;
  icon?: IconName;
  kind?: BtnKind;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  flex?: boolean;
}) {
  const bg: Record<BtnKind, string> = { primary: C.red, dark: C.ink, ghost: 'transparent', soft: C.soft, danger: C.redSoft, success: C.green, wa: C.wa };
  const fg: Record<BtnKind, string> = { primary: '#fff', dark: '#fff', ghost: C.ink, soft: C.ink, danger: C.red, success: '#fff', wa: '#fff' };
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSm,
        flex && { flex: 1 },
        { backgroundColor: bg[kind], opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        kind === 'ghost' && { borderWidth: 1, borderColor: C.line },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[kind]} size="small" />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg[kind]} /> : null}
          {label ? <Text style={[s.btnText, small && { fontSize: 13 }, { color: fg[kind] }]}>{label}</Text> : null}
        </>
      )}
    </Pressable>
  );
}

export function IconBtn({ icon, onPress, color = C.ink, bg = C.soft, size = 44, label }: { icon: IconName; onPress: () => void; color?: string; bg?: string; size?: number; label?: string }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [{ alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={{ width: size, height: size, borderRadius: size / 2.6, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={size * 0.46} color={color} />
      </View>
      {label ? <Text style={{ fontSize: 11, color: C.muted, fontWeight: '600' }}>{label}</Text> : null}
    </Pressable>
  );
}

export function Badge({ status, label, style }: { status?: string; label: string; style?: StyleProp<ViewStyle> }) {
  const t = statusTone(status || '');
  return (
    <View style={[{ backgroundColor: t.bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' }, style]}>
      <Text style={{ color: t.fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function Pill({ text, fg = C.muted, bg = C.soft, icon }: { text: string; fg?: string; bg?: string; icon?: IconName }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' }}>
      {icon ? <Ionicons name={icon} size={12} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

export function Chips({ items, value, onChange, counts }: { items: { key: string; label: string }[]; value: string; onChange: (k: string) => void; counts?: Record<string, number> }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, flexShrink: 0 }}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 2, alignItems: 'center' }}
    >
      {items.map((it) => {
        const on = it.key === value;
        const n = counts ? counts[it.key] : undefined;
        return (
          <Pressable
            key={it.key || 'all'}
            onPress={() => {
              tap();
              onChange(it.key);
            }}
            style={[s.chip, on && { backgroundColor: C.ink, borderColor: C.ink }]}
          >
            <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ color: on ? '#fff' : C.ink, fontWeight: '600', fontSize: 13 }}>
              {it.label}
            </Text>
            {n !== undefined ? (
              <View style={{ backgroundColor: on ? 'rgba(255,255,255,.18)' : C.soft, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1, marginLeft: 6 }}>
                <Text maxFontSizeMultiplier={1.15} style={{ color: on ? '#fff' : C.muted, fontSize: 12, fontWeight: '700' }}>
                  {n}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Field({ label, help, style, ...p }: TextInputProps & { label?: string; help?: string; style?: StyleProp<TextStyle> }) {
  return (
    <View style={{ gap: 6, marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={C.faint} style={[s.input, p.multiline && { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 }, style]} {...p} />
      {help ? <Text style={{ color: C.muted, fontSize: 12 }}>{help}</Text> : null}
    </View>
  );
}

export function Section({ title, right, children, style }: { title?: string; right?: React.ReactNode; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginBottom: 18 }, style]}>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
          <Text style={s.sectionTitle}>{title}</Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: C.line, marginVertical: 12 }} />;
}

export function Empty({ icon = 'checkmark-done-circle-outline', title, text }: { icon?: IconName; title: string; text?: string }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 56, paddingHorizontal: 32, gap: 10 }}>
      <View style={{ width: 72, height: 72, borderRadius: 26, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={34} color={C.muted} />
      </View>
      <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink, textAlign: 'center' }}>{title}</Text>
      {text ? <Text style={{ fontSize: 14, color: C.muted, textAlign: 'center', lineHeight: 20 }}>{text}</Text> : null}
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ paddingVertical: 60, alignItems: 'center' }}>
      <ActivityIndicator color={C.red} />
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ margin: 16, padding: 16, borderRadius: R.md, backgroundColor: C.redSoft, gap: 10 }}>
      <Text style={{ color: C.red, fontWeight: '600' }}>{message}</Text>
      {onRetry ? <Btn label="Try again" kind="danger" small onPress={onRetry} style={{ alignSelf: 'flex-start' }} /> : null}
    </View>
  );
}

/** Bottom sheet that stays above the keyboard and the phone's navigation bar. */
export function Sheet({ visible, onClose, title, children, scroll }: { visible: boolean; onClose: () => void; title?: string; children: React.ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
          <View style={{ flex: 1, backgroundColor: 'rgba(20,18,14,.4)' }} />
        </Pressable>
        <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '88%', paddingBottom: insets.bottom + 16 }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line }} />
          </View>
          {title ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, flex: 1 }}>{title}</Text>
              <Pressable onPress={onClose} hitSlop={10} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={18} color={C.muted} />
              </Pressable>
            </View>
          ) : null}
          {scroll === false ? (
            <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>{children}</View>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8 }}>
              {children}
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** − 2 + quantity control. */
export function Stepper({ value, onChange, min = 1 }: { value: number; onChange: (n: number) => void; min?: number }) {
  const btn = (icon: IconName, fn: () => void, off?: boolean) => (
    <Pressable
      disabled={off}
      onPress={() => {
        tap();
        fn();
      }}
      style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.4 : 1 }}
    >
      <Ionicons name={icon} size={16} color={C.ink} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {btn('remove', () => onChange(Math.max(min, value - 1)), value <= min)}
      <Text style={{ minWidth: 22, textAlign: 'center', fontWeight: '800', fontSize: 16, color: C.ink }}>{value}</Text>
      {btn('add', () => onChange(value + 1))}
    </View>
  );
}

/** A tappable row that opens something (list menus, pickers). */
export function MenuRow({ icon, label, value, onPress, tone }: { icon?: IconName; label: string; value?: string; onPress: () => void; tone?: string }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}
    >
      {icon ? (
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={18} color={tone || C.ink} />
        </View>
      ) : null}
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: tone || C.ink }}>{label}</Text>
      {value ? (
        <Text style={{ color: C.muted, maxWidth: '50%' }} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={C.faint} />
    </Pressable>
  );
}

/** Small floating message at the bottom ("Copied", "Order confirmed"). */
let toastSetter: ((m: string | null) => void) | null = null;
export function toast(m: string) {
  toastSetter?.(m);
}
export function ToastHost() {
  const [msg, setMsg] = React.useState<string | null>(null);
  React.useEffect(() => {
    toastSetter = (m) => {
      setMsg(m);
      if (m) setTimeout(() => setMsg((cur) => (cur === m ? null : cur)), 2200);
    };
    return () => {
      toastSetter = null;
    };
  }, []);
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 110, alignItems: 'center' }}>
      <View style={[{ backgroundColor: C.ink, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 999, maxWidth: '88%' }, shadow]}>
        <Text style={{ color: '#fff', fontWeight: '600', textAlign: 'center' }}>{msg}</Text>
      </View>
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, borderWidth: 1, borderColor: C.line, ...shadow },
  btn: { height: 48, borderRadius: R.md, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnSm: { height: 38, paddingHorizontal: 12, borderRadius: R.sm },
  btnText: { fontSize: 15, fontWeight: '700' },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, height: 38, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  label: { fontSize: 13, fontWeight: '700', color: C.muted },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 14, minHeight: 48, fontSize: 15, color: C.ink },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: C.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  h1: { fontSize: 28, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
});
