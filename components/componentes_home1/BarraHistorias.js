import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function BarraHistorias({ usuarios, alPresionarUsuario }) {
  return (
    <View style={styles.barraSuperior}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
        {usuarios.map(u => (
          <TouchableOpacity 
            key={u.id} 
            style={styles.contenedorCirculo} 
            onPress={() => alPresionarUsuario(u)}
          >
            <View style={[styles.circuloExterno, { borderColor: u.publicado ? u.color : '#E5E5EA' }]}>
              <View style={styles.circuloInterno}>
                <Text style={[styles.letraAvatar, { color: u.publicado ? '#000' : '#8E8E93' }]}>
                  {u.nombre[0]}
                </Text>
              </View>
            </View>
            <Text style={styles.nombreCirculo}>{u.nombre}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  barraSuperior: { height: 130, borderBottomWidth: 1, borderBottomColor: '#F2F2F7', paddingVertical: 15 },
  contenedorCirculo: { alignItems: 'center', marginRight: 15 },
  circuloExterno: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, justifyContent: 'center', alignItems: 'center' },
  circuloInterno: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center' },
  letraAvatar: { fontSize: 18, fontWeight: 'bold' },
  nombreCirculo: { fontSize: 11, marginTop: 6, color: '#3A3A3C' },
});