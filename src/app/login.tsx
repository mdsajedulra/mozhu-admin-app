import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { C } from '../lib/theme';
import { Btn, Card, Field, s } from '../ui/kit';

export default function Login() {
  const { signIn } = useAuth();
  const [site, setSite] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async () => {
    setErr('');
    if (!site || !user || !pass) {
      setErr('Fill in the website, username and password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(site, user, pass);
    } catch (e: any) {
      setErr(e.message || 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 28 }}>
            <View style={{ width: 84, height: 84, borderRadius: 26, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
              <Image source={require('../../assets/android-icon-foreground.png')} style={{ width: 120, height: 120 }} />
            </View>
            <Text style={s.h1}>Store Admin</Text>
            <Text style={{ color: C.muted, marginTop: 6, textAlign: 'center' }}>Orders, products and settings of your store, in your pocket.</Text>
          </View>
          <Card style={{ padding: 20 }}>
            <Field label="Website" placeholder="mozhubd.com" autoCapitalize="none" autoCorrect={false} keyboardType="url" value={site} onChangeText={setSite} />
            <Field label="Username or email" placeholder="Your WordPress login" autoCapitalize="none" autoCorrect={false} value={user} onChangeText={setUser} />
            <Field label="Password" placeholder="••••••••" secureTextEntry value={pass} onChangeText={setPass} onSubmitEditing={go} returnKeyType="go" />
            {err ? <Text style={{ color: C.red, fontWeight: '600', marginBottom: 12 }}>{err}</Text> : null}
            <Btn label="Sign in" onPress={go} loading={busy} />
          </Card>
          <Text style={{ color: C.faint, fontSize: 12, textAlign: 'center', marginTop: 18, lineHeight: 18 }}>
            Works with WooCommerce stores running Product Glide 1.39 or newer.{'\n'}Only admins and order managers can sign in.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
