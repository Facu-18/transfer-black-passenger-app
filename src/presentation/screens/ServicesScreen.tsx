import { router } from 'expo-router';
import { ArrowRight, Building2, CalendarCheck, Car, MessageCircle, type LucideIcon } from 'lucide-react-native';
import { Image, type ImageSourcePropType, ScrollView, View } from 'react-native';

import { MotionPressable } from '@/presentation/components/MotionPressable';
import { Typography } from '@/presentation/components/Typography';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { useTripStore } from '@/presentation/store/useTripStore';
import { colors } from '@/presentation/theme/colors';
import { contactWhatsAppService, WHATSAPP_SERVICES } from '@/presentation/utils/whatsapp-services';

/** Espacio que ocupa la barra de navegación flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;

/** Ilustracion de cada servicio por WhatsApp, por `id` de `WHATSAPP_SERVICES`. */
const SERVICE_IMAGES: Record<string, ImageSourcePropType> = {
  tow: require('../../../assets/images/services/grua.jpg'),
  bus: require('../../../assets/images/services/colectivos.jpg'),
  freight: require('../../../assets/images/services/flete.jpg'),
  other: require('../../../assets/images/services/otros.jpg'),
};

const STEPS = [
  'Elegís el servicio.',
  'Abrimos WhatsApp con tu pedido ya escrito.',
  'La agencia te confirma precio y horario.',
];

/**
 * Pestaña Servicios (Figma 05 · Servicios): el viaje privado que se pide en
 * la app y, aparte, los servicios que se coordinan por WhatsApp.
 */
export function ServicesScreen() {
  const insets = useSafeInsets();
  const setDestination = useTripStore((state) => state.setDestination);
  const clearStops = useTripStore((state) => state.clearStops);
  const setPreferredPaymentMethod = useTripStore((state) => state.setPreferredPaymentMethod);

  // Igual que "¿A dónde vamos?" del Home: un pedido nuevo, sin restos del anterior.
  const startPrivateTrip = () => {
    setDestination(null);
    clearStops();
    setPreferredPaymentMethod(null);
    router.push('/search');
  };

  const halfWidth = { width: '48%' } as const;

  return (
    <ScrollView
      className="flex-1 bg-obsidian"
      contentContainerClassName="gap-6 px-5"
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <View className="gap-1">
        <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
          Transfer Black
        </Typography>
        <Typography variant="h2">Servicios</Typography>
        <Typography tone="secondary">Todo lo que podés pedir, en un solo lugar.</Typography>
      </View>

      <MotionPressable
        accessibilityRole="button"
        accessibilityLabel="Viaje privado, cotizá y pedí tu chofer al instante"
        onPress={startPrivateTrip}
        className="flex-row items-center gap-4 overflow-hidden rounded-3xl border border-gold/40 p-4 active:opacity-80"
      >
        <VisualGradient tone="benefit" />
        <View className="items-center justify-center rounded-2xl border border-charcoal bg-field" style={{ width: 52, height: 52 }}>
          <Car size={22} color={colors.gold} />
        </View>
        <View className="flex-1 items-start gap-1">
          <View className="rounded-lg border border-gold/40 bg-gold/10 px-2 py-0.5">
            <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
              En la app
            </Typography>
          </View>
          <Typography variant="bodyLarge" weight="bold">Viaje privado</Typography>
          <Typography variant="caption" tone="secondary">Cotizá y pedí tu chofer al instante.</Typography>
        </View>
        <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full">
          <VisualGradient tone="electrum" />
          <ArrowRight size={20} color={colors.obsidian} />
        </View>
      </MotionPressable>

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Otros servicios
          </Typography>
          <Typography variant="caption" tone="secondary">Te respondemos por WhatsApp</Typography>
        </View>

        <View className="flex-row flex-wrap justify-between gap-y-3">
          {WHATSAPP_SERVICES.map((service) => (
            <MotionPressable
              key={service.id}
              accessibilityRole="button"
              accessibilityLabel={`${service.name}, ${service.description}. Coordinar por WhatsApp`}
              // Desde esta pestaña no hay recorrido elegido: el mensaje sale sin origen ni destino.
              onPress={() => contactWhatsAppService(service)}
              containerStyle={halfWidth}
              className="gap-3 overflow-hidden rounded-2xl border border-charcoal p-3 active:opacity-80"
            >
              <VisualGradient />
              <View className="overflow-hidden rounded-xl border border-platinum/10">
                <Image
                  source={SERVICE_IMAGES[service.id]}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                  style={{ width: '100%', height: 96 }}
                />
              </View>
              <View className="gap-0.5">
                <Typography variant="bodyLarge" weight="semibold">{service.name}</Typography>
                <Typography variant="caption" tone="secondary" numberOfLines={2}>{service.description}</Typography>
              </View>
              <View className="flex-row items-center gap-1.5 border-t border-charcoal pt-2">
                <MessageCircle size={14} color={colors.gold} />
                <Typography variant="caption" weight="semibold" tone="accent" className="flex-1">WhatsApp</Typography>
                <ArrowRight size={14} color={colors.gold} />
              </View>
            </MotionPressable>
          ))}
        </View>
      </View>

      <View className="gap-3 overflow-hidden rounded-2xl border border-charcoal p-4">
        <VisualGradient />
        <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
          Cómo funciona
        </Typography>
        {STEPS.map((step, index) => (
          <View key={step} className="flex-row items-center gap-3">
            <View className="h-6 w-6 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
              <Typography variant="caption" weight="bold" tone="accent">{index + 1}</Typography>
            </View>
            <Typography tone="secondary" className="flex-1">{step}</Typography>
          </View>
        ))}
      </View>

      <View className="gap-3">
        <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
          También podés
        </Typography>
        <View className="flex-row gap-2.5">
          <QuickAction icon={CalendarCheck} label="Reservar viaje" onPress={() => router.push('/reserve')} />
          <QuickAction icon={Building2} label="Empresas" onPress={() => router.push('/transfer-black-empresas')} />
        </View>
      </View>
    </ScrollView>
  );
}

function QuickAction({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      containerStyle={{ flex: 1 }}
      className="items-start gap-2 overflow-hidden rounded-2xl border border-charcoal p-3 active:opacity-80"
    >
      <VisualGradient />
      <View className="h-9 w-9 items-center justify-center rounded-full border border-charcoal bg-field">
        <Icon size={17} color={colors.gold} />
      </View>
      <Typography variant="caption" weight="semibold">{label}</Typography>
    </MotionPressable>
  );
}

