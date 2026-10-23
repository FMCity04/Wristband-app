import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { s, c } from '../lib/theme';

export default function Auth() {
  const [up, setUp] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    const e = email.trim();
    const meta = { name: name.trim() };
    if (admin && code.trim()) meta.admin_code = code.trim();
    const { data, error } = up
      ? await supabase.auth.signUp({ email: e, password: pw, options: { data: meta } })
      : await supabase.auth.signInWithPassword({ email: e, password: pw });
    setBusy(false);
    if (error) return Alert.alert('Could not continue', error.message);
    if (up && !data.session) Alert.alert('Check your email', 'Confirm your address, then sign in.');
  }

  const seg = (on) => ({ flex: 1, padding: 10, alignItems: 'center', borderRadius: 10, backgroundColor: on ? c.fg : c.bg, borderWidth: 1, borderColor: c.line });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.screen, { justifyContent: 'center' }]}>
      <Text style={[s.h, { fontSize: 28, marginBottom: 16 }]}>Wristband Pass</Text>
      <View style={s.card}>
        {up && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <TouchableOpacity style={seg(!admin)} onPress={() => setAdmin(false)}><Text style={{ color: !admin ? c.bg : c.fg }}>Employee</Text></TouchableOpacity>
              <TouchableOpacity style={seg(admin)} onPress={() => setAdmin(true)}><Text style={{ color: admin ? c.bg : c.fg }}>Admin</Text></TouchableOpacity>
            </View>
            <TextInput style={s.input} placeholder="Full name" placeholderTextColor={c.mut} value={name} onChangeText={setName} />
            {admin && (
              <>
                <TextInput style={s.input} placeholder="Admin code" placeholderTextColor={c.mut} autoCapitalize="none" autoCorrect={false} value={code} onChangeText={setCode} />
                <Text style={[s.m, { marginBottom: 10 }]}>Your manager gives you this code. A wrong code creates an employee account.</Text>
              </>
            )}
          </>
        )}
        <TextInput style={s.input} placeholder="Email" placeholderTextColor={c.mut} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <TextInput style={s.input} placeholder="Password" placeholderTextColor={c.mut} secureTextEntry value={pw} onChangeText={setPw} />
        <TouchableOpacity style={s.btn} onPress={go} disabled={busy}><Text style={s.btnT}>{busy ? 'Please wait' : up ? 'Create account' : 'Sign in'}</Text></TouchableOpacity>
        <TouchableOpacity style={s.ghost} onPress={() => setUp(!up)}><Text style={s.ghostT}>{up ? 'I already have an account' : 'Create an account'}</Text></TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
