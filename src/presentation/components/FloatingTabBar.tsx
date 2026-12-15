import type { Tabs } from 'expo-router';
import { Gift, History, LayoutGrid, Navigation, User, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '@/presentation/theme/colors';
import { useMotionEnabled } from '@/presentation/hooks/useMotionEnabled';

import { Typography } from './Typography';
import { VisualGradient } from './VisualGradient';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ICONS: Record<string, LucideIcon> = {
  home: Navigation,
  services: LayoutGrid,
  benefits: Gift,
  activity: History,
  account: User,
};

/** Barra inferior flotante (píldora) del diseño, en lugar de la barra estándar de React Navigation. */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeInsets();
  const motionEnabled = useMotionEnabled();
  const [barWidth, setBarWidth] = useState(0);
  const selectedIndex = useSharedValue(state.index);
  const tabWidth = Math.max(0, barWidth - 18) / state.routes.length;
  const capsuleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: selectedIndex.value * tabWidth }],
  }));

  useEffect(() => {
    selectedIndex.value = motionEnabled
      ? withTiming(state.index, { duration: 200, reduceMotion: ReduceMotion.Never })
      : state.index;
    return () => cancelAnimation(selectedIndex);
  }, [state.index, selectedIndex, motionEnabled]);

  return (
    <View
      className="absolute left-0 right-0 px-5"
      style={{ bottom: Math.max(insets.bottom, 12) }}
      pointerEvents="box-none"
    >
      <View
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
        className="flex-row items-center justify-around overflow-hidden rounded-3xl border border-charcoal bg-surface p-2"
        style={{ elevation: 5, shadowColor: colors.charcoal, shadowOpacity: 0.26, shadowRadius: 14, shadowOffset: { width: 0, height: 5 } }}
      >
        <VisualGradient />
        {barWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              {
                position: 'absolute',
                left: 8,
                top: 8,
                bottom: 8,
                width: tabWidth,
                 borderRadius: 18,
                borderWidth: 1,
                borderColor: `${colors.gold}40`,
                 backgroundColor: colors.field,
              },
              capsuleStyle,
            ]}
          />
        ) : null}
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const descriptor = descriptors[route.key];
          const label = descriptor?.options.title ?? route.name;
          const Icon = TAB_ICONS[route.name] ?? Navigation;

          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={onPress}
              className="flex-1 items-center gap-1.5 rounded-2xl py-2.5 active:opacity-70"
            >
              <Icon size={20} color={focused ? colors.gold : colors.ash} />
              {/* Con cinco pestañas el texto va justo en un teléfono chico: una línea, achicándose si hace falta. */}
              <Typography
                variant="caption"
                weight={focused ? 'semibold' : 'medium'}
                tone={focused ? 'accent' : 'secondary'}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {label}
              </Typography>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
