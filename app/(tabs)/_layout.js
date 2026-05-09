import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

export default function LayoutTabs() {
  return (
    <Tabs screenOptions={{ 
      tabBarActiveTintColor: '#34C759', 
      tabBarInactiveTintColor: '#8E8E93', 
      headerShown: false, 

      // --- SOLUCIÓN RADICAL: Ocultar la barra en TODA la app ---
      tabBarStyle: { 
        display: 'none' // Esto mata la barra blanca en todas las pestañas
      },
      
      tabBarHideOnKeyboard: true, 
    }}>
      <Tabs.Screen 
        name="home1/index" 
        options={{ 
          title: 'Lab',
          tabBarIcon: ({color}) => <Ionicons name="flask" size={24} color={color} />,
        }} 
      />
      <Tabs.Screen 
        name="home2/index" 
        options={{ 
          title: 'Files',
          tabBarIcon: ({color}) => <Ionicons name="copy" size={24} color={color} />
        }} 
      />
      <Tabs.Screen 
        name="home3/index" 
        options={{ 
          title: 'Extra',
          tabBarIcon: ({color}) => <Ionicons name="infinite" size={24} color={color} />
        }} 
      />
    </Tabs>
  );
}