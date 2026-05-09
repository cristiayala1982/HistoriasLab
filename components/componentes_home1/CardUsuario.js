import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function CardUsuario({ usuario, publicandoId, progreso, alDarleAlMas }) {
  const esEste = publicandoId === usuario.id;

  return (
    <View style={styles.userCard}>
      <View style={styles.userInfo}>
        <View style={[styles.miniAvatar, { backgroundColor: usuario.color }]} />
        <View>
          <Text style={styles.userName}>{usuario.nombre}</Text>
          <Text style={{ color: usuario.publicado ? '#34C759' : '#8E8E93', fontSize: 11 }}>
            {usuario.publicado ? `● ${usuario.historias?.length || 1} historias` : '○ Sin historias'}
          </Text>
        </View>
      </View>

      <TouchableOpacity 
        onPress={() => !publicandoId && alDarleAlMas(usuario.id)} 
        disabled={publicandoId !== null}
      >
        {esEste ? (
          <View style={{ alignItems: 'center' }}>
            <ActivityIndicator color={usuario.color} size="small" />
            <Text style={{ fontSize: 8 }}>{Math.round(progreso)}%</Text>
          </View>
        ) : (
          <Ionicons 
            name={usuario.publicado ? "add-circle" : "add-circle-outline"} 
            size={42} 
            color={usuario.publicado ? usuario.color : "#34C759"} 
          />
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  userCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: 20, marginBottom: 12, elevation: 2, borderWidth: 1, borderColor: '#F2F2F7' },
  userInfo: { flexDirection: 'row', alignItems: 'center' },
  miniAvatar: { width: 40, height: 40, borderRadius: 12, marginRight: 12 },
  userName: { fontWeight: 'bold', fontSize: 16 },
});