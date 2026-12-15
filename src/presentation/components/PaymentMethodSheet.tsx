import { ArrowRight, Banknote, Building2, CreditCard, Wallet, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';

import { appAlert } from '@/presentation/utils/app-alert';
import type { PaymentOption } from '@/presentation/utils/payment-options';

import { OptionSheet, type SheetOption } from './OptionSheet';
import { Typography } from './Typography';
import { VIPButton } from './VIPButton';

/** Opcion "Corporativo": solo se ofrece si el pasajero puede viajar a cuenta de su empresa. */
export interface CorporatePaymentOption {
  /** Nombre de la empresa, en la descripcion de la opcion. */
  companyName: string;
  enabled: boolean;
  /** Por que no se puede pagar asi ahora mismo; se muestra al tocar la opcion deshabilitada. */
  disabledReason?: string;
  /** "Saldo de tu empresa: $X"; se suma a la descripcion cuando se puede usar. */
  remainingMessage?: string | null;
}

/** Nombre e icono de cada medio, tambien para la fila "Pago" de la cotizacion. */
export const PAYMENT_OPTION_DISPLAY: Record<PaymentOption, { label: string; icon: LucideIcon }> = {
  cash: { label: 'Efectivo', icon: Banknote },
  card: { label: 'Tarjeta', icon: CreditCard },
  mercado_pago: { label: 'Mercado Pago', icon: Wallet },
  corporate: { label: 'Corporativo', icon: Building2 },
};

// "Tarjeta" y "Mercado Pago" abren el mismo checkout de Mercado Pago, que
// admite tarjetas de credito o debito y dinero en cuenta.
const CAPTIONS: Record<Exclude<PaymentOption, 'corporate'>, string> = {
  cash: 'Le pagás al chofer al finalizar',
  card: 'Crédito o débito vía Mercado Pago',
  mercado_pago: 'Usás el saldo de tu cuenta',
};

function corporateCaption(corporate: CorporatePaymentOption): string {
  if (!corporate.enabled) return corporate.disabledReason ?? 'No disponible para este viaje';
  return [corporate.companyName, corporate.remainingMessage].filter(Boolean).join(' · ') || 'Se descuenta del saldo de tu empresa';
}

interface PaymentMethodSheetProps {
  visible: boolean;
  value: PaymentOption;
  /** `null` si no puede viajar a cuenta de una empresa: la opcion ni se muestra. */
  corporateOption: CorporatePaymentOption | null;
  /** Tarifa elegida, para el subtitulo ("Elegí cómo pagar los $44.850 del viaje."). */
  formattedTotal: string | null;
  onChange: (option: PaymentOption) => void;
  onClose: () => void;
}

/**
 * Metodo de pago (Figma, 09.1): se elige en la hoja y se aplica con "Usar …";
 * cerrar sin tocar el boton deja el que estaba. No confirma el viaje.
 */
export function PaymentMethodSheet({
  visible,
  value,
  corporateOption,
  formattedTotal,
  onChange,
  onClose,
}: PaymentMethodSheetProps) {
  const [draft, setDraft] = useState<PaymentOption>(value);

  // Cada vez que se abre arranca desde el medio vigente, no desde lo que quedo tildado.
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  const options: SheetOption<PaymentOption>[] = (['cash', 'card', 'mercado_pago'] as const).map((option) => ({
    value: option,
    label: PAYMENT_OPTION_DISPLAY[option].label,
    icon: PAYMENT_OPTION_DISPLAY[option].icon,
    caption: CAPTIONS[option],
  }));
  if (corporateOption) {
    options.push({
      value: 'corporate',
      label: PAYMENT_OPTION_DISPLAY.corporate.label,
      icon: PAYMENT_OPTION_DISPLAY.corporate.icon,
      caption: corporateCaption(corporateOption),
      disabled: !corporateOption.enabled,
    });
  }

  return (
    <OptionSheet
      visible={visible}
      overline="Método de pago"
      title="¿Cómo querés pagar?"
      subtitle={formattedTotal ? `Elegí cómo pagar los ${formattedTotal} del viaje.` : 'Elegí cómo pagar el viaje.'}
      options={options}
      value={draft}
      onSelect={setDraft}
      onDisabledPress={() =>
        appAlert('Cuenta corporativa no disponible', corporateOption?.disabledReason ?? 'No podés pagar así por ahora.', [
          { text: 'Entendido' },
        ])
      }
      onClose={onClose}
      footer={
        <>
          <VIPButton
            title={`Usar ${PAYMENT_OPTION_DISPLAY[draft].label}`}
            trailingIcon={ArrowRight}
            onPress={() => {
              onChange(draft);
              onClose();
            }}
          />
          <Typography variant="caption" tone="secondary" className="pt-3 text-center">
            Todavía no se confirma el viaje.
          </Typography>
        </>
      }
    />
  );
}
