import { MessageCircle } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { colors } from '@/presentation/theme/colors';
import { contactWhatsAppService, WHATSAPP_SERVICES } from '@/presentation/utils/whatsapp-services';

import { Typography } from './Typography';
import { VisualGradient } from './VisualGradient';

interface WhatsAppServicesRowProps {
  /** Nombres del recorrido elegido, para que el pedido llegue ya escrito. */
  origin?: string;
  destination?: string;
  disabled?: boolean;
  detailed?: boolean;
}

/**
 * Servicios que se coordinan por WhatsApp (grua, colectivo, flete...): no se
 * cotizan en la app. Grilla de 4 columnas, todas visibles sin scroll
 * horizontal.
 */
export function WhatsAppServicesRow({ origin, destination, disabled = false, detailed = false }: WhatsAppServicesRowProps) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2">
        <MessageCircle size={14} color={colors.ash} />
        <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
          Otros servicios · por WhatsApp
        </Typography>
      </View>

      <View className={detailed ? 'flex-row flex-wrap justify-between gap-y-3' : 'flex-row gap-2'}>
        {WHATSAPP_SERVICES.map((service) => {
          const Icon = service.icon;
          return (
            <Pressable
              key={service.id}
              accessibilityRole="button"
              accessibilityLabel={`${service.name}, coordinar por WhatsApp`}
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={() => contactWhatsAppService(service, { origin, destination })}
              className={`overflow-hidden border border-charcoal bg-surface active:opacity-80 ${
                detailed ? 'w-[48%] items-start gap-2 rounded-2xl p-4' : 'flex-1 items-center gap-1.5 rounded-xl py-3'
              } ${
                disabled ? 'opacity-50' : ''
              }`}
            >
              <VisualGradient />
              <View className={detailed ? 'h-11 w-11 items-center justify-center rounded-xl border border-charcoal bg-field' : ''}>
                <Icon size={18} color={colors.gold} />
              </View>
              <Typography variant={detailed ? 'bodyLarge' : 'caption'} weight={detailed ? 'semibold' : 'medium'}>
                {service.name}
              </Typography>
              {detailed ? (
                <>
                  <Typography variant="caption" tone="secondary" className="flex-1">{service.description}</Typography>
                  <View className="w-full flex-row items-center gap-1.5 border-t border-charcoal pt-2">
                    <MessageCircle size={13} color={colors.gold} />
                    <Typography variant="caption" weight="semibold" tone="accent" className="shrink">WhatsApp</Typography>
                  </View>
                </>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
