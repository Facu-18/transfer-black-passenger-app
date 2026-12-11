import { Pressable, View } from 'react-native';

import { Typography } from '@/presentation/components/Typography';
import type { Choice } from '@/presentation/utils/profile-fields';

interface ChoiceFieldProps<T extends string> {
  label: string;
  value: T | undefined;
  choices: Choice<T>[];
  error?: string | undefined;
  disabled: boolean;
  onChange: (value: T) => void;
}

/** Una sola opcion entre pocas (genero, tipo de documento), como pastillas. */
export function ChoiceField<T extends string>({ label, value, choices, error, disabled, onChange }: ChoiceFieldProps<T>) {
  return (
    <View className="gap-2">
      <Typography variant="caption" weight="medium" tone="secondary" className="uppercase tracking-widest">
        {label}
      </Typography>
      <View className="flex-row gap-2">
        {choices.map((choice) => {
          const selected = choice.value === value;
          return (
            <Pressable
              key={choice.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(choice.value)}
              className={`min-h-12 flex-1 items-center justify-center rounded-2xl border px-2 ${
                selected ? 'border-gold bg-gold/15' : 'border-charcoal bg-field'
              }`}
            >
              <Typography variant="caption" weight="semibold" tone={selected ? 'accent' : 'secondary'}>
                {choice.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>
      {error ? <Typography variant="caption" tone="danger">{error}</Typography> : null}
    </View>
  );
}
