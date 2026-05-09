import { Ionicons } from '@expo/vector-icons';
import { useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { useNavigation } from 'expo-router'; // <--- CAMBIO 1: Importar esto
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// COMPONENTES NUEVOS
import CamaraPantalla from '../../../components/camara/CamaraLab1';
import BarraHistorias from '../../../components/componentes_home1/BarraHistorias';
import CardUsuario from '../../../components/componentes_home1/CardUsuario';
import ReproductorFull from '../../../components/componentes_home1/ReproductorFull';

// FIREBASE
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { db, storage } from '../../../firebaseConfig';

export default function Home1() {
  const navigation = useNavigation(); // <--- CAMBIO 2: Inicializar navegación
  const [usuarios, setUsuarios] = useState([]);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [usuarioActivo, setUsuarioActivo] = useState(null); 
  const [publicandoId, setPublicandoId] = useState(null);
  const [mostrarCamara, setMostrarCamara] = useState(false);
  const [idDestino, setIdDestino] = useState(null);
  const [progresoSubida, setProgresoSubida] = useState(0);

  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();

  // --- CAMBIO 3: Efecto para OCULTAR la barra blanca cuando hay video ---
  useEffect(() => {
    // Buscamos al padre (Tabs) y le cambiamos el estilo
    navigation.getParent()?.setOptions({
      tabBarStyle: usuarioActivo 
        ? { display: 'none' } 
        : { 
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
  }, [usuarioActivo, navigation]);

  // ESCUCHA PROFESIONAL (Tu código sigue igual debajo...)
  useEffect(() => {
    const qU = query(collection(db, "usuarios_lab"), orderBy("fecha", "desc"));
    const unsubU = onSnapshot(qU, (snapU) => {
      const users = snapU.docs.map(d => ({ id: d.id, ...d.data() }));
      const qH = query(collection(db, "historias_lab"), orderBy("fecha", "asc"));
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

  // ... (agregarUsuario y finalizarYSubir siguen igual)

  const agregarUsuario = async () => {
    if (nuevoNombre.trim().length < 2) return;
    const colores = ['#FF4500', '#007AFF', '#34C759', '#AF52DE'];
    await addDoc(collection(db, "usuarios_lab"), {
      nombre: nuevoNombre,
      color: colores[Math.floor(Math.random() * colores.length)],
      fecha: serverTimestamp()
    });
    setNuevoNombre('');
  };

  const finalizarYSubir = async ({ uri, idUsuarioDestino }) => {
    setMostrarCamara(false);
    setPublicandoId(idUsuarioDestino);
    const res = await fetch(uri);
    const blob = await res.blob();
    const storageRef = ref(storage, `laboratorio/${idUsuarioDestino}_${Date.now()}.mp4`);
    const uploadTask = uploadBytesResumable(storageRef, blob);

    uploadTask.on('state_changed', 
      (s) => setProgresoSubida((s.bytesTransferred / s.totalBytes) * 100),
      () => setPublicandoId(null),
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        await addDoc(collection(db, "historias_lab"), { url, usuarioId: idUsuarioDestino, fecha: serverTimestamp() });
        setPublicandoId(null);
        setProgresoSubida(0);
      }
    );
  };

  if (mostrarCamara) return (
    <View style={styles.cameraContainer}>
      <CamaraPantalla idUsuario={idDestino} onVideoGrabado={finalizarYSubir} />
      <TouchableOpacity style={styles.btnCerrarCam} onPress={() => setMostrarCamara(false)}><Ionicons name="close" size={35} color="white" /></TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>LABORATORIO CLARO</Text>
        <Text style={styles.subHeader}>Sincronización Real</Text>
      </View>

      <View style={styles.inputArea}>
        <TextInput style={styles.input} placeholder="Nuevo usuario..." value={nuevoNombre} onChangeText={setNuevoNombre} />
        <TouchableOpacity style={styles.btnAgregar} onPress={agregarUsuario}><Ionicons name="person-add" size={24} color="white" /></TouchableOpacity>
      </View>

      <BarraHistorias 
        usuarios={usuarios} 
        alPresionarUsuario={(u) => {
          // CAMBIO CLAVE: Enviamos el objeto 'u' completo al estado
          if (u.publicado && u.historias && u.historias.length > 0) {
            setUsuarioActivo(u); 
          }
        }} 
      />

      <ScrollView style={styles.listaUsuarios}>
        {usuarios.map(u => (
          <CardUsuario 
            key={u.id} 
            usuario={u} 
            publicandoId={publicandoId} 
            progreso={progresoSubida}
            alDarleAlMas={async (id) => {
              const cam = await requestCamPermission();
              const mic = await requestMicPermission();
              if (cam.granted && mic.granted) { setIdDestino(id); setMostrarCamara(true); }
            }}
          />
        ))}
      </ScrollView>

      {/* CAMBIO CLAVE: Pasamos el array de historias al reproductor */}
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
  header: { fontWeight: '900', fontSize: 14, letterSpacing: 2 },
  subHeader: { color: '#34C759', fontSize: 10, fontWeight: 'bold' },
  inputArea: { flexDirection: 'row', padding: 20, gap: 10 },
  input: { flex: 1, backgroundColor: '#F2F2F7', borderRadius: 12, paddingHorizontal: 15, height: 50 },
  btnAgregar: { backgroundColor: '#000', width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  listaUsuarios: { flex: 1, padding: 20 },
  cameraContainer: { flex: 1, backgroundColor: 'black' },
  btnCerrarCam: { position: 'absolute', top: 50, left: 20, backgroundColor: 'rgba(0,0,0,0.5)', padding: 10, borderRadius: 25 }
});