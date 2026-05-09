import { Ionicons } from '@expo/vector-icons'; // IMPORTANTE: No olvidar esta importación
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function CamaraPantalla({ onVideoGrabado, idUsuario }) {
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [grabando, setGrabando] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [segundos, setSegundos] = useState(15);
  const [flash, setFlash] = useState('off'); // Estado para el flash
  const cameraRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (grabando) {
      setSegundos(15);
      timerRef.current = setInterval(() => {
        setSegundos((prev) => {
          if (prev <= 1) {
            detenerGrabacion();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [grabando]);

  if (!camPermission || !micPermission) return <View style={styles.container} />;

  if (!camPermission.granted || !micPermission.granted) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          onPress={async () => {
            await requestCamPermission();
            await requestMicPermission();
          }}
          style={styles.botonPermiso}
        >
          <Text style={{ color: 'white', fontWeight: 'bold' }}>Activar Cámara y Audio</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const detenerGrabacion = () => {
    if (cameraRef.current && grabando) {
      cameraRef.current.stopRecording();
    }
  };

  const manejarGrabacion = async () => {
    if (!cameraRef.current || procesando) return;

    if (grabando) {
      detenerGrabacion();
    } else {
      setGrabando(true);
      try {
        const video = await cameraRef.current.recordAsync({
          quality: '720p',
          maxDuration: 15,
          videoBitrate: 1200000,
          mute: false,
        });

        setGrabando(false);
        setProcesando(true);

        setTimeout(async () => {
          try {
            if (onVideoGrabado) {
              await onVideoGrabado({
                uri: video.uri,
                idUsuarioDestino: idUsuario
              });
            }
          } catch (err) {
            Alert.alert('Error de Red', 'La conexión falló o el teléfono está saturado.');
            console.error(err);
          } finally {
            setProcesando(false);
          }
        }, 600);

      } catch (error) {
        console.error("Error al grabar:", error);
        Alert.alert('Error', 'No se pudo grabar el video');
        setGrabando(false);
        setProcesando(false);
      }
    }
  };

  if (procesando) {
    return (
      <View style={styles.containerLoading}>
        <ActivityIndicator size="large" color="#34C759" />
        <Text style={styles.textoCarga}>Procesando y subiendo...</Text>
        <Text style={styles.textoCargaSub}>Esto puede tardar unos segundos</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        ref={cameraRef}
        mode="video"
        enableTorch={flash === 'on'} // Controla la linterna
        barcodeScannerSettings={{ disabled: true }}
      />

      {/* Botón de Flash */}
      <TouchableOpacity
        style={styles.botonFlash}
        onPress={() => setFlash(prev => (prev === 'off' ? 'on' : 'off'))}
      >
        <Ionicons
          name={flash === 'on' ? "flash" : "flash-off"}
          size={28}
          color={flash === 'on' ? "#FFD60A" : "white"}
        />
      </TouchableOpacity>

      {grabando && (
        <View style={styles.contenedorContador}>
          <View style={styles.puntoRec} />
          <Text style={styles.textoContador}>00:{segundos < 10 ? `0${segundos}` : segundos}</Text>
        </View>
      )}

      <TouchableOpacity
        activeOpacity={0.8}
        style={[styles.botonFijoGrabar, grabando && styles.botonGrabando]}
        onPress={manejarGrabacion}
        disabled={procesando}
      >
        <View style={[styles.puntoRojo, grabando && styles.cuadradoRojo]} />
        <Text style={styles.etiqueta}>{grabando ? 'DETENER' : 'GRABAR'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  containerLoading: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center'
  },
  textoCarga: { color: 'white', marginTop: 20, fontWeight: 'bold', fontSize: 16 },
  textoCargaSub: { color: '#888', marginTop: 8, fontSize: 12 },
  contenedorContador: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1000,
  },
  puntoRec: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30', marginRight: 8 },
  textoContador: { color: 'white', fontWeight: 'bold', fontSize: 16, fontFamily: 'monospace' },
  botonPermiso: { backgroundColor: '#34C759', padding: 20, borderRadius: 15, alignSelf: 'center', marginTop: SCREEN_HEIGHT / 3 },
  botonFijoGrabar: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
    width: 85,
    height: 85,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 6,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  botonGrabando: { borderColor: '#FF3B30' },
  puntoRojo: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'red' },
  cuadradoRojo: { borderRadius: 4, width: 25, height: 25 },
  etiqueta: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
    position: 'absolute',
    bottom: -30,
    textShadowColor: 'black',
    textShadowRadius: 4,
  },
  botonFlash: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1001,
  },
});