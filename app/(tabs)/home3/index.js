import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
// COMPONENTES
import CamaraLab3 from '../../../components/camara/CamaraLab3';
import BarraHistorias from '../../../components/componentes_home1/BarraHistorias'; //esta linea 
import CardUsuario from '../../../components/componentes_home1/CardUsuario'; ///esta linea
import ReproductorFull from '../../../components/componentes_home3/ReproductorHLS';
// FIREBASE
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes, uploadBytesResumable } from 'firebase/storage';
import { db, storage } from '../../../firebaseConfig';

export default function Home3() {
  const navigation = useNavigation();
  const [usuarios, setUsuarios] = useState([]);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [usuarioActivo, setUsuarioActivo] = useState(null); 
  const [publicandoId, setPublicandoId] = useState(null);
  const [mostrarCamara, setMostrarCamara] = useState(false);
  const [idDestino, setIdDestino] = useState(null);
  const [progresoSubida, setProgresoSubida] = useState(0);
  const router = useRouter();

  // --- CONTROL DEL BOTÓN ATRÁS ---
  useFocusEffect(
  useCallback(() => {
    const onBackPress = () => {
      // Prioridad 1: Cerrar el reproductor si está abierto
      if (usuarioActivo) {
        setUsuarioActivo(null);
        return true; 
      }
      // Prioridad 2: Cerrar la cámara si está abierta
      if (mostrarCamara) {
        setMostrarCamara(false);
        return true; 
      }
      // Prioridad 3: Si nada está abierto, mandame al menú principal (app/index.js)
      // Usamos replace para que no pueda volver a entrar a Home3 con el botón de atrás
      router.replace('/'); 
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove(); 
  }, [usuarioActivo, mostrarCamara])
);
  // --- OCULTAR TABS EN REPRODUCTOR ---
  useEffect(() => {
    navigation.getParent()?.setOptions({
      tabBarStyle: usuarioActivo ? { display: 'none' } : { 
        backgroundColor: '#ffffff',
        position: 'absolute',
        bottom: 30,
        left: 25,
        right: 25,
        borderRadius: 30,
        height: 60,
        display: 'flex',
        borderTopWidth: 0,
      }
    });
  }, [usuarioActivo]);

  // --- ESCUCHA DE FIREBASE ---
  useEffect(() => {
    const qU = query(collection(db, "usuarios_hls"), orderBy("fecha", "desc"));
    const unsubU = onSnapshot(qU, (snapU) => {
      const users = snapU.docs.map(d => ({ id: d.id, ...d.data() }));
      const qH = query(collection(db, "historias_hls"), orderBy("fecha", "asc"));
      onSnapshot(qH, (snapH) => {
        const stories = snapH.docs.map(d => d.data());
        const usersFinal = users.map(u => ({
          ...u,
          historias: stories.filter(h => h.usuarioId === u.id),
          publicado: stories.some(h => h.usuarioId === u.id)
        }));
        setUsuarios(usersFinal);
      });
    });
    return () => unsubU();
  }, []);

  const agregarUsuario = async () => {
    if (nuevoNombre.trim().length < 2) return;
    const colores = ['#FF4500', '#007AFF', '#34C759', '#AF52DE'];
    await addDoc(collection(db, "usuarios_hls"), {
      nombre: nuevoNombre,
      color: colores[Math.floor(Math.random() * colores.length)],
      fecha: serverTimestamp()
    });
    setNuevoNombre('');
  };

    const finalizarYSubirHLS = async ({ uri, thumbnailUri, idUsuarioDestino }) => {
  setMostrarCamara(false);
  setPublicandoId(idUsuarioDestino);

  try {
    const videoId = `${idUsuarioDestino}_${Date.now()}`;

    // 1. SUBIR VIDEO
    const resVideo = await fetch(uri);
    const blobVideo = await resVideo.blob();
    const videoRef = ref(storage, `hls_lab/${videoId}.mp4`);
    const uploadTask = uploadBytesResumable(videoRef, blobVideo);

    uploadTask.on('state_changed', 
      (s) => setProgresoSubida((s.bytesTransferred / s.totalBytes) * 100),
      (error) => {
         console.error("❌ Error video:", error);
         setPublicandoId(null);
      },
      async () => {
        const urlVideo = await getDownloadURL(uploadTask.snapshot.ref);
        let urlThumbnail = null;

        // 2. SUBIR MINIATURA (Usando fetch para evitar el error de ArrayBuffer)
        if (thumbnailUri) {
          try {
            console.log("📸 Subiendo miniatura...");
            const resThumb = await fetch(thumbnailUri);
            const blobThumb = await resThumb.blob(); 
            const thumbRef = ref(storage, `thumbnails/${videoId}.jpg`);
            
            await uploadBytes(thumbRef, blobThumb, { contentType: 'image/jpeg' });
            urlThumbnail = await getDownloadURL(thumbRef);
            console.log("✅ Miniatura subida con éxito");
          } catch (thumbError) {
            console.warn("⚠️ Falló miniatura:", thumbError.message);
          }
        }

        // 3. GUARDAR EN FIRESTORE
        await addDoc(collection(db, "historias_hls"), { 
          url: urlVideo, 
          thumbnail: urlThumbnail, 
          usuarioId: idUsuarioDestino, 
          fecha: serverTimestamp(),
          tipo: 'hls_pending' 
        });

        // 4. LIMPIEZA DE TEMPORALES
        try {
          await FileSystem.deleteAsync(uri, { idempotent: true });
          if (thumbnailUri) await FileSystem.deleteAsync(thumbnailUri, { idempotent: true });
        } catch (e) {}
        
        setPublicandoId(null);
        setProgresoSubida(0);
        console.log("🚀 Proceso completado.");
      }
    );
  } catch (e) {
    console.error("❌ Error general:", e);
    setPublicandoId(null);
  }
};

  if (mostrarCamara) return (
    <View style={styles.cameraContainer}>
      <CamaraLab3 idUsuario={idDestino} onVideoGrabado={finalizarYSubirHLS} />
      <TouchableOpacity style={styles.btnCerrarCam} onPress={() => setMostrarCamara(false)}>
        <Ionicons name="close" size={35} color="white" />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>LABORATORIO HLS</Text>
        <Text style={styles.subHeader}>Streaming Adaptativo Pro</Text>
      </View>

      <View style={styles.inputArea}>
        <TextInput 
          style={styles.input} 
          placeholder="Nombre del nuevo tester..." 
          value={nuevoNombre} 
          onChangeText={setNuevoNombre} 
          placeholderTextColor="#999" 
        />
        <TouchableOpacity style={styles.btnAgregar} onPress={agregarUsuario}>
          <Ionicons name="add" size={30} color="white" />
        </TouchableOpacity>
      </View>

      <BarraHistorias 
        usuarios={usuarios} 
        alPresionarUsuario={(u) => {
          if (u.publicado && u.historias && u.historias.length > 0) {
            setUsuarioActivo(u); 
          }
        }} 
      />

      <ScrollView style={styles.listaUsuarios} contentContainerStyle={{ paddingBottom: 100 }}>
        {usuarios.map(u => (
          <CardUsuario 
            key={u.id} 
            usuario={u} 
            publicandoId={publicandoId} 
            progreso={progresoSubida}
            alDarleAlMas={(id) => {
               setIdDestino(id); 
               setMostrarCamara(true);
            }}
          />
        ))}
      </ScrollView>

      {usuarioActivo && (
        <ReproductorFull 
          historias={usuarioActivo.historias} 
          alCerrar={() => setUsuarioActivo(null)} 
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerContainer: { marginTop: 60, marginBottom: 10, alignItems: 'center' },
  header: { fontWeight: '900', fontSize: 16, letterSpacing: 2, color: '#000' },
  subHeader: { color: '#007AFF', fontSize: 11, fontWeight: 'bold', marginTop: 2 },
  inputArea: { 
    flexDirection: 'row', 
    paddingHorizontal: 20, 
    paddingVertical: 15, 
    gap: 12,
    alignItems: 'center'
  },
  input: { 
    flex: 1, 
    backgroundColor: '#F2F2F7', 
    borderRadius: 15, 
    paddingHorizontal: 18, 
    height: 55, 
    color: '#000',
    fontSize: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2
  },
  btnAgregar: { 
    backgroundColor: '#007AFF', 
    width: 55, 
    height: 55, 
    borderRadius: 15, 
    justifyContent: 'center', 
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8
  },
  listaUsuarios: { flex: 1, marginTop: 10 },
  cameraContainer: { flex: 1, backgroundColor: 'black' },
  btnCerrarCam: { 
    position: 'absolute', 
    top: 50, 
    left: 20, 
    backgroundColor: 'rgba(0,0,0,0.5)', 
    padding: 10, 
    borderRadius: 25 
  }
});