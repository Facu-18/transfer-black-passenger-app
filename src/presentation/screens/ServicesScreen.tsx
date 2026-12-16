import { router } from 'expo-router';
import { ArrowRight, ArrowUpRight, Building2, CalendarCheck, Phone, type LucideIcon } from 'lucide-react-native';
import { Fragment } from 'react';
import { Image, type ImageSourcePropType, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { MotionPressable } from '@/presentation/components/MotionPressable';
import { Typography } from '@/presentation/components/Typography';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { useTripStore } from '@/presentation/store/useTripStore';
import { colors } from '@/presentation/theme/colors';
import { contactWhatsAppService, WHATSAPP_SERVICES, type WhatsAppService } from '@/presentation/utils/whatsapp-services';

/** Espacio que ocupa la barra de navegación flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;
const HERO_HEIGHT = 192;
const AVATAR_SIZE = 62;

const HERO_IMAGE = require('../../../assets/images/services/viaje-privado.jpg');

/** Foto de cada servicio por WhatsApp, por `id` de `WHATSAPP_SERVICES`. */
const SERVICE_IMAGES: Record<string, ImageSourcePropType> = {
  tow: require('../../../assets/images/services/grua.jpg'),
  bus: require('../../../assets/images/services/colectivos.jpg'),
  freight: require('../../../assets/images/services/flete.jpg'),
  other: require('../../../assets/images/services/otros.jpg'),
};

// Orden del Figma (05): el colectivo, el mas pedido, primero.
const ORDER = ['bus', 'tow', 'freight', 'other'];
const SERVICES = [...WHATSAPP_SERVICES].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

/** Oscurece la mitad izquierda de la foto para que se lea el texto; el auto, a la derecha, queda limpio. */
function HeroScrim() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="services-hero-scrim" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset={0} stopColor={colors.obsidian} stopOpacity={0.94} />
            <Stop offset={0.6} stopColor={colors.obsidian} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#services-hero-scrim)" />
      </Svg>
    </View>
  );
}

function QuickAction({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-12 flex-1 flex-row items-center justify-center gap-2.5 active:opacity-70"
    >
      <Icon size={19} color={colors.gold} />
      <Typography variant="bodyLarge" weight="semibold">
        {label}
      </Typography>
    </Pressable>
  );
}

function ServiceRow({ service, onPress }: { service: WhatsAppService; onPress: () => void }) {
  // "Otros" abre el directorio de emergencias dentro de la app; el resto, WhatsApp.
  const isDirectory = service.id === 'other';
  const description = isDirectory ? 'Emergencias y consultas' : service.description;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${service.name}, ${description}${isDirectory ? '' : '. Coordinar por WhatsApp'}`}
      onPress={onPress}
      className="min-h-[77px] flex-row items-center gap-4 active:opacity-70"
    >
      <Image
        source={SERVICE_IMAGES[service.id]}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 }}
      />
      <View className="flex-1 gap-0.5">
        <Typography variant="bodyLarge" weight="semibold">
          {service.name}
        </Typography>
        <Typography variant="caption" tone="secondary" numberOfLines={1}>
          {description}
        </Typography>
      </View>
      {isDirectory ? <ArrowRight size={20} color={colors.gold} /> : <ArrowUpRight size={20} color={colors.ash} />}
    </Pressable>
  );
}

/**
 * Pestaña Servicios (Figma 05 · Servicios): el viaje privado que se pide en la
 * app, reserva y empresas, los servicios que se coordinan por WhatsApp y el
 * acceso a Emergencias (05.1).
 */
export function ServicesScreen() {
  const insets = useSafeInsets();
  const { width: screenWidth } = useWindowDimensions();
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

  const openEmergencies = () => router.push('/emergencies');

  return (
    <View className="flex-1 bg-obsidian">
      {/* Franja con la altura de la barra de estado: al desplazar, nada pasa por debajo. */}
      <View className="bg-obsidian" style={{ height: insets.top }} />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: 8, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between px-5">
          <Typography variant="h2" accessibilityRole="header">
            Servicios
          </Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Emergencias"
            onPress={openEmergencies}
            className="min-h-11 flex-row items-center gap-2.5 rounded-full bg-danger/15 px-4 active:opacity-80"
          >
            <Phone size={17} color={colors.danger} />
            <Typography variant="caption" weight="semibold" tone="danger">
              Emergencias
            </Typography>
          </Pressable>
        </View>

        <MotionPressable
          accessibilityRole="button"
          accessibilityLabel="Viaje privado. Pedir viaje"
          onPress={startPrivateTrip}
          className="mt-3.5 justify-center overflow-hidden px-5"
          style={{ height: HERO_HEIGHT }}
        >
          <Image
            source={HERO_IMAGE}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            // Foto ya recortada a la proporcion del banner, con el auto a la derecha:
            // medidas explicitas para que el recorte no dependa del padding del banner.
            style={{ position: 'absolute', top: 0, left: 0, width: screenWidth, height: HERO_HEIGHT }}
          />
          <HeroScrim />
          <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
            Transfer Black
          </Typography>
          <Typography variant="h2" className="mt-1">
            Viaje privado
          </Typography>
          <View className="mt-5 h-[46px] flex-row items-center gap-2.5 self-start rounded-full bg-gold px-4">
            <Typography variant="bodyLarge" weight="semibold" tone="inverse">
              Pedir viaje
            </Typography>
            <ArrowRight size={20} color={colors.obsidian} />
          </View>
        </MotionPressable>

        <View className="flex-row items-center px-5 py-2">
          <QuickAction icon={CalendarCheck} label="Reservar viaje" onPress={() => router.push('/reserve')} />
          <View className="h-6 w-px bg-charcoal" />
          <QuickAction icon={Building2} label="Empresas" onPress={() => router.push('/transfer-black-empresas')} />
        </View>

        <View className="mx-5 h-px bg-charcoal" />

        <View className="mt-5 flex-row items-center justify-between px-5">
          <Typography variant="bodyLarge" weight="semibold">
            Otros servicios
          </Typography>
          <Typography variant="caption" tone="secondary">
            Por WhatsApp
          </Typography>
        </View>

        <View className="mt-2 px-5">
          {SERVICES.map((service, index) => (
            <Fragment key={service.id}>
              {index > 0 ? <View className="ml-[78px] h-px bg-charcoal" /> : null}
              <ServiceRow
                service={service}
                // Desde esta pestaña no hay recorrido elegido: el mensaje sale sin origen ni destino.
                onPress={() => (service.id === 'other' ? openEmergencies() : contactWhatsAppService(service))}
              />
            </Fragment>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
