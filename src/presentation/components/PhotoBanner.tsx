import { ArrowRight } from 'lucide-react-native';
import { useId, useState } from 'react';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/presentation/theme/colors';

import { MotionPressable } from './MotionPressable';
import { Typography } from './Typography';

/** Alto de los banners con foto (Figma: 390 x 192). */
const BANNER_HEIGHT = 192;

interface PhotoBannerProps {
  /** Foto ya recortada a la proporcion del banner, con el motivo a la derecha. */
  image: ImageSourcePropType;
  overline: string;
  title: string;
  description: string;
  /** Accion principal; sin ella el banner es solo encabezado. */
  actionLabel?: string;
  onAction?: () => void;
  /**
   * Tarjeta redondeada con borde, tocable entera (por ejemplo, Empresas en
   * Cuenta). Sin `card`, franja de borde a borde con el boton como unico toque.
   */
  card?: boolean;
}

/**
 * Encabezado con foto de las pestañas (Figma 05.2, 17 y 19): la foto ocupa
 * todo el fondo, se oscurece a la izquierda para que se lea el texto y abajo
 * va la accion principal en una pastilla dorada.
 */
export function PhotoBanner({ image, overline, title, description, actionLabel, onAction, card = false }: PhotoBannerProps) {
  const [width, setWidth] = useState(0);
  const gradientId = `photo-banner-${useId().replace(/:/g, '')}`;

  const body = (
    <>
      {/* Medidas explicitas: el recorte de la foto no depende del padding del contenedor. */}
      {width > 0 ? (
        <Image
          source={image}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          style={{ position: 'absolute', top: 0, left: 0, width, height: BANNER_HEIGHT }}
        />
      ) : null}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset={0} stopColor={colors.obsidian} stopOpacity={0.94} />
              <Stop offset={0.6} stopColor={colors.obsidian} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
        </Svg>
      </View>

      <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
        {overline}
      </Typography>
      <Typography variant="h2" className="mt-1">
        {title}
      </Typography>
      <Typography variant="caption" className="mt-1.5 max-w-[55%]">
        {description}
      </Typography>
      {!actionLabel ? null : card ? (
        <ActionPill label={actionLabel} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          className="self-start active:opacity-80"
        >
          <ActionPill label={actionLabel} />
        </Pressable>
      )}
    </>
  );

  const frame = { height: BANNER_HEIGHT };

  if (card) {
    return (
      <MotionPressable
        accessibilityRole="button"
        accessibilityLabel={actionLabel ? `${title}. ${actionLabel}` : title}
        onPress={onAction}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        className="justify-center overflow-hidden rounded-3xl border border-gold/40 px-5"
        style={frame}
      >
        {body}
      </MotionPressable>
    );
  }

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      className="justify-center overflow-hidden px-5"
      style={frame}
    >
      {body}
    </View>
  );
}

function ActionPill({ label }: { label: string }) {
  return (
    <View className="mt-4 h-11 flex-row items-center gap-2.5 self-start rounded-full bg-gold px-4">
      <Typography weight="semibold" tone="inverse">
        {label}
      </Typography>
      <ArrowRight size={18} color={colors.obsidian} />
    </View>
  );
}
