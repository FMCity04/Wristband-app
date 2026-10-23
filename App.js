import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, SafeAreaView, StatusBar } from 'react-native';
import { supabase } from './lib/supabase';
import Auth from './screens/Auth';
import Employee from './screens/Employee';
import Gate from './screens/Gate';
import Inside from './screens/Inside';
import DevLog from './screens/Developer';
import { s, c } from './lib/theme';

const VIEWS = { employee: Employee, gate: Gate, inside: Inside, log: DevLog };
// Which screens each role gets
const ALLOWED = {
  employee: ['employee'],
  admin: ['gate', 'inside'],
  gate: ['gate'],
  inside: ['inside'],
  developer: ['employee', 'gate', 'inside', 'log'],
};
const LABEL = { employee: 'Employee', admin: 'Admin', gate: 'Gate', inside: 'Inside', developer: 'Developer', log: 'Log' };

export default function App() {
  const [session, setSession] = useState(undefined);
  const [role, setRole] = useState(null);
  const [view, setView] = useState('employee');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => setSession(sess));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setRole(null);
    if (!session) return;
    supabase.from('profiles').select('role').eq('id', session.user.id).single()
      .then(({ data }) => {
        const r = ALLOWED[data?.role] ? data.role : 'employee';
        setRole(r);
        setView(ALLOWED[r][0]);
      });
  }, [session?.user?.id]);

  if (session === undefined || (session && !role)) return <View style={[s.screen, { justifyContent: 'center' }]}><ActivityIndicator color={c.acc} /></View>;
  if (!session) return <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}><StatusBar barStyle="light-content" /><Auth /></SafeAreaView>;

  const screens = ALLOWED[role];
  const Screen = VIEWS[view];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar barStyle="light-content" />
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 6 }}>
        {screens.length > 1 ? screens.map((v) => (
          <TouchableOpacity key={v} onPress={() => setView(v)} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: view === v ? c.fg : c.card }}>
            <Text style={{ color: view === v ? c.bg : c.fg, fontSize: 13 }}>{LABEL[v]}</Text>
          </TouchableOpacity>
        )) : <Text style={s.t}>{LABEL[role]}</Text>}
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={() => supabase.auth.signOut()}><Text style={s.m}>Sign out</Text></TouchableOpacity>
      </View>
      <Screen uid={session.user.id} />
    </SafeAreaView>
  );
}
