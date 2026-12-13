import { X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import type { PromotionFilters, PromotionSort } from '@/infrastructure/interfaces/promotions';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { colors } from '@/presentation/theme/colors';

import { SecondaryButton } from './SecondaryButton';
import { Typography } from './Typography';
import { VIPButton } from './VIPButton';

type SheetFilters = Omit<PromotionFilters, 'query'>;

const EXPIRY_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Cualquier fecha' },
  { value: 7, label: 'Próximos 7 días' },
  { value: 30, label: 'Próximos 30 días' },
];

const SORT_OPTIONS: { value: PromotionSort; label: string }[] = [
  { value: 'recent', label: 'Más nuevos' },
  { value: 'expiring', label: 'Vencen antes' },
];

function OptionChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={`min-h-10 justify-center rounded-full border px-4 active:opacity-80 ${
        selected ? 'border-gold bg-gold/15' : 'border-charcoal bg-field'
      }`}
    >
      <Typography variant="caption" weight="semibold" tone={selected ? 'accent' : 'secondary'}>
        {label}
      </Typography>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
        {title}
      </Typography>
      <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel={title}>
        {children}
      </View>
    </View>
  );
}

interface PromotionFiltersSheetProps {
  visible: boolean;
  filters: SheetFilters;
  categories: string[];
  onApply: (filters: SheetFilters) => void;
  onClose: () => void;
}

/**
 * Filtros del catalogo de beneficios en una hoja desde abajo: rubro,
 * vencimiento y orden. Se eligen sobre un borrador y se aplican juntos con
 * "Aplicar", asi la lista no se recarga con cada toque.
 */
export function PromotionFiltersSheet({ visible, filters, categories, onApply, onClose }: PromotionFiltersSheetProps) {
  const insets = useSafeInsets();
  const [draft, setDraft] = useState<SheetFilters>(filters);

  // Cada vez que se abre arranca de lo aplicado, no de un borrador anterior.
  // Solo al abrir: `filters` llega como objeto nuevo en cada render de la
  // pantalla, y depender de el borraria lo elegido con el modal abierto.
  useEffect(() => {
    if (visible) setDraft(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const update = (patch: Partial<SheetFilters>) => setDraft((current) => ({ ...current, ...patch }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar filtros"
          onPress={onClose}
          className="absolute inset-0 bg-obsidian/70"
        />

        <View
          className="max-h-[85%] rounded-t-3xl border-t border-charcoal bg-surface px-5 pt-3"
          style={{ paddingBottom: insets.bottom + 16, boxShadow: `0px -10px 28px ${colors.obsidian}` }}
        >
          <View className="mb-3 h-1.5 w-12 self-center rounded-full bg-platinum/20" />

          <View className="mb-4 flex-row items-center justify-between">
            <Typography variant="h3">Filtros</Typography>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              hitSlop={8}
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-charcoal bg-field active:opacity-80"
            >
              <X size={18} color={colors.platinum} />
            </Pressable>
          </View>

          <ScrollView contentContainerClassName="gap-6 pb-6" showsVerticalScrollIndicator={false}>
            {categories.length > 0 ? (
              <Section title="Rubro">
                <OptionChip label="Todos" selected={draft.category === null} onPress={() => update({ category: null })} />
                {categories.map((category) => (
                  <OptionChip
                    key={category}
                    label={category}
                    selected={draft.category === category}
                    onPress={() => update({ category })}
                  />
                ))}
              </Section>
            ) : null}

            <Section title="Vence">
              {EXPIRY_OPTIONS.map((option) => (
                <OptionChip
                  key={option.label}
                  label={option.label}
                  selected={draft.expiresWithinDays === option.value}
                  onPress={() => update({ expiresWithinDays: option.value })}
                />
              ))}
            </Section>

            <Section title="Ordenar por">
              {SORT_OPTIONS.map((option) => (
                <OptionChip
                  key={option.value}
                  label={option.label}
                  selected={draft.sort === option.value}
                  onPress={() => update({ sort: option.value })}
                />
              ))}
            </Section>
          </ScrollView>

          <View className="flex-row gap-3">
            <View className="flex-1">
              <SecondaryButton
                title="Limpiar"
                onPress={() => setDraft({ category: null, expiresWithinDays: null, sort: 'recent' })}
              />
            </View>
            <View className="flex-1">
              <VIPButton title="Aplicar" onPress={() => onApply(draft)} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
