import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/presentation/components/FloatingTabBar';
import { colors } from '@/presentation/theme/colors';

/** Pestañas de la zona privada con la barra flotante del diseño. */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.obsidian },
        // Cambio de pestaña con un desplazamiento corto, como las apps nativas.
        animation: 'shift',
        transitionSpec: { animation: 'timing', config: { duration: 220 } },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="services" options={{ title: 'Servicios' }} />
      <Tabs.Screen name="benefits" options={{ title: 'Beneficios' }} />
      <Tabs.Screen name="activity" options={{ title: 'Viajes' }} />
      <Tabs.Screen name="account" options={{ title: 'Cuenta' }} />
    </Tabs>
  );
}
