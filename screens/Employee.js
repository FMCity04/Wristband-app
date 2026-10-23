import { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Animated, Easing, AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { usePreventScreenCapture, addScreenshotListener } from 'expo-screen-capture';
import { supabase } from '../lib/supabase';
import { hueOf, shortId } from '../lib/pass';
import Scanner from '../components/Scanner';
import { s, c } from '../lib/theme';

const hm = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export default function Employee({ uid }) {
  usePreventScreenCapture(); // Android blocks screenshots and recording; iOS blanks recordings
  const [pass, setPass] = useState(null); // { name, payroll }
  const [name, setName] = useState('');
  const [payroll, setPayroll] = useState('');
  const [mode, setMode] = useState(null); // 'gate' | 'door' while the camera is open
  const [msg, setMsg] = useState('');
  const [checkedAt, setCheckedAt] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [now, setNow] = useState('');
  const stripe = useRef(new Animated.Value(0)).current;
  const key = 'pass_' + uid.replace(/-/g, '');

  useEffect(() => { SecureStore.getItemAsync(key).then((v) => v && setPass(JSON.parse(v))); }, []);

  useEffect(() => {
    Animated.loop(Animated.timing(stripe, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true })).start();
    const clock = setInterval(() => setNow(new Date().toLocaleTimeString('en-GB')), 250);
    const sub1 = AppState.addEventListener('change', (st) => setHidden(st !== 'active'));
    const sub2 = addScreenshotListener(() => { setHidden(true); setTimeout(() => setHidden(false), 8000); });
    return () => { clearInterval(clock); sub1.remove(); sub2.remove(); };
  }, []);

  // Ask the server whether the wristband was checked in, released or replaced by a new event
  useEffect(() => {
    if (!pass || checkedAt) return;
    const poll = async () => {
      const { data, error } = await supabase.rpc('my_pass_status');
      if (error || !data) return;
      if (data.state === 'checked_in') setCheckedAt(data.checked_in_at);
      else if (data.state === 'none') {
        await SecureStore.deleteItemAsync(key);
        setPass(null);
        setMsg('Your wristband is no longer valid. Scan the gate again to get a new one.');
      }
    };
    poll();
    const id = setInterval(poll, 4000);
    return () => clearInterval(id);
  }, [pass, checkedAt]);

  async function onGate(data) {
    setMode(null);
    const n = name.trim();
    const pr = payroll.trim();
    const a = data.split('|');
    if (!n || !pr) return setMsg('Enter your full name and payroll number first.');
    if (a[0] !== 'G' || !a[1] || !a[2]) return setMsg('That is not a gate code.');
    const { error } = await supabase.rpc('issue_pass', { p_slot: Number(a[1]), p_token: a[2], p_name: n, p_payroll: pr });
    if (error) {
      const m = error.message;
      return setMsg(
        m.includes('expired') ? 'Gate code expired. Scan again.' :
        m.includes('no wristbands left') ? 'All wristbands have been given out.' :
        m.includes('no active event') ? 'No event is open yet. Ask the gate admin.' :
        m.includes('payroll number already') ? 'That payroll number already has a wristband.' :
        'Could not issue your pass: ' + m);
    }
    const p = { name: n, payroll: pr };
    await SecureStore.setItemAsync(key, JSON.stringify(p));
    setMsg(''); setCheckedAt(null);
    setPass(p);
  }

  async function onDoor(data) {
    setMode(null);
    const a = data.split('|');
    if (a[0] !== 'D' || a.length !== 4) return setMsg('That is not a door code.');
    const { data: r, error } = await supabase.rpc('check_in', { p_admin: a[1], p_slot: Number(a[2]), p_token: a[3] });
    if (error) {
      const m = error.message;
      return setMsg(m.includes('expired') ? 'Door code expired. Scan the current one.' : m.includes('invalid') ? 'That door code is not valid.' : 'Could not check in: ' + m);
    }
    if (r.ok || r.repeat) { setMsg(''); setCheckedAt(r.at); }
    else setMsg(r.reason + '.');
  }

  if (mode) return <View style={s.screen}><Scanner onScan={mode === 'gate' ? onGate : onDoor} onCancel={() => setMode(null)} /></View>;

  if (!pass) {
    return (
      <View style={s.screen}>
        <View style={s.card}>
          <Text style={s.h}>Get your wristband</Text>
          <TextInput style={s.input} placeholder="Full name" placeholderTextColor={c.mut} value={name} onChangeText={setName} />
          <TextInput style={s.input} placeholder="Payroll number" placeholderTextColor={c.mut} autoCapitalize="characters" value={payroll} onChangeText={setPayroll} />
          <TouchableOpacity style={s.btn} onPress={() => setMode('gate')}><Text style={s.btnT}>Scan gate QR</Text></TouchableOpacity>
          {!!msg && <Text style={[s.m, { marginTop: 10 }]}>{msg}</Text>}
        </View>
      </View>
    );
  }

  const hue = hueOf(uid);
  const shift = stripe.interpolate({ inputRange: [0, 1], outputRange: [0, 40] });
  return (
    <View style={[s.screen, hidden && { opacity: 0.02 }]}>
      <View style={{ height: 88, borderRadius: 14, overflow: 'hidden', backgroundColor: `hsl(${hue},85%,45%)`, marginBottom: 12 }}>
        <Animated.View style={{ position: 'absolute', top: -60, left: -80, width: 600, height: 300, transform: [{ translateX: shift }, { rotate: '45deg' }] }}>
          {Array.from({ length: 24 }).map((_, i) => (
            <View key={i} style={{ height: 14, backgroundColor: i % 2 ? `hsl(${hue},85%,36%)` : `hsl(${hue},85%,52%)` }} />
          ))}
        </Animated.View>
        <View style={{ position: 'absolute', left: 16, right: 16, top: 14, bottom: 14, backgroundColor: 'rgba(0,0,0,0.72)', borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14 }}>
          <View><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{pass.name}</Text><Text style={{ color: '#fff', opacity: 0.8, fontSize: 12 }}>{pass.payroll ? 'Payroll ' + pass.payroll : 'Pass ' + shortId(uid)}</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={{ color: '#fff', opacity: 0.8, fontSize: 11 }}>live</Text><Text style={{ color: '#fff', fontWeight: '700', fontSize: 20 }}>{now}</Text></View>
        </View>
      </View>
      {checkedAt ? (
        <View style={[s.card, { alignItems: 'center', paddingVertical: 28 }]}>
          <Text style={{ color: c.ok, fontSize: 28, fontWeight: '800' }}>Checked in</Text>
          <Text style={[s.t, { marginTop: 6 }]}>Verified at {hm(checkedAt)}</Text>
        </View>
      ) : (
        <View style={s.card}>
          <Text style={s.h}>Check in at the door</Text>
          <Text style={s.m}>When you reach the inside admin, scan the QR code on their screen.</Text>
          <TouchableOpacity style={s.btn} onPress={() => setMode('door')}><Text style={s.btnT}>Scan door QR</Text></TouchableOpacity>
          {!!msg && <Text style={[s.m, { marginTop: 10 }]}>{msg}</Text>}
        </View>
      )}
      <TouchableOpacity style={s.ghost} onPress={async () => { await SecureStore.deleteItemAsync(key); setPass(null); setCheckedAt(null); }}><Text style={s.ghostT}>Clear pass from this phone</Text></TouchableOpacity>
    </View>
  );
}
