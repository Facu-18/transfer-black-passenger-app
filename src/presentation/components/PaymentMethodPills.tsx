import { Banknote, Building2, CircleCheckBig, CreditCard, Wallet, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useMotionEnabled } from '@/presentation/hooks/useMotionEnabled';
import { colors } from '@/presentation/theme/colors';
import type { PaymentOption } from '@/presentation/utils/payment-options';

import { Typography } from './Typography';
import { VisualGradient } from './VisualGradient';
import { appAlert } from '@/presentation/utils/app-alert';

/** Opcion "Corporativo": solo se ofrece si el pasajero puede viajar a cuenta de su empresa. */
export interface CorporatePaymentOption {
  /** Nombre de la empresa, debajo de las opciones cuando esta elegida. */
  companyName: string;
  enabled: boolean;
  /** Por que no se puede pagar asi ahora mismo; se muestra al tocar la opcion deshabilitada. */
  disabledReason?: string;
  /** "Saldo de tu empresa: $X"; se muestra debajo cuando esta elegida y habilitada. */
  remainingMessage?: string | null;
}

interface PaymentMethodPillsProps {
  value: PaymentOption;
  disabled?: boolean;
  /** `null` si no puede viajar a cuenta de una empresa: la opcion ni se muestra. */
  corporateOption?: CorporatePaymentOption | null;
  onChange: (option: PaymentOption) => void;
}

interface Option {
  value: PaymentOption;
  label: string;
  icon: LucideIcon;
  /** Que pasa con el pago si se elige: se lee debajo del selector. */
  hint: string;
}

const BASE_OPTIONS: Option[] = [
  { value: 'cash', label: 'Efectivo', icon: Banknote, hint: 'Le pagás al chofer al terminar el viaje.' },
  // "Tarjeta" y "Mercado Pago" abren el mismo checkout de Mercado Pago, que
  // admite tarjetas de credito o debito y dinero en cuenta.
  { value: 'card', label: 'Tarjeta', icon: CreditCard, hint: 'Pagás con crédito o débito en Mercado Pago.' },
  { value: 'mercado_pago', label: 'Mercado Pago', icon: Wallet, hint: 'Pagás con el dinero de tu cuenta de Mercado Pago.' },
];

const CORPORATE_OPTION: Option = {
  value: 'corporate',
  label: 'Corporativo',
  icon: Building2,
  hint: 'Se descuenta del saldo de tu empresa.',
};

/** Relleno del contenedor y separacion entre segmentos (Figma `Segmented · Pago`: 4 y 4). */
const INSET = 4;
const GAP = 4;

/**
 * Metodo de pago como control segmentado (Figma `Segmented · Pago`): la
 * capsula dorada se desliza hasta la opcion elegida y debajo se explica que
 * implica, para que nunca quede en duda cual esta seleccionada.
 */
export function PaymentMethodPills({ value, disabled = false, corporateOption = null, onChange }: PaymentMethodPillsProps) {
  const options = corporateOption ? [...BASE_OPTIONS, CORPORATE_OPTION] : BASE_OPTIONS;
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selected = options[selectedIndex];

  const motionEnabled = useMotionEnabled();
  const [trackWidth, setTrackWidth] = useState(0);
  const segmentWidth = trackWidth > 0 ? (trackWidth - INSET * 2 - GAP * (options.length - 1)) / options.length : 0;
  const position = useSharedValue(selectedIndex);
  const capsuleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * (segmentWidth + GAP) }],
  }));

  useEffect(() => {
    position.value = motionEnabled
      ? withTiming(selectedIndex, { duration: 220, reduceMotion: ReduceMotion.Never })
      : selectedIndex;
    return () => cancelAnimation(position);
  }, [selectedIndex, motionEnabled, position]);

  const hint =
    selected.value === 'corporate' && corporateOption?.enabled
      ? [corporateOption.companyName, corporateOption.remainingMessage].filter(Boolean).join(' · ')
      : selected.hint;

  return (
    <View className="gap-2">
      <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
        Método de pago
      </Typography>

      <View
        accessibilityRole="radiogroup"
        // Contenedor fijo de la capsula animada: que Fabric no lo "aplane" y
        // mueva la capsula a otro padre (crash "View already has a parent").
        collapsable={false}
        onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        className={`flex-row rounded-[20px] border border-charcoal bg-surface ${disabled ? 'opacity-50' : ''}`}
        style={{ padding: INSET, gap: GAP }}
      >
        {segmentWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              {
                position: 'absolute',
                top: INSET,
                bottom: INSET,
                left: INSET,
                width: segmentWidth,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: `${colors.gold}59`,
                overflow: 'hidden',
                elevation: 3,
                shadowColor: '#000000',
                shadowOpacity: 0.35,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
              },
              capsuleStyle,
            ]}
          >
            <VisualGradient />
          </Animated.View>
        ) : null}

        {options.map((option) => {
          const isSelected = option.value === selected.value;
          const corporateBlocked = option.value === 'corporate' && corporateOption ? !corporateOption.enabled : false;
          const Icon = option.icon;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: isSelected, disabled: disabled || corporateBlocked }}
              disabled={disabled}
              onPress={() => {
                if (corporateBlocked) {
                  appAlert(
                    'Cuenta corporativa no disponible',
                    corporateOption?.disabledReason ?? 'No podés pagar así por ahora.',
                    [{ text: 'Entendido' }],
                  );
                  return;
                }
                onChange(option.value);
              }}
              className={`min-h-14 flex-1 items-center justify-center gap-1 rounded-2xl px-1 py-2 active:opacity-70 ${
                corporateBlocked ? 'opacity-50' : ''
              }`}
            >
              <Icon size={18} color={isSelected ? colors.gold : colors.ash} />
              <Typography
                variant="caption"
                weight="semibold"
                tone={isSelected ? 'accent' : 'secondary'}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {option.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row items-center gap-1.5 px-1">
        <CircleCheckBig size={14} color={colors.gold} />
        <Typography variant="caption" tone="secondary" className="shrink">
          <Typography variant="caption" weight="semibold" tone="accent">
            {selected.label}
          </Typography>
          {` · ${hint}`}
        </Typography>
      </View>
    </View>
  );
}
