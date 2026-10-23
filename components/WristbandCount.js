import { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { s, c } from '../lib/theme';

// Shared by the Gate and Inside screens: whoever arrives first opens the event.
export default function WristbandCount({ onChange }) {
  const [st, setSt] = useState(null);
  const [count, setCount] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('event_status');
    if (!error) setSt(data);
  }, []);
  useEffect(() => { load(); const id = setInterval(load, 8000); return () => clearInterval(id); }, [load]);

  async function setCap(isNew) {
    const n = parseInt(count, 10);
    if (!n || n < 1) return Alert.alert('Enter the number of physical wristbands');
    const { data, error } = await supabase.rpc('set_wristband_cap', { p_cap: n, p_new: isNew });
    if (error) return Alert.alert('Could not set the count', error.message);
    setSt(data); setCount('');
    onChange && onChange();
  }
  function startNew() {
    if (st?.active) {
      Alert.alert('Start a new event?', 'Every pass issued so far will stop working.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start new', style: 'destructive', onPress: () => setCap(true) },
      ]);
    } else setCap(true);
  }

  return (
    <View style={s.card}>
      <Text style={s.h}>Physical wristbands</Text>
      <Text style={s.t}>{st?.active ? `${st.issued} given out, ${st.remaining} left of ${st.cap}` : 'No event open yet'}</Text>
      <TextInput style={[s.input, { marginTop: 10 }]} placeholder="Number of physical wristbands" placeholderTextColor={c.mut} keyboardType="number-pad" value={count} onChangeText={setCount} />
      {st?.active && <TouchableOpacity style={s.btn} onPress={() => setCap(false)}><Text style={s.btnT}>Update count</Text></TouchableOpacity>}
      <TouchableOpacity style={st?.active ? s.ghost : s.btn} onPress={startNew}><Text style={st?.active ? s.ghostT : s.btnT}>Start new event</Text></TouchableOpacity>
    </View>
  );
}
