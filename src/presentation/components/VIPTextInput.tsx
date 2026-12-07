import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/presentation/theme/colors';

import { Typography } from './Typography';
import { MAX_FONT_SCALE } from '@/presentation/theme/font-scale';

interface VIPTextInputProps extends TextInputProps {
  label: string;
  icon: LucideIcon;
  error?: string | undefined;
  /** Texto fijo antes del valor, por ejemplo "+54 9" en un celular: no se escribe ni se borra. */
  prefix?: string;
  /** Contenido propio antes del valor (en lugar de `prefix`), por ejemplo el selector de pais. */
  leading?: ReactNode;
}

/**
 * Campo oscuro con etiqueta e ícono. Si recibe `secureTextEntry` agrega el
 * botón para revelar la contraseña.
 */
export function VIPTextInput({
  label,
  icon: Icon,
  error,
  prefix,
  leading,
  secureTextEntry = false,
  onFocus,
  onBlur,
  ...props
}: VIPTextInputProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderClass = error ? 'border-danger bg-danger/10' : focused ? 'border-gold bg-field' : 'border-charcoal bg-field';
  const iconColor = error ? colors.danger : focused ? colors.gold : colors.ash;

  return (
    <View className="gap-2">
      <Typography variant="caption" weight="medium" tone="secondary" className="uppercase tracking-widest">
        {label}
      </Typography>

      <View className={`min-h-[52px] flex-row items-center gap-3 rounded-2xl border px-4 ${borderClass}`}>
        <Icon size={18} color={iconColor} />
        {leading ?? null}
        {!leading && prefix ? (
          <View className="flex-row items-center border-r border-charcoal pr-3">
            <Typography variant="bodyLarge" weight="semibold" tone="secondary">
              {prefix}
            </Typography>
          </View>
        ) : null}
        <TextInput
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          className="flex-1 font-regular text-sm text-platinum"
          placeholderTextColor={colors.ash}
          selectionColor={colors.gold}
          cursorColor={colors.gold}
          secureTextEntry={secureTextEntry && !revealed}
          accessibilityLabel={label}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            hitSlop={12}
            onPress={() => setRevealed((value) => !value)}
          >
            {revealed ? <EyeOff size={18} color={colors.ash} /> : <Eye size={18} color={colors.ash} />}
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Typography variant="caption" tone="danger">
          {error}
        </Typography>
      ) : null}
    </View>
  );
}
