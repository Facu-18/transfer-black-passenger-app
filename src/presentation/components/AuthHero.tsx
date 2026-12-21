import { ChevronLeft, ShieldCheck } from 'lucide-react-native';
import { useId } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AUTH_ISOTYPE } from '@/presentation/components/AuthMark';
import { Typography } from '@/presentation/components/Typography';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { colors } from '@/presentation/theme/colors';

const HERO_PHOTO = require('../../../assets/images/headers/acceso.jpg');

/** Alto de la cabecera debajo de la barra de estado (Figma: 175 - 44). */
const HERO_BODY_HEIGHT = 131;
/** Margen superior de `Screen` que la foto tiene que cubrir. */
const SCREEN_TOP_GAP = 16;
/** Margen lateral de `Screen` (`px-6`): la foto va de borde a borde. */
const SCREEN_SIDE_GAP = 24;

interface AuthHeroProps {
  /** Texto dorado en mayusculas al pie de la cabecera ("TRANSFER BLACK", "REGISTRO / PASO 3 DE 3"). */
  overline: string;
  /** Con `onBack`, boton para volver en vez del icono de la app. */
  onBack?: () => void;
  backLabel?: string;
  backDisabled?: boolean;
  /** Pasos del alta: barritas doradas encima del texto. */
  steps?: { current: number; total: number };
}

/**
 * Cabecera de las pantallas de acceso (rediseno 02 y 03): foto del traslado
 * privado de borde a borde, oscurecida arriba, a la izquierda y abajo para que
 * se lean el icono, el texto y el titulo que sigue. Va primera dentro de
 * `Screen scrollable` y se come sus margenes.
 */
export function AuthHero({ overline, onBack, backLabel = 'Volver', backDisabled = false, steps }: AuthHeroProps) {
  const insets = useSafeInsets();
  const { width } = useWindowDimensions();
  const id = useId().replace(/:/g, '');
  const height = insets.top + HERO_BODY_HEIGHT;

  return (
    <View
      style={{ width, height, marginTop: -(insets.top + SCREEN_TOP_GAP), marginLeft: -SCREEN_SIDE_GAP }}
      className="overflow-hidden bg-obsidian"
    >
      {/* Medidas explicitas, como en `PhotoBanner`: la foto no depende del layout del contenedor. */}
      <Image
        source={HERO_PHOTO}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        style={{ position: 'absolute', top: 0, left: 0, width, height }}
      />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={`${id}-v`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset={0} stopColor={colors.obsidian} stopOpacity={0.94} />
              <Stop offset={0.22} stopColor={colors.obsidian} stopOpacity={0.56} />
              <Stop offset={0.42} stopColor={colors.obsidian} stopOpacity={0} />
              <Stop offset={0.67} stopColor={colors.obsidian} stopOpacity={0.02} />
              <Stop offset={1} stopColor={colors.obsidian} stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id={`${id}-h`} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset={0} stopColor={colors.obsidian} stopOpacity={0.97} />
              <Stop offset={0.27} stopColor={colors.obsidian} stopOpacity={0.88} />
              <Stop offset={0.53} stopColor={colors.obsidian} stopOpacity={0.06} />
              <Stop offset={1} stopColor={colors.obsidian} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id}-h)`} />
          <Rect width="100%" height="100%" fill={`url(#${id}-v)`} />
        </Svg>
      </View>

      <View className="flex-1 justify-between px-6 pb-4" style={{ paddingTop: insets.top + 20 }}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            hitSlop={8}
            disabled={backDisabled}
            onPress={onBack}
            className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
          >
            <ChevronLeft size={22} color={colors.platinum} />
          </Pressable>
        ) : (
          <View
            className="mt-1.5 h-14 w-14 items-center justify-center rounded-2xl border border-gold/45 bg-obsidian"
            style={{ shadowColor: colors.gold, shadowOpacity: 0.18, shadowRadius: 5, shadowOffset: { width: 0, height: 5 }, elevation: 3 }}
          >
            <Image
              source={AUTH_ISOTYPE}
              accessibilityRole="image"
              accessibilityLabel="Transfer Black"
              resizeMode="contain"
              style={{ width: 46, height: 46 }}
            />
          </View>
        )}

        <View className="gap-3">
          {steps ? (
            <View
              className="flex-row gap-1.5"
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={`Paso ${steps.current} de ${steps.total}`}
              accessibilityValue={{ min: 1, max: steps.total, now: steps.current }}
            >
              {Array.from({ length: steps.total }, (_, index) => (
                <View
                  key={index}
                  className={`h-[3px] w-8 rounded-full ${index < steps.current ? 'bg-gold' : 'bg-charcoal'}`}
                />
              ))}
            </View>
          ) : null}
          <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
            {overline}
          </Typography>
        </View>
      </View>
    </View>
  );
}

/** Pie de las pantallas de acceso: escudo dorado y una linea de confianza. */
export function AuthTrustNote({ text }: { text: string }) {
  return (
    <View className="flex-row items-center justify-center gap-2 pt-4">
      <ShieldCheck size={16} color={colors.gold} />
      <Typography variant="caption" tone="secondary">
        {text}
      </Typography>
    </View>
  );
}

