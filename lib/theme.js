import { StyleSheet } from 'react-native';

export const c = { bg: '#101113', card: '#1b1c1f', line: '#2c2d31', fg: '#f0f0ec', mut: '#9a9a94', ok: '#2fbf71', bad: '#e5484d', acc: '#5b7bff' };

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg, padding: 16 },
  card: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 12 },
  h: { color: c.fg, fontSize: 18, fontWeight: '700', marginBottom: 8 },
  t: { color: c.fg, fontSize: 16 },
  m: { color: c.mut, fontSize: 14 },
  input: { backgroundColor: c.bg, borderColor: c.line, borderWidth: 1, borderRadius: 10, padding: 12, color: c.fg, fontSize: 16, marginBottom: 10 },
  btn: { backgroundColor: c.acc, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 6 },
  btnT: { color: '#fff', fontWeight: '700', fontSize: 16 },
  ghost: { borderColor: c.line, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 8 },
  ghostT: { color: c.fg, fontSize: 14 },
  qr: { backgroundColor: '#fff', padding: 12, borderRadius: 12, alignSelf: 'center', marginVertical: 10 },
});
