import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { supabase } from '../lib/supabase';
import { s, c } from '../lib/theme';

export default function DevLog() {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [all, setAll] = useState(false); // false = current event only
  const [open, setOpen] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    let q = supabase.from('scan_log').select('*').order('created_at', { ascending: false }).limit(100);
    if (!all) {
      const { data: st } = await supabase.rpc('event_status');
      if (!st?.active) { setOpen(false); setRows([]); setBusy(false); setErr(''); return; }
      setOpen(true);
      q = q.eq('event_id', st.id);
    }
    const { data, error } = await q;
    setBusy(false);
    setErr(error ? error.message : '');
    setRows(data || []);
  }, [all]);
  useEffect(() => { load(); }, [load]);

  return (
    <View style={s.screen}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={s.h}>{all ? 'All scans (30 days)' : 'Scan log, current event'}</Text>
        <TouchableOpacity onPress={() => setAll(!all)}><Text style={s.m}>{all ? 'Current only' : 'Show earlier'}</Text></TouchableOpacity>
      </View>
      {!!err && <Text style={[s.m, { color: c.bad }]}>{err}</Text>}
      <FlatList
        data={rows}
        keyExtractor={(r) => String(r.id)}
        refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={c.mut} />}
        ListEmptyComponent={<Text style={s.m}>{!all && !open ? 'No event is open. Start one in the Inside screen.' : 'No scans yet. Pull down to refresh.'}</Text>}
        renderItem={({ item: r }) => (
          <View style={{ borderTopColor: c.line, borderTopWidth: 1, paddingVertical: 8 }}>
            <Text style={{ color: r.ok ? c.ok : c.bad, fontWeight: '700' }}>{r.ok ? 'Valid' : 'Rejected'}  <Text style={s.m}>{new Date(r.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</Text></Text>
            <Text style={s.m}>{r.reason || 'OK'} | code age {r.age_ms ?? '-'} ms | pass {String(r.pass_user).slice(-4).toUpperCase()}</Text>
          </View>
        )}
      />
    </View>
  );
}
