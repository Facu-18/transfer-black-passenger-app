import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/presentation/components/FloatingTabBar';
import { colors } from '@/presentation/theme/colors';

import { TAB_ROUTES } from './tabRoutes';

/**
 * Android y web: la barra flotante de siempre. iOS usa `TabsNavigator.ios.tsx`,
 * con Liquid Glass.
 */
export default function TabsNavigator() {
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
      {TAB_ROUTES.map((route) => (
        <Tabs.Screen key={route.name} name={route.name} options={{ title: route.title }} />
      ))}
    </Tabs>
  );
}
