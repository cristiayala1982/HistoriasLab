import * as Device from 'expo-device';
import { useRouter } from 'expo-router'; // <--- Importante para navegar
import { useEffect, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function MenuLaboratorio() {
  const router = useRouter(); // <--- El "conductor" de la app
  const [info, setInfo] = useState({ modelo: '', ram: 0, perfil: '' });

  useEffect(() => {
    const ramTotal = Device.totalMemory ? Device.totalMemory / (1024 ** 3) : 0;
    const modelo = Device.modelName || "Celular";
    let perfilAsignado = ramTotal > 4 ? "GAMA ALTA" : "GAMA BAJA";
    setInfo({ modelo, ram: ramTotal.toFixed(2), perfil: perfilAsignado });
  }, []);

  return (
    <ScrollView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Text style={styles.titulo}>LABORATORIO</Text>
      
      <View style={styles.card}>
        <Text style={styles.valor}>{info.modelo}</Text>
        <Text style={[styles.perfil, { color: info.perfil === "GAMA ALTA" ? '#00FF00' : '#FF4500' }]}>
          {info.perfil} ({info.ram} GB RAM)
        </Text>
      </View>

      <View style={styles.menu}>
        {/* BOTÓN PARA HOME 1 */}
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/home1')}>
          <Text style={styles.btnTxt}>PRUEBA 1: MP4 SIMPLE</Text>
          <Text style={styles.subTxt}>Detección de hardware y grabación</Text>
        </TouchableOpacity>

        {/* BOTÓN PARA HOME 2 */}
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/home2')}>
          <Text style={styles.btnTxt}>PRUEBA 2: DOBLE CALIDAD</Text>
          <Text style={styles.subTxt}>Archivos livianos para tablets</Text>
        </TouchableOpacity>

        {/* BOTÓN PARA HOME 3 */}
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/home3')}>
          <Text style={styles.btnTxt}>PRUEBA 3: STREAMING HLS</Text>
          <Text style={styles.subTxt}>Fragmentación de video</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20 },
  titulo: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginTop: 50, textAlign: 'center' },
  card: { backgroundColor: '#111', padding: 20, borderRadius: 15, marginVertical: 30, alignItems: 'center', borderWidth: 1, borderColor: '#333' },
  valor: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  perfil: { fontWeight: 'bold', marginTop: 5 },
  menu: { gap: 15 },
  btn: { backgroundColor: '#222', padding: 20, borderRadius: 15, borderWidth: 1, borderColor: '#444' },
  btnTxt: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  subTxt: { color: '#666', fontSize: 12, marginTop: 4 }
});