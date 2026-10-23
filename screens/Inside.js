import { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { supabase } from '../lib/supabase';
import WristbandCount from '../components/WristbandCount';
import { s, c } from '../lib/theme';

const AMBER = '#d9a21b';
const hm = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const kind = (r) => (r.ok ? 'ok' : (r.reason || '').startsWith('Already') ? 'repeat' : 'bad');
const colour = { ok: c.ok, repeat: AMBER, bad: c.bad };
const label = { ok: 'Valid', repeat: 'Already used', bad: 'Rejected' };

export default function Inside({ uid }) {
  const [tab, setTab] = useState('door');
  const [door, setDoor] = useState(null);
  const [left, setLeft] = useState(10);
  const [feed, setFeed] = useState([]);
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');

  // Door QR: rotates every 10 seconds
  useEffect(() => {
    if (tab !== 'door') return;
    let live = true;
    const load = async () => {
      const { data, error } = await supabase.rpc('door_code');
      if (!live) return;
      if (error) return setErr(error.message);
      setErr('');
      setDoor((old) => (old && old.slot === data.slot ? old : data));
    };
    load();
    const poll = setInterval(load, 2500);
    const cd = setInterval(() => setLeft(10 - (Math.floor(Date.now() / 1000) % 10)), 500);
    return () => { live = false; clearInterval(poll); clearInterval(cd); };
  }, [tab]);

  // Live feed of people who just scanned the door QR
  useEffect(() => {
    if (tab !== 'door') return;
    let live = true;
    const load = async () => {
      const { data, error } = await supabase.rpc('door_feed');
      if (live && !error) setFeed(data || []);
    };
    load();
    const id = setInterval(load, 1200);
    return () => { live = false; clearInterval(id); };
  }, [tab]);

  const loadRows = useCallback(async () => {
    const { data, error } = await supabase.rpc('list_passes');
    if (!error) setRows(data || []);
  }, []);
  useEffect(() => {
    if (tab !== 'wristbands') return;
    loadRows();
    const id = setInterval(loadRows, 10000);
    return () => clearInterval(id);
  }, [tab, loadRows]);

  function release(r) {
    Alert.alert('Release this wristband?', `${r.name} (${r.payroll}) loses their digital wristband and it goes back in the pool.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Release', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('release_pass', { p_uid: r.user_id });
        if (error) Alert.alert('Could not release', error.message);
        loadRows();
      } },
    ]);
  }

  const seg = (on) => ({ flex: 1, padding: 10, alignItems: 'center', borderRadius: 10, backgroundColor: on ? c.fg : c.card, borderWidth: 1, borderColor: c.line });
  const latest = feed[0];

  return (
    <ScrollView style={s.screen} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        <TouchableOpacity style={seg(tab === 'door')} onPress={() => setTab('door')}><Text style={{ color: tab === 'door' ? c.bg : c.fg }}>Door</Text></TouchableOpacity>
        <TouchableOpacity style={seg(tab === 'wristbands')} onPress={() => setTab('wristbands')}><Text style={{ color: tab === 'wristbands' ? c.bg : c.fg }}>Wristbands</Text></TouchableOpacity>
      </View>

      {tab === 'door' && (
        <>
          <View style={s.card}>
            <Text style={s.h}>Door QR</Text>
            <Text style={s.m}>Employees scan this with their own phone to check in. It changes every 10 seconds.</Text>
            <View style={s.qr}>{door ? <QRCode value={`D|${uid}|${door.slot}|${door.token}`} size={240} /> : <View style={{ width: 240, height: 240 }} />}</View>
            <Text style={[s.m, { textAlign: 'center' }]}>{err || `Changes in about ${left}s`}</Text>
          </View>

          {latest ? (
            <View style={{ backgroundColor: colour[kind(latest)], borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>{label[kind(latest)]}</Text>
              <Text style={{ color: '#fff', fontSize: 26, fontWeight: '700', marginTop: 8, textAlign: 'center' }}>{latest.name || 'Unknown'}</Text>
              {!!latest.payroll && <Text style={{ color: '#fff', fontSize: 20, marginTop: 4 }}>Payroll {latest.payroll}</Text>}
              {!!latest.reason && <Text style={{ color: '#fff', marginTop: 8, textAlign: 'center' }}>{latest.reason}</Text>}
            </View>
          ) : <View style={s.card}><Text style={s.m}>Waiting for the first person to check in.</Text></View>}

          {feed.length > 1 && (
            <View style={s.card}>
              <Text style={s.h}>Earlier check-ins</Text>
              {feed.slice(1).map((r, i) => (
                <View key={i} style={{ borderTopColor: c.line, borderTopWidth: 1, paddingVertical: 8 }}>
                  <Text style={s.t}>{r.name || 'Unknown'}{r.payroll ? '  ' + r.payroll : ''}</Text>
                  <Text style={{ color: colour[kind(r)], fontSize: 13 }}>{label[kind(r)]} | {hm(r.created_at)}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {tab === 'wristbands' && (
        <>
          <WristbandCount onChange={loadRows} />
          <View style={s.card}>
            <Text style={s.h}>Issued wristbands ({rows.length})</Text>
            {rows.length === 0 && <Text style={s.m}>None yet</Text>}
            {rows.map((r) => (
              <View key={r.user_id} style={{ borderTopColor: c.line, borderTopWidth: 1, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.t}>{r.name}</Text>
                  <Text style={s.m}>{r.payroll} | {r.checked_in_at ? 'Checked in ' + hm(r.checked_in_at) : 'Not checked in'}</Text>
                </View>
                {!r.checked_in_at && <TouchableOpacity onPress={() => release(r)}><Text style={{ color: c.bad }}>Release</Text></TouchableOpacity>}
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
