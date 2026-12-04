import { KeyRound } from 'lucide-react-native';
import { Switch, View } from 'react-native';

import { BackHeader } from '@/presentation/components/BackHeader';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { useBoardingPin } from '@/presentation/hooks/useBoardingPin';
import { colors } from '@/presentation/theme/colors';

/**
 * PIN de abordaje fijo, como en Uber: activado, el chofer lo pide antes de
 * arrancar cada viaje, y es siempre el mismo para que el pasajero lo recuerde.
 */
export function BoardingPinScreen() {
  const { enabled, pin, setEnabled, isSaving, error } = useBoardingPin();

  return (
    <Screen scrollable contentClassName="gap-8">
      <BackHeader title="PIN de abordaje" />

      <View className="items-center gap-4">
        <View className="h-20 w-20 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
          <KeyRound size={36} color={colors.gold} />
        </View>
        <Typography tone="secondary" className="text-center leading-6">
          Con el PIN activado, tu chofer te lo pide antes de arrancar. Así te asegurás de subir al auto
          correcto. Es siempre el mismo: recordalo o miralo acá.
        </Typography>
      </View>

      <GlassSurface className="flex-row items-center gap-4 rounded-2xl p-5">
        <View className="flex-1 gap-1">
          <Typography variant="bodyLarge" weight="semibold">
            Pedir PIN en mis viajes
          </Typography>
          <Typography variant="caption" tone="secondary">
            {enabled ? 'Activado en todos tus viajes' : 'Desactivado'}
          </Typography>
        </View>
        <Switch
          accessibilityLabel="Pedir PIN de abordaje en mis viajes"
          disabled={isSaving}
          value={enabled}
          onValueChange={(value) => void setEnabled(value)}
          trackColor={{ false: colors.charcoal, true: colors.gold }}
          thumbColor={colors.platinum}
        />
      </GlassSurface>

      {enabled && pin ? (
        <View className="items-center gap-3">
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Tu PIN
          </Typography>
          <View
            className="flex-row gap-3"
            accessible
            accessibilityLabel={`Tu PIN de abordaje es ${pin.split('').join(' ')}`}
          >
            {pin.split('').map((digit, index) => (
              <View key={index} className="h-16 w-14 items-center justify-center rounded-2xl border border-gold/50 bg-surface">
                <Typography variant="h1" tone="accent">
                  {digit}
                </Typography>
              </View>
            ))}
          </View>
          <Typography variant="caption" tone="secondary" className="text-center">
            En un viaje para otra persona usamos un PIN distinto, para no compartir el tuyo.
          </Typography>
        </View>
      ) : null}

      {error ? (
        <Typography tone="danger" className="text-center" accessibilityLiveRegion="polite">
          {error}
        </Typography>
      ) : null}
    </Screen>
  );
}
