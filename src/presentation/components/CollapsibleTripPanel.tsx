import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useMotionEnabled } from '@/presentation/hooks/useMotionEnabled';
import { colors } from '@/presentation/theme/colors';

import { Typography } from './Typography';

/** Alto de la linea de resumen que queda a la vista con el panel minimizado. */
const SUMMARY_HEIGHT = 44;
/** Velocidad (px/s) a partir de la cual un swipe corto alcanza para abrir o cerrar. */
const FLING_VELOCITY = 600;
/** Cuanto cede el panel al tirar mas alla de abierto o cerrado (resistencia elastica). */
const RUBBER_BAND = 0.18;
/** Resorte sin rebote: el panel se acomoda suave y nunca se despega del borde inferior. */
const SPRING = { damping: 26, stiffness: 240, mass: 0.9, overshootClamping: true } as const;

interface CollapsibleTripPanelProps {
  /** Texto de una linea para el estado minimizado, por ejemplo "Buscando chofer…". */
  summary: string;
  /** Cambia con cada estado del viaje: al cambiar, el panel se expande solo para mostrar el estado nuevo. */
  stateKey: string;
  /** Alto visible actual, para que el mapa y el radar se acomoden detras. */
  onHeightChange: (height: number) => void;
  /** Alto de la zona segura inferior del dispositivo. */
  bottomInset: number;
  /**
   * El arrastre se toma solo desde la manija, no desde todo el panel: para
   * contenido que se scrollea (si no, el gesto del panel le gana al scroll).
   */
  dragFromHandleOnly?: boolean;
  /** Cada vez que sube el contador, el panel se minimiza (por ejemplo al tocar el mapa). 0 = ninguno. */
  collapseRequest?: number;
  children: ReactNode;
}

/**
 * Panel inferior del viaje activo, minimizable como una hoja ("bottom sheet"):
 * el panel entero sigue al dedo y al soltar se acomoda con un resorte, abierto
 * o minimizado segun la posicion y la velocidad del gesto. Minimizado queda la
 * manija y una linea de resumen, que aparece con un fundido mientras el
 * detalle se desvanece. Tocar la manija tambien abre y cierra.
 */
export function CollapsibleTripPanel({
  summary,
  stateKey,
  onHeightChange,
  bottomInset,
  dragFromHandleOnly = false,
  collapseRequest = 0,
  children,
}: CollapsibleTripPanelProps) {
  const motionEnabled = useMotionEnabled();
  const [expanded, setExpanded] = useState(true);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [bodyHeight, setBodyHeight] = useState(0);
  const lastStateKey = useRef(stateKey);

  /** Cuanto baja el panel al minimizarse: todo el detalle menos la linea de resumen (y la zona segura). */
  const collapsedOffset = Math.max(0, bodyHeight - (SUMMARY_HEIGHT + bottomInset));

  // Desplazamiento hacia abajo del panel: 0 abierto, `range` minimizado.
  const offset = useSharedValue(0);
  const range = useSharedValue(collapsedOffset);
  const dragStart = useSharedValue(0);

  const snapTo = (toExpanded: boolean) => {
    const target = toExpanded ? 0 : range.value;
    offset.value = motionEnabled ? withSpring(target, SPRING) : target;
    setExpanded(toExpanded);
  };

  // El detalle cambia de alto con cada estado: minimizado, se acompaña sin animar.
  useEffect(() => {
    range.value = collapsedOffset;
    if (!expanded) offset.value = collapsedOffset;
  }, [collapsedOffset, expanded, offset, range]);

  // Un cambio de estado del viaje siempre se tiene que ver: si estaba minimizado, se abre solo.
  // Solo depende de `stateKey`: `snapTo` se recrea en cada render y no es un cambio de estado.
  useEffect(() => {
    if (lastStateKey.current !== stateKey) {
      lastStateKey.current = stateKey;
      snapTo(true);
    }
  }, [stateKey]);

  // Pedido de afuera para minimizar: solo reacciona al contador (mismo motivo que arriba con `snapTo`).
  const handledCollapseRequest = useRef(collapseRequest);
  useEffect(() => {
    if (collapseRequest === handledCollapseRequest.current) return;
    handledCollapseRequest.current = collapseRequest;
    if (expanded) snapTo(false);
  }, [collapseRequest]);

  // El mapa se acomoda al alto visible final (no en cada cuadro del gesto).
  useEffect(() => {
    if (headerHeight > 0 && bodyHeight > 0) {
      onHeightChange(headerHeight + bodyHeight - (expanded ? 0 : collapsedOffset));
    }
  }, [headerHeight, bodyHeight, collapsedOffset, expanded, onHeightChange]);

  // `activeOffsetY` deja pasar los toques (botones del panel, la manija): el
  // arrastre recien se activa con unos pixels de movimiento vertical.
  // Una instancia por detector: un gesto no se puede compartir entre dos `GestureDetector`.
  const makePan = () =>
    Gesture.Pan()
    .activeOffsetY([-10, 10])
    .onStart(() => {
      dragStart.value = offset.value;
    })
    .onUpdate((event) => {
      const next = dragStart.value + event.translationY;
      // Dentro del recorrido sigue al dedo 1 a 1; afuera cede con resistencia.
      offset.value =
        next < 0 ? next * RUBBER_BAND : next > range.value ? range.value + (next - range.value) * RUBBER_BAND : next;
    })
    .onEnd((event) => {
      const toExpanded =
        event.velocityY < -FLING_VELOCITY
          ? true
          : event.velocityY > FLING_VELOCITY
            ? false
            : offset.value < range.value / 2;
      const target = toExpanded ? 0 : range.value;
      offset.value = motionEnabled ? withSpring(target, { ...SPRING, velocity: event.velocityY }) : target;
      runOnJS(setExpanded)(toExpanded);
    });

  // Con `dragFromHandleOnly`, abierto se arrastra solo desde la manija (el contenido
  // se scrollea); minimizado no hay scroll, y toda la hoja tiene que responder: la
  // manija sola es una franja muy fina y subirlo "a veces no respondia".
  const panelPan = makePan().enabled(!dragFromHandleOnly || !expanded);
  const handlePan = makePan().enabled(dragFromHandleOnly && expanded);

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(offset.value, 0) }] }));

  // Avance de 0 (abierto) a 1 (minimizado), para los fundidos.
  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, range.value * 0.7 || 1], [1, 0], Extrapolation.CLAMP),
  }));
  const summaryStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [range.value * 0.55, range.value || 1], [0, 1], Extrapolation.CLAMP),
  }));

  const handle = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={expanded ? 'Ocultar detalles del viaje' : 'Mostrar detalles del viaje'}
      accessibilityHint={expanded ? undefined : summary}
      onPress={() => snapTo(!expanded)}
      hitSlop={{ top: 12, bottom: 4 }}
      onLayout={(event: LayoutChangeEvent) => setHeaderHeight(event.nativeEvent.layout.height)}
      className="items-center pb-3 pt-3"
    >
      <View className="h-1.5 w-12 rounded-full bg-platinum/20" />
    </Pressable>
  );

  const panel = (
    <Animated.View
      // Mismo fondo y borde que el panel del home (Figma). La sombra hacia
      // arriba lo despega del mapa: se entiende que es una hoja que se baja.
      className="absolute bottom-0 left-0 right-0 rounded-t-3xl border-t border-charcoal bg-surface px-5"
      style={[{ boxShadow: `0px -10px 28px ${colors.obsidian}` }, panelStyle]}
    >
      {dragFromHandleOnly ? <GestureDetector gesture={handlePan}>{handle}</GestureDetector> : handle}

      <View onLayout={(event: LayoutChangeEvent) => setBodyHeight(event.nativeEvent.layout.height)}>
        {/* El detalle sigue montado al minimizar (conserva su estado y no repite su animacion de entrada). */}
        <Animated.View
          style={[{ paddingBottom: bottomInset + 16 }, contentStyle]}
          pointerEvents={expanded ? 'auto' : 'none'}
          importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
          accessibilityElementsHidden={!expanded}
        >
          {children}
        </Animated.View>

        {/* Linea de resumen: tapa el comienzo del detalle cuando el panel baja. */}
        <Animated.View
          pointerEvents={expanded ? 'none' : 'auto'}
          className="absolute left-0 right-0 top-0 justify-center bg-surface"
          style={[{ height: SUMMARY_HEIGHT }, summaryStyle]}
        >
          <Pressable accessibilityRole="button" accessibilityLabel={summary} onPress={() => snapTo(true)}>
            <Typography weight="semibold" numberOfLines={1} className="text-center">
              {summary}
            </Typography>
          </Pressable>
        </Animated.View>
      </View>

      {/* Minimizado, tocar en cualquier parte de la hoja la abre (no solo el texto del resumen). */}
      {!expanded ? (
        <Pressable
          className="absolute bottom-0 left-0 right-0 top-0"
          onPress={() => snapTo(true)}
          accessible={false}
          importantForAccessibility="no"
        />
      ) : null}
    </Animated.View>
  );

  return <GestureDetector gesture={panelPan}>{panel}</GestureDetector>;
}
