import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

export default function ReproductorFull({ historias, alCerrar }) {
  const [indiceActual, setIndiceActual] = useState(0);
  const [progreso, setProgreso] = useState(0);
  const [estaCargando, setEstaCargando] = useState(true);
  const montado = useRef(true);

  // CAMBIO 1: Solo 2 players para G7 Power. Anterior no precargamos
  const playerActual = useVideoPlayer(null, p => {
    p.loop = false;
    p.muted = false;
  });

  const playerSiguiente = useVideoPlayer(null);

  // CAMBIO 2: Resetear SIEMPRE al montar, no solo cuando cambian historias
  useEffect(() => {
    setIndiceActual(0);
    setProgreso(0);
    setEstaCargando(true);
  }, []);

  // Si no hay historias, salir
  useEffect(() => {
    if (!historias || historias.length === 0) {
      alCerrar();
    }
  }, [historias]);

  // Cargar video actual + precargar solo el siguiente
// BLOQUE A CORREGIR: Carga secuencial estricta
  useEffect(() => {
    const cargarVideos = async () => {
      const urlActual = historias[indiceActual]?.url;
      const urlSiguiente = historias[indiceActual + 1]?.url;

      if (!urlActual) return;

      if (montado.current) {
        setEstaCargando(true);
        setProgreso(0);
      }

      try {
        // 1. Cargar y asegurar la reproducción de la historia ACTUAL
        await playerActual.replaceAsync(urlActual);
        
        if (montado.current) {
          playerActual.play();
        }

        // 2. IMPORTANTE: Esperar a que el primer video respire antes de precargar el otro
        // Esto evita que el buffer del segundo "pise" al primero en el Moto G7
        if (urlSiguiente && montado.current) {
          setTimeout(() => {
            playerSiguiente.replaceAsync(urlSiguiente).catch(() => {});
          }, 1200); // Aumentamos a 1.2s para mayor estabilidad
        }
      } catch (e) {
        console.error('Error cargando video:', e);
        if (montado.current) {
          setEstaCargando(false);
          irASiguiente();
        }
      }
    };

    if (historias && historias.length > 0) {
      cargarVideos();
    }
  }, [indiceActual]); // <--- Elimina 'historias' de aquí para evitar recargas raras

  useEffect(() => {
    const sourceLoadSub = playerActual.addListener('sourceLoad', () => {
      if (montado.current) {
        playerActual.play();
      }
    });

    const playingSub = playerActual.addListener('playingChange', (isPlaying) => {
      if (isPlaying && montado.current) {
        setEstaCargando(false);
      }
    });

    const timeSub = playerActual.addListener('timeUpdate', (p) => {
      if (playerActual.duration > 0 && montado.current) {
        setProgreso((p.currentTime / playerActual.duration) * 100);
      }
    });

    const endSub = playerActual.addListener('playToEnd', () => {
      irASiguiente();
    });

    const errorSub = playerActual.addListener('error', (err) => {
      console.error('Error player:', err);
      if (montado.current) {
        setEstaCargando(false);
        irASiguiente();
      }
    });

    return () => {
      sourceLoadSub.remove();
      playingSub.remove();
      timeSub.remove();
      endSub.remove();
      errorSub.remove();
    };
  }, []);

  // Cleanup al desmontar
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      try {
        playerActual.pause();
        playerSiguiente.pause();
        Promise.all([
          playerActual.replaceAsync(null).catch(() => {}),
          playerSiguiente.replaceAsync(null).catch(() => {}),
        ]);
      } catch {}
    };
  }, []);

  const irASiguiente = () => {
    if (indiceActual < historias.length - 1) {
      try {
        playerActual.pause();
      } catch {}
      setIndiceActual(prev => prev + 1);
    } else {
      // CAMBIO 3: Cerrar directo sin esperar
      cerrarYLimpiar();
    }
  };

  const irAAnterior = () => {
    if (indiceActual > 0) {
      try {
        playerActual.pause();
      } catch {}
      setIndiceActual(prev => prev - 1);
    }
  };

  // CAMBIO 4: No esperamos al replaceAsync. Cerramos ya
  const cerrarYLimpiar = () => {
    try {
      playerActual.pause();
      playerSiguiente.pause();
      // No esperamos con await. Liberamos y cerramos
      playerActual.replaceAsync(null).catch(() => {});
      playerSiguiente.replaceAsync(null).catch(() => {});
    } catch {}
    alCerrar();
  };

  if (!historias || historias.length === 0 ||!historias[indiceActual]) {
    return null;
  }

  return (
    <View style={styles.fullScreenPlayer}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }]} />

      <VideoView
        style={styles.videoStyle}
        player={playerActual}
        nativeControls={false}
        contentFit="cover"
        allowsPictureInPicture={false}
      />

      {/* CAMBIO 5: Solo 1 buffer para siguiente. Anterior no */}
      <View style={styles.hiddenBuffer}>
        <VideoView player={playerSiguiente} />
      </View>

      {estaCargando && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#ffffff" />
        </View>
      )}

      <TouchableOpacity style={styles.btnClose} onPress={cerrarYLimpiar}>
        <Ionicons name="chevron-down" size={40} color="white" />
      </TouchableOpacity>

      <View style={styles.headerHistorias}>
        {historias.map((_, i) => (
          <View key={i} style={styles.segmentoFondo}>
            <View style={[
              styles.segmentoActivo,
              { width: i < indiceActual? '100%' : (i === indiceActual? `${progreso}%` : '0%') }
            ]} />
          </View>
        ))}
      </View>

      <View style={styles.controlesTouch}>
        <TouchableOpacity
          style={styles.touchArea}
          activeOpacity={1}
          onPress={irAAnterior}
          onLongPress={() => playerActual.pause()}
          onPressOut={() => {
            if (!playerActual.playing) playerActual.play();
          }}
        />
        <TouchableOpacity
          style={styles.touchArea}
          activeOpacity={1}
          onPress={irASiguiente}
          onLongPress={() => playerActual.pause()}
          onPressOut={() => {
            if (!playerActual.playing) playerActual.play();
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreenPlayer: {...StyleSheet.absoluteFillObject, backgroundColor: '#000', zIndex: 99999 },
  videoStyle: { width: '100%', height: '100%' },
  hiddenBuffer: { width: 1, height: 1, opacity: 0, position: 'absolute', top: -9999 },
  loadingOverlay: {
...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 10005
  },
  btnClose: { position: 'absolute', top: 60, left: 20, zIndex: 10002 },
  headerHistorias: {
    position: 'absolute',
    top: 45,
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: 10,
    gap: 5,
    zIndex: 10001
  },
  segmentoFondo: { flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 },
  segmentoActivo: { height: 3, backgroundColor: 'white', borderRadius: 2 },
  controlesTouch: {...StyleSheet.absoluteFillObject, flexDirection: 'row', zIndex: 10000 },
  touchArea: { flex: 1 }
});