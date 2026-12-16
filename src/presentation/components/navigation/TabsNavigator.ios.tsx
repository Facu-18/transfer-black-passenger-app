import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { Navigation } from 'lucide-react-native';
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { GlassSurface, useCanUseGlass, useGlassExperience } from '@/presentation/components/glass/GlassExperience';
import { TAB_BAR_HEIGHT, useTabBarSpace } from '@/presentation/hooks/useTabBarSpace';
import { colors } from '@/presentation/theme/colors';

import { createTabLens } from './tabLens';
import { TAB_ROUTES } from './tabRoutes';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const SPRING = { damping: 18, stiffness: 260, mass: 0.8, useNativeDriver: true } as const;
const TRACK_INSET = 4;
const INDICATOR_RADIUS = (TAB_BAR_HEIGHT - TRACK_INSET * 2) / 2;
const ICON_SIZE = 24;

const GLASS_TINT = `${colors.surface}99`;
const RESTING_PILL = `${colors.gold}1F`;

function selectionTick() {
  Haptics.selectionAsync().catch(() => undefined);
}

function animateTo(value: Animated.Value, toValue: number, reduceMotion: boolean) {
  if (reduceMotion) {
    value.setValue(toValue);
    return;
  }
  Animated.spring(value, { toValue, ...SPRING }).start();
}

/**
 * Barra de pestanas de iOS con Liquid Glass: capsula de vidrio flotante, solo
 * iconos, un indicador que se estira al cambiar de pestana y una lupa de vidrio
 * que sigue al dedo al arrastrar. Sin vidrio disponible (iOS anterior a 26 o
 * "Reducir transparencia") se dibuja opaca con la misma forma.
 */
function GlassTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const { barBottom } = useTabBarSpace();
  const { reduceMotion, reduceTransparency } = useGlassExperience();
  const glass = useCanUseGlass();
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [lifted, setLifted] = useState(false);
  const cellWidth = state.routes.length > 0 ? width / state.routes.length : 0;

  const offset = useRef(new Animated.Value(0)).current;
  const stretch = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const pressScales = useRef<Animated.Value[]>([]).current;
  const magnifyScales = useRef<Animated.Value[]>([]).current;
  state.routes.forEach((_, index) => {
    pressScales[index] ??= new Animated.Value(1);
    magnifyScales[index] ??= new Animated.Value(1);
  });

  // La lupa y el PanResponder se crean una sola vez: leen lo ultimo desde aca.
  const latest = useRef({ state, emitter, navigateToTab, width, reduceMotion });

  const navigateTo = (index: number): boolean => {
    const { state: current, emitter: events, navigateToTab: goToTab } = latest.current;
    const route = current.routes[index];
    if (!route) return false;
    const event = events.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (event.defaultPrevented) return false;
    if (index !== current.index) {
      goToTab(route.key);
      selectionTick();
    }
    return true;
  };

  const lens = useRef(
    createTabLens({
      onOffset: (x) => offset.setValue(x),
      onHover: (index) => {
        setHover(index);
        if (index !== null) selectionTick();
      },
      onLift: (active) => {
        setLifted(active);
        animateTo(lift, active ? 1 : 0, latest.current.reduceMotion);
      },
      onSettle: (index) => {
        const { width: w, state: current, reduceMotion: noMotion } = latest.current;
        const cell = current.routes.length > 0 ? w / current.routes.length : 0;
        animateTo(offset, index * cell, noMotion);
      },
      onSelect: (index) => navigateTo(index),
    }),
  ).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gesture) => lens.shouldCapture(gesture.dx, gesture.dy),
      onPanResponderGrant: (_, gesture) => lens.begin(gesture.x0),
      onPanResponderMove: (_, gesture) => lens.move(gesture.moveX),
      onPanResponderRelease: () => lens.release(),
      onPanResponderTerminate: () => lens.cancel(),
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;

  const previousWidth = useRef(0);
  useLayoutEffect(() => {
    latest.current = { state, emitter, navigateToTab, width, reduceMotion };
    lens.sync({ index: state.index, count: state.routes.length, width });
    // Primera medida o cambio de tamano: el indicador se ubica sin animar.
    if (width !== previousWidth.current) {
      previousWidth.current = width;
      offset.setValue(state.index * cellWidth);
    }
  });

  // Cambio de pestana: el indicador viaja y se estira como gelatina.
  useEffect(() => {
    if (cellWidth <= 0) return;
    const target = state.index * cellWidth;
    if (reduceMotion) {
      offset.setValue(target);
      stretch.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.spring(offset, { toValue: target, ...SPRING }),
      Animated.sequence([
        Animated.timing(stretch, { toValue: 1.18, duration: 110, useNativeDriver: true }),
        Animated.spring(stretch, { toValue: 1, ...SPRING }),
      ]),
    ]).start();
    // Solo el indice: el ancho lo resuelve el efecto de layout.
  }, [state.index]);

  // El icono bajo el dedo se agranda.
  useEffect(() => {
    magnifyScales.forEach((scale, index) => {
      animateTo(scale, !reduceMotion && hover === index ? 1.15 : 1, reduceMotion);
    });
  }, [hover, reduceMotion, magnifyScales]);

  useEffect(
    () => () => {
      [offset, stretch, lift, ...pressScales, ...magnifyScales].forEach((value) => value.stopAnimation());
    },
    [offset, stretch, lift, pressScales, magnifyScales],
  );

  const activeIndex = hover ?? state.index;
  const showLens = lifted && !reduceMotion;
  const lensScale = lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] });

  return (
    <View pointerEvents="box-none" style={[styles.container, { bottom: barBottom }]}>
      <GlassSurface tint={GLASS_TINT} fallbackColor={colors.surface} style={styles.capsule}>
        <View
          accessibilityRole="tablist"
          style={styles.track}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          {...panResponder.panHandlers}
        >
          {cellWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.indicator,
                {
                  width: cellWidth,
                  transform: [
                    { translateX: offset },
                    { scaleX: stretch },
                    { scale: showLens ? lensScale : 1 },
                  ],
                },
              ]}
            >
              {showLens && glass ? (
                <GlassSurface flat tint={GLASS_TINT} style={styles.indicatorFill} />
              ) : (
                <View
                  style={[
                    styles.indicatorFill,
                    { backgroundColor: reduceTransparency ? colors.field : RESTING_PILL },
                  ]}
                />
              )}
            </Animated.View>
          ) : null}

          {state.routes.map((route, index) => {
            const descriptor = descriptors[route.key];
            const config = TAB_ROUTES.find((tab) => tab.name === route.name);
            const title = descriptor?.options.title ?? config?.title ?? route.name;
            const Icon = config?.icon ?? Navigation;
            const selected = state.index === index;
            const pressScale = pressScales[index] ?? new Animated.Value(1);
            const magnifyScale = magnifyScales[index] ?? new Animated.Value(1);

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={title}
                accessibilityState={{ selected }}
                style={styles.tab}
                onTouchStart={(event: GestureResponderEvent) =>
                  lens.anchor(index, event.nativeEvent.locationX, event.nativeEvent.pageX)
                }
                onPressIn={() => animateTo(pressScale, 0.9, reduceMotion)}
                onPressOut={() => animateTo(pressScale, 1, reduceMotion)}
                onPress={() => navigateTo(index)}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              >
                <Animated.View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{ transform: [{ scale: Animated.multiply(pressScale, magnifyScale) }] }}
                >
                  <Icon size={ICON_SIZE} color={index === activeIndex ? colors.gold : colors.ash} />
                </Animated.View>
              </Pressable>
            );
          })}
        </View>
      </GlassSurface>
    </View>
  );
}

/** iOS: las mismas pestanas con la barra de Liquid Glass. */
export default function TabsNavigator() {
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.obsidian },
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

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: TAB_BAR_HEIGHT,
  },
  capsule: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: TAB_BAR_HEIGHT / 2,
  },
  track: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    margin: TRACK_INSET,
    flexDirection: 'row',
  },
  indicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  indicatorFill: {
    flex: 1,
    borderRadius: INDICATOR_RADIUS,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
