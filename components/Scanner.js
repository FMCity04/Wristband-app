import { useRef } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { s, c } from '../lib/theme';

export default function Scanner({ onScan, onCancel }) {
  const [perm, ask] = useCameraPermissions();
  const done = useRef(false);
  if (!perm) return null;
  if (!perm.granted) {
    return (
      <View style={s.card}>
        <Text style={s.t}>Camera access is needed to scan QR codes.</Text>
        <TouchableOpacity style={s.btn} onPress={ask}><Text style={s.btnT}>Allow camera</Text></TouchableOpacity>
        <TouchableOpacity style={s.ghost} onPress={onCancel}><Text style={s.ghostT}>Cancel</Text></TouchableOpacity>
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <CameraView
        style={{ flex: 1, borderRadius: 16, overflow: 'hidden' }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => { if (done.current) return; done.current = true; onScan(data); }}
      />
      <TouchableOpacity style={[s.ghost, { borderColor: c.line }]} onPress={onCancel}><Text style={s.ghostT}>Cancel</Text></TouchableOpacity>
    </View>
  );
}
