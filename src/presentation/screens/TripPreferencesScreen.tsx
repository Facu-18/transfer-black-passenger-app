import { Pressable, Switch, View } from 'react-native';

import { BackHeader } from '@/presentation/components/BackHeader';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { useTripPreferences } from '@/presentation/hooks/useTripPreferences';
import { colors } from '@/presentation/theme/colors';
import { CONVERSATION_OPTIONS, TRIP_PREFERENCE_INFO } from '@/presentation/utils/trip-preferences';

/**
 * Preferencias de viaje de la cuenta: un interruptor por preferencia y una sola
 * opcion para la charla. Se guardan al cambiar y valen para los viajes que se
 * pidan de ahi en adelante.
 */
export function TripPreferencesScreen() {
  const { preferences, switchPreferences, conversation, isSaving, error, setEnabled, setConversation } =
    useTripPreferences();
  const ConversationIcon = TRIP_PREFERENCE_INFO[conversation === 'quiet' ? 'quiet' : 'chatty'].icon;

  return (
    <Screen scrollable contentClassName="gap-6">
      <BackHeader title="Preferencias de viaje" />

      <Typography tone="secondary" className="leading-6">
        Tu chofer las ve con un ícono antes de salir a buscarte. Valen para los próximos viajes que pidas.
      </Typography>

      <GlassSurface className="rounded-3xl px-5">
        {switchPreferences.map((code, index) => {
          const { label, icon: Icon, description } = TRIP_PREFERENCE_INFO[code];
          const enabled = preferences.includes(code);
          return (
            <View key={code}>
              {index > 0 ? <View className="ml-[60px] h-px bg-charcoal" /> : null}
              <View className="min-h-16 flex-row items-center gap-4 py-3">
                <View className="h-11 w-11 items-center justify-center rounded-2xl bg-gold/10">
                  <Icon size={20} color={colors.gold} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Typography variant="bodyLarge" weight="semibold">
                    {label}
                  </Typography>
                  {description ? (
                    <Typography variant="caption" tone="secondary">
                      {description}
                    </Typography>
                  ) : null}
                </View>
                <Switch
                  accessibilityLabel={label}
                  disabled={isSaving}
                  value={enabled}
                  onValueChange={(value) => void setEnabled(code, value)}
                  trackColor={{ false: colors.charcoal, true: colors.gold }}
                  thumbColor={colors.platinum}
                />
              </View>
            </View>
          );
        })}
      </GlassSurface>

      <GlassSurface className="gap-4 rounded-3xl p-5">
        <View className="flex-row items-center gap-4">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-gold/10">
            <ConversationIcon size={20} color={colors.gold} />
          </View>
          <View className="flex-1 gap-0.5">
            <Typography variant="bodyLarge" weight="semibold">
              Charla durante el viaje
            </Typography>
            <Typography variant="caption" tone="secondary">
              Elegí una sola: charlar o ir en silencio.
            </Typography>
          </View>
        </View>

        <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-2xl border border-charcoal bg-field p-1">
          {CONVERSATION_OPTIONS.map((option) => {
            const selected = conversation === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ selected, disabled: isSaving }}
                disabled={isSaving}
                onPress={() => void setConversation(option.value)}
                className={`min-h-11 flex-1 items-center justify-center rounded-xl px-1 active:opacity-80 ${
                  selected ? 'border border-gold/50 bg-gold/10' : ''
                }`}
              >
                <Typography
                  variant="caption"
                  weight="semibold"
                  tone={selected ? 'accent' : 'secondary'}
                  className="text-center"
                >
                  {option.label}
                </Typography>
              </Pressable>
            );
          })}
        </View>
      </GlassSurface>

      {error ? (
        <Typography tone="danger" className="text-center" accessibilityLiveRegion="polite">
          {error}
        </Typography>
      ) : null}
    </Screen>
  );
}
