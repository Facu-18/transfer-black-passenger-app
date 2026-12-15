import { Info, Pencil, ShieldAlert } from 'lucide-react-native';
import { View } from 'react-native';

import type { FareBreakdownItem, RedZoneNotice } from '@/infrastructure/interfaces/trips';
import { SecondaryButton } from '@/presentation/components/SecondaryButton';
import { Typography } from '@/presentation/components/Typography';
import { colors } from '@/presentation/theme/colors';

interface RedZoneNoticeBannerProps {
  notice: RedZoneNotice;
  /** Recargo de la tarifa elegida; ya esta sumado al total del boton de confirmar. */
  surcharge: FareBreakdownItem | null;
  /** Solo con `blocked`: vuelve a elegir origen o destino. */
  onChangeRoute: () => void;
}

/**
 * Aviso de Zona Roja en la cotizacion. Tres intensidades:
 * bloqueado (no se puede pedir), condicion especial o recargo (se acepta al
 * confirmar) e informativo (sutil, no frena nada).
 */
export function RedZoneNoticeBanner({ notice, surcharge, onChangeRoute }: RedZoneNoticeBannerProps) {
  if (notice.level === 'info') {
    return (
      <View accessibilityRole="text" className="flex-row items-start gap-2 px-1">
        <Info size={16} color={colors.ash} />
        <Typography variant="caption" tone="secondary" className="flex-1 leading-5">
          {notice.message}
        </Typography>
      </View>
    );
  }

  const blocked = notice.level === 'blocked';

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`gap-3 rounded-2xl border px-4 py-3 ${blocked ? 'border-danger/40 bg-danger/10' : 'border-gold/30 bg-gold/10'}`}
    >
      <View className="flex-row items-start gap-3">
        <ShieldAlert size={18} color={blocked ? colors.danger : colors.gold} />
        <View className="flex-1 gap-1">
          <Typography variant="caption" weight="semibold" tone={blocked ? 'danger' : 'accent'}>
            {blocked ? 'No podemos tomar este viaje' : 'Zona con condiciones especiales'}
          </Typography>
          <Typography variant="caption" tone="secondary" className="leading-5">
            {notice.message}
          </Typography>
          {blocked ? (
            <Typography variant="caption" tone="secondary" className="leading-5">
              Probá con un punto cercano, fuera de la zona.
            </Typography>
          ) : surcharge ? (
            <Typography variant="caption" weight="semibold" className="leading-5">
              Esta tarifa incluye un recargo de {surcharge.formattedAmount} por la zona.
            </Typography>
          ) : null}
        </View>
      </View>

      {blocked ? <SecondaryButton title="Cambiar recorrido" icon={Pencil} onPress={onChangeRoute} /> : null}
    </View>
  );
}
