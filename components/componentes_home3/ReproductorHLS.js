// === INICIO: IMPORTACIONES ===
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import Video from 'react-native-video';
// === FIN: IMPORTACIONES ===

const { width, height } = Dimensions.get('window');

export default function ReproductorHLS({ historias, alCerrar }) {
  
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [progreso, setProgreso] = useState(0); 
  const [estaListo, setEstaListo] = useState(false); // <--- NUEVA PIEZA DE SEGURIDAD
  
  const historiaActual = historias[indice];
  const timerRef = useRef(null);

  // === INICIO: RETRASO DE MONTAJE ===
  // Esperamos 500ms antes de intentar renderizar el video para evitar el crash del Modal
  useEffect(() => {
    const timer = setTimeout(() => setEstaListo(true), 500);
    return () => clearTimeout(timer);
  }, []);
  // === FIN: RETRASO DE MONTAJE ===

  useEffect(() => {
    setProgreso(0);
    if (!pausado && estaListo) {
      const interval = 50; 
      const duracionTotal = 5000; 
      const incremento = (interval / duracionTotal) * 100;

      timerRef.current = setInterval(() => {
        setProgreso((prev) => {
          if (prev >= 100) {
            clearInterval(timerRef.current);
            irSiguiente();
            return 100;
          }
          return prev + incremento;
        });
      }, interval);
    }
    return () => clearInterval(timerRef.current);
  }, [indice, pausado, estaListo]);

  const irSiguiente = () => {
    if (indice < historias.length - 1) setIndice(indice + 1);
    else alCerrar();
  };

  return (
    <Modal visible={true} transparent={false} animationType="fade">
      <View style={styles.container}>
        
        {!estaListo ? (
          <View style={styles.centro}><ActivityIndicator color="white" /></View>
        ) : (
          <Pressable 
            style={StyleSheet.absoluteFill}
            onPress={(evt) => {
              const x = evt.nativeEvent.locationX;
              x < width / 3 ? (indice > 0 && setIndice(indice - 1)) : irSiguiente();
            }}
            onLongPress={() => setPausado(true)}
            onPressOut={() => setPausado(false)}
          >
            {/* RENDERIZADO CON BUFFER SEGURO */}
            <Video
              source={{ uri: historiaActual.url }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              paused={pausado}
              onEnd={irSiguiente}
              // Esta línea es VITAL para Android:
              bufferConfig={{
                minBufferMs: 5000,
                maxBufferMs: 15000,
                bufferForPlaybackMs: 2500,
                bufferForPlaybackAfterRebufferMs: 5000
              }}
              onError={(e) => console.log("Error Video:", e)}
            />
          </Pressable>
        )}

        {/* BARRAS DE PROGRESO */}
        <View style={styles.contenedorBarras}>
          {historias.map((_, i) => (
            <View key={i} style={styles.fondoBarra}>
              <View style={[styles.rellenoBarra, { width: i < indice ? '100%' : i === indice ? `${progreso}%` : '0%' }]} />
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.botonX} onPress={alCerrar}>
          <Ionicons name="close" size={34} color="white" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'black' },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  contenedorBarras: { flexDirection: 'row', position: 'absolute', top: 50, left: 10, right: 10, height: 3, gap: 5 },
  fondoBarra: { flex: 1, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, overflow: 'hidden' },
  rellenoBarra: { height: '100%', backgroundColor: 'white' },
  botonX: { position: 'absolute', top: 55, right: 15, zIndex: 20, padding: 10 }
});