import { useEffect, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { supabase } from '../lib/supabase';
import WristbandCount from '../components/WristbandCount';
import { s } from '../lib/theme';

export default function Gate() {
  const [g, setG] = useState(null);
  const [err, setErr] = useState('');
  const [left, setLeft] = useState(30);

  useEffect(() => {
    let live = true;
    const load = async () => {
      const { data, error } = await supabase.rpc('gate_code');
      if (!live) return;
      if (error) return setErr(error.message);
      setErr('');
      setG((old) => (old && old.slot === data.slot ? old : data));
    };
    load();
    const poll = setInterval(load, 3000);
    const cd = setInterval(() => setLeft(30 - (Math.floor(Date.now() / 1000) % 30)), 500);
    return () => { live = false; clearInterval(poll); clearInterval(cd); };
  }, []);

  return (
    <ScrollView style={s.screen} keyboardShouldPersistTaps="handled">
      <WristbandCount />
      <View style={s.card}>
        <Text style={s.h}>Entrance gate QR</Text>
        <Text style={s.m}>Employees scan this to receive a wristband. It changes every 30 seconds.</Text>
        <View style={s.qr}>{g ? <QRCode value={`G|${g.slot}|${g.token}`} size={240} /> : <View style={{ width: 240, height: 240 }} />}</View>
        <Text style={[s.m, { textAlign: 'center' }]}>{err || `Changes in about ${left}s`}</Text>
      </View>
    </ScrollView>
  );
}
