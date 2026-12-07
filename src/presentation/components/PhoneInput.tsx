import { Check, ChevronDown, Phone, Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View, type ReturnKeyTypeOptions } from 'react-native';

import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { colors } from '@/presentation/theme/colors';
import { MAX_FONT_SCALE } from '@/presentation/theme/font-scale';
import { flagOf, searchCountries, type Country } from '@/presentation/utils/countries';
import { phonePrefixOf, type PhoneValue } from '@/presentation/utils/phone';

import { Typography } from './Typography';
import { VIPTextInput } from './VIPTextInput';

interface PhoneInputProps {
  label?: string;
  value: PhoneValue;
  onChange: (value: PhoneValue) => void;
  onBlur?: () => void;
  error?: string | undefined;
  editable?: boolean;
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: () => void;
}

/**
 * Celular con pais: la bandera y el prefijo abren la lista de paises (Argentina
 * por defecto, con su "+54 9" de celular) y al lado se escribe el numero.
 */
export function PhoneInput({
  label = 'Celular',
  value,
  onChange,
  onBlur,
  error,
  editable = true,
  returnKeyType = 'next',
  onSubmitEditing,
}: PhoneInputProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const isArgentina = value.country === 'AR';

  return (
    <>
      <VIPTextInput
        label={label}
        icon={Phone}
        leading={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`País del celular: ${phonePrefixOf(value.country)}. Tocá para cambiarlo`}
            disabled={!editable}
            hitSlop={8}
            onPress={() => setPickerOpen(true)}
            className="flex-row items-center gap-1.5 border-r border-charcoal pr-3 active:opacity-70"
          >
            <Typography variant="bodyLarge">{flagOf(value.country)}</Typography>
            <Typography variant="bodyLarge" weight="semibold" tone="secondary">
              {phonePrefixOf(value.country)}
            </Typography>
            {editable ? <ChevronDown size={14} color={colors.ash} /> : null}
          </Pressable>
        }
        placeholder={isArgentina ? '351 555 0199' : 'Número con código de área'}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        returnKeyType={returnKeyType}
        value={value.number}
        onChangeText={(number) => onChange({ ...value, number })}
        onBlur={onBlur}
        onSubmitEditing={onSubmitEditing}
        error={error}
        editable={editable}
      />

      <CountryPicker
        visible={pickerOpen}
        selected={value.country}
        onClose={() => setPickerOpen(false)}
        onSelect={(country) => {
          setPickerOpen(false);
          onChange({ ...value, country: country.iso });
        }}
      />
    </>
  );
}

function CountryPicker({
  visible,
  selected,
  onClose,
  onSelect,
}: {
  visible: boolean;
  selected: string;
  onClose: () => void;
  onSelect: (country: Country) => void;
}) {
  const insets = useSafeInsets();
  const [query, setQuery] = useState('');
  const countries = useMemo(() => searchCountries(query), [query]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      onDismiss={() => setQuery('')}
      statusBarTranslucent
    >
      <View className="flex-1 bg-obsidian px-5" style={{ paddingTop: insets.top + 12 }}>
        <View className="flex-row items-center justify-between pb-4">
          <Typography variant="h3">Elegí tu país</Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={8}
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
          >
            <X size={20} color={colors.platinum} />
          </Pressable>
        </View>

        <View className="mb-3 min-h-[48px] flex-row items-center gap-3 rounded-2xl border border-charcoal bg-field px-4">
          <Search size={18} color={colors.ash} />
          <TextInput
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            className="flex-1 font-regular text-sm text-platinum"
            placeholder="Buscar país o código"
            placeholderTextColor={colors.ash}
            selectionColor={colors.gold}
            cursorColor={colors.gold}
            accessibilityLabel="Buscar país o código"
            autoCorrect={false}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <FlatList
          data={countries}
          keyExtractor={(country) => country.iso}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={
            <Typography tone="secondary" className="py-6 text-center">
              No encontramos ese país.
            </Typography>
          }
          renderItem={({ item }) => {
            const isSelected = item.iso === selected;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelect(item)}
                className="min-h-[52px] flex-row items-center gap-3 border-b border-charcoal/60 active:opacity-70"
              >
                <Typography variant="bodyLarge">{flagOf(item.iso)}</Typography>
                <Typography weight={isSelected ? 'semibold' : undefined} className="flex-1" numberOfLines={1}>
                  {item.name}
                </Typography>
                <Typography tone="secondary">+{item.dial}</Typography>
                {isSelected ? <Check size={18} color={colors.gold} /> : <View className="w-[18px]" />}
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}
