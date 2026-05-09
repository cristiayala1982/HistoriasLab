import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as VideoThumbnails from 'expo-video-thumbnails'; // <--- IMPORTANTE
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { comprimirVideoPro } from '../componentes_home3/compresor3';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function CamaraLab3({ onVideoGrabado, idUsuario }) {
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [grabando, setGrabando] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [segundos, setSegundos] = useState(30);
  const [flash, setFlash] = useState('off'); 

  const cameraRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (grabando) {
      setSegundos(30);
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
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [grabando]);

  if (!camPermission || !micPermission) return <View style={styles.container} />;
  if (!camPermission.granted || !micPermission.granted) {
    return (
      <View style={styles.container}>
        <TouchableOpacity onPress={async () => { await requestCamPermission(); await requestMicPermission(); }} style={styles.botonPermiso}>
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
        console.log("🎥 [CAMARA] Iniciando grabación de 30s...");
        const video = await cameraRef.current.recordAsync({
          quality: '720p',
          maxDuration: 30,
          videoBitrate: 5000000,
          mute: false,
        });

        setGrabando(false);
        setProcesando(true);
        console.log("✅ [CAMARA] Grabación finalizada. URI original:", video.uri);

        // 1. GENERAR MINIATURA (Thumbnail)
        console.log("📸 [SISTEMA] Generando miniatura del video...");
        let miniaturaUri = null;
        try {
          const { uri } = await VideoThumbnails.getThumbnailAsync(video.uri, {
            time: 0, // Captura el segundo 0
            quality: 0.7,
          });
          miniaturaUri = uri;
          console.log("🖼️ [SISTEMA] Miniatura generada con éxito:", miniaturaUri);
        } catch (e) {
          console.warn("⚠️ [ERROR] No se pudo crear la miniatura, se enviará solo el video:", e);
        }

        // 2. COMPRESIÓN
        console.log("⚙️ [COMPRESOR] Iniciando optimización de peso...");
        const videoOptimizado = await comprimirVideoPro(video.uri);
        console.log("📦 [COMPRESOR] Video optimizado listo:", videoOptimizado);

        if (onVideoGrabado) {
          console.log("🚀 [NUBE] Enviando video y miniatura al servidor...");
          // Enviamos ambos archivos a tu función de subida
          await onVideoGrabado({
            uri: videoOptimizado,
            thumbnailUri: miniaturaUri, // <--- NUEVO CAMPO
            idUsuarioDestino: idUsuario
          });
        }
      } catch (error) {
        console.error("❌ [ERROR CRÍTICO]:", error);
        Alert.alert('Error', 'Hubo un problema con la cámara o el disco.');
        setGrabando(false);
      } finally {
        setProcesando(false);
      }
    }
  };

  if (procesando) {
    return (
      <View style={styles.containerLoading}>
        <ActivityIndicator size="large" color="#34C759" />
        <Text style={styles.textoCarga}>Procesando video de 30s...</Text>
        <Text style={styles.textoCargaSub}>Optimizando peso para el servidor</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        ref={cameraRef}
        mode="video"
        enableTorch={flash === 'on'} 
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

      {/* Contador REC */}
      {grabando && (
        <View style={styles.contenedorContador}>
          <View style={styles.puntoRec} />
          <Text style={styles.textoContador}>00:{segundos < 10 ? `0${segundos}` : segundos}</Text>
        </View>
      )}

      {/* Botón Disparador */}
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