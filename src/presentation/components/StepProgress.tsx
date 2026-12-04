import { View } from 'react-native';

import { Typography } from './Typography';

/** Pasos del alta de cuenta: los comparten el registro y la verificacion del correo. */
export const REGISTER_STEPS = ['Tus datos', 'Tu acceso', 'Verificá tu correo'] as const;

interface StepProgressProps {
  /** Paso actual, desde 1. */
  current: number;
  steps: readonly string[];
}

/** Barra de pasos: cuantos hay, en cual esta y como se llama. */
export function StepProgress({ current, steps }: StepProgressProps) {
  const label = steps[current - 1] ?? '';

  return (
    <View
      className="gap-2.5"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Paso ${current} de ${steps.length}: ${label}`}
      accessibilityValue={{ min: 1, max: steps.length, now: current }}
    >
      <View className="flex-row items-baseline justify-between">
        <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
          Paso {current} de {steps.length}
        </Typography>
        <Typography variant="caption" tone="secondary">
          {label}
        </Typography>
      </View>
      <View className="flex-row gap-1.5">
        {steps.map((step, index) => (
          <View key={step} className={`h-1.5 flex-1 rounded-full ${index < current ? 'bg-gold' : 'bg-charcoal'}`} />
        ))}
      </View>
    </View>
  );
}
