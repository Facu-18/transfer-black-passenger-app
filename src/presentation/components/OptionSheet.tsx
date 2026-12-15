import { X, type LucideIcon } from 'lucide-react-native';
import { Fragment, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { colors } from '@/presentation/theme/colors';

import { Typography } from './Typography';
import { VisualGradient } from './VisualGradient';

export interface SheetOption<T extends string> {
  value: T;
  label: string;
  caption: string;
  icon: LucideIcon;
  /** Se ve apagada; al tocarla se llama `onDisabledPress` en vez de elegirla. */
  disabled?: boolean;
}

interface OptionSheetProps<T extends string> {
  visible: boolean;
  /** Linea chica en mayusculas sobre el titulo ("Método de pago"). */
  overline: string;
  title: string;
  subtitle: string;
  options: SheetOption<T>[];
  value: T;
  onSelect: (value: T) => void;
  onDisabledPress?: (value: T) => void;
  onClose: () => void;
  /** Botones y aclaraciones debajo de las opciones. */
  footer: ReactNode;
}

/**
 * Hoja de seleccion de la cotizacion (Figma, 09.1 y 09.2): titulo con boton de
 * cerrar, una tarjeta con opciones de radio y el pie con la accion. La
 * cotizacion queda atenuada detras; tocar afuera cierra sin elegir.
 */
export function OptionSheet<T extends string>({
  visible,
  overline,
  title,
  subtitle,
  options,
  value,
  onSelect,
  onDisabledPress,
  onClose,
  footer,
}: OptionSheetProps<T>) {
  const insets = useSafeInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} className="absolute inset-0 bg-obsidian/70" />

        <View
          className="max-h-[90%] overflow-hidden rounded-t-3xl border border-b-0 border-charcoal bg-surface"
          style={{ paddingBottom: insets.bottom + 16, boxShadow: `0px -10px 28px ${colors.obsidian}` }}
        >
          <VisualGradient tone="sheet" />
          <View className="mt-3 h-1 w-11 self-center rounded-full bg-charcoal" />

          <ScrollView contentContainerClassName="gap-4 px-5 pt-5" showsVerticalScrollIndicator={false} bounces={false}>
            <View className="flex-row items-start gap-3">
              <View className="flex-1 gap-1">
                <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
                  {overline}
                </Typography>
                <Typography variant="h2" accessibilityRole="header">
                  {title}
                </Typography>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                hitSlop={4}
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-field active:opacity-80"
              >
                <X size={20} color={colors.platinum} />
              </Pressable>
            </View>

            <Typography variant="caption" tone="secondary" className="-mt-1">
              {subtitle}
            </Typography>

            <View accessibilityRole="radiogroup" className="overflow-hidden rounded-[18px] border border-charcoal">
              <VisualGradient />
              {options.map((option, index) => {
                const selected = option.value === value;
                const Icon = option.icon;
                return (
                  <Fragment key={option.value}>
                    {index > 0 ? <View className="mx-5 h-px bg-charcoal" /> : null}
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityLabel={`${option.label}. ${option.caption}`}
                      accessibilityState={{ checked: selected, disabled: option.disabled }}
                      onPress={() => (option.disabled ? onDisabledPress?.(option.value) : onSelect(option.value))}
                      className={`min-h-[71px] flex-row items-center gap-3.5 px-4 active:opacity-70 ${option.disabled ? 'opacity-50' : ''}`}
                    >
                      <Icon size={22} color={selected ? colors.gold : colors.ash} />
                      <View className="flex-1 gap-0.5">
                        <Typography variant="bodyLarge" weight="semibold" tone={selected ? 'accent' : 'primary'}>
                          {option.label}
                        </Typography>
                        <Typography variant="caption" tone="secondary">
                          {option.caption}
                        </Typography>
                      </View>
                      <View
                        className={`h-5 w-5 items-center justify-center rounded-full border-[1.5px] bg-surface ${
                          selected ? 'border-gold' : 'border-ash'
                        }`}
                      >
                        {selected ? <View className="h-2.5 w-2.5 rounded-full bg-gold" /> : null}
                      </View>
                    </Pressable>
                  </Fragment>
                );
              })}
            </View>

            <View className="gap-1 pt-2">{footer}</View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
