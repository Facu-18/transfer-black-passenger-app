import { ArrowUpRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { colors } from '@/presentation/theme/colors';
import {
  contactWhatsAppServiceLine,
  WHATSAPP_SERVICES,
  type WhatsAppLine,
} from '@/presentation/utils/whatsapp-services';

import { OptionSheet, type SheetOption } from './OptionSheet';
import { Typography } from './Typography';

// Orden del Figma (09.2): el colectivo, el mas pedido, primero.
const ORDER = ['bus', 'tow', 'freight', 'other'];
const SERVICES = [...WHATSAPP_SERVICES].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

interface WhatsAppServicesSheetProps {
  visible: boolean;
  /** Nombres del recorrido, para que el pedido llegue ya escrito. */
  origin: string;
  destination: string;
  onClose: () => void;
}

/**
 * Otros servicios (Figma, 09.2): grua, colectivo, flete... no se cotizan en la
 * app. Se elige uno y se abre WhatsApp con el pedido escrito, en la linea
 * principal o en la segunda.
 */
export function WhatsAppServicesSheet({ visible, origin, destination, onClose }: WhatsAppServicesSheetProps) {
  const [selectedId, setSelectedId] = useState(SERVICES[0]?.id ?? 'other');
  const options: SheetOption<string>[] = SERVICES.map((service) => ({
    value: service.id,
    label: service.name,
    caption: service.description,
    icon: service.icon,
  }));

  const contact = (line: WhatsAppLine) => {
    const service = SERVICES.find((item) => item.id === selectedId);
    if (!service) return;
    onClose();
    contactWhatsAppServiceLine(service, line, { origin, destination });
  };

  return (
    <OptionSheet
      visible={visible}
      overline="Otros servicios"
      title="¿Qué necesitás?"
      subtitle="La agencia te confirma el precio y el horario."
      options={options}
      value={selectedId}
      onSelect={setSelectedId}
      onClose={onClose}
      footer={
        <>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Consultar por WhatsApp"
            onPress={() => contact('primary')}
            className="min-h-14 flex-row items-center justify-center gap-2 rounded-full border border-success bg-success/10 px-5 active:opacity-80"
          >
            <Typography variant="bodyLarge" weight="semibold" className="flex-1 text-center" style={{ color: colors.success }}>
              Consultar por WhatsApp
            </Typography>
            <ArrowUpRight size={20} color={colors.success} />
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => contact('secondary')}
            className="min-h-11 items-center justify-center active:opacity-70"
          >
            <Typography variant="caption" tone="secondary">
              Contactar a la segunda línea
            </Typography>
          </Pressable>
        </>
      }
    />
  );
}
