import { router } from 'expo-router';
import { ChevronLeft, MessageCircle, Phone } from 'lucide-react-native';
import { Fragment } from 'react';
import { Image, Linking, Pressable, ScrollView, View } from 'react-native';

import { Typography } from '@/presentation/components/Typography';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { colors } from '@/presentation/theme/colors';
import { appAlert } from '@/presentation/utils/app-alert';
import {
  contactInitials,
  PUBLIC_EMERGENCY_CONTACTS,
  TRANSFER_BLACK_EMERGENCY_CONTACT,
  type EmergencyContact,
} from '@/presentation/utils/emergency-contacts';
import { contactWhatsAppService, WHATSAPP_SERVICES } from '@/presentation/utils/whatsapp-services';

const AVATAR_SIZE = 72;

async function call(contact: EmergencyContact) {
  try {
    await Linking.openURL(`tel:${contact.dialNumber}`);
  } catch {
    appAlert('No pudimos abrir el teléfono', `Marcá ${contact.displayNumber} desde tu celular.`, [{ text: 'Entendido' }]);
  }
}

function ContactRow({ contact, highlighted = false }: { contact: EmergencyContact; highlighted?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Llamar a ${contact.name}, ${contact.displayNumber}`}
      onPress={() => void call(contact)}
      className="min-h-[108px] flex-row items-center gap-4 active:opacity-70"
    >
      {contact.image ? (
        <Image
          source={contact.image}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 }}
        />
      ) : (
        <View
          className="items-center justify-center rounded-full border border-gold bg-field"
          style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
        >
          <Typography variant="h2" tone="accent">
            {contactInitials(contact.name)}
          </Typography>
        </View>
      )}
      <View className="flex-1 gap-1">
        <Typography variant={highlighted ? 'caption' : 'bodyLarge'} weight="semibold" numberOfLines={1}>
          {contact.name}
        </Typography>
        <Typography variant="h2" tone={highlighted ? 'accent' : 'primary'}>
          {contact.displayNumber}
        </Typography>
      </View>
      <View className={`h-[46px] w-[46px] items-center justify-center rounded-full ${highlighted ? 'bg-field' : 'bg-danger/15'}`}>
        <Phone size={20} color={highlighted ? colors.gold : colors.danger} />
      </View>
    </Pressable>
  );
}

/**
 * "Otros" de la pestaña Servicios (Figma 05.1): telefonos de emergencia de
 * Cordoba, el contacto de Transfer Black y la consulta por WhatsApp.
 */
export function EmergenciesScreen() {
  const insets = useSafeInsets();
  const otherService = WHATSAPP_SERVICES.find((service) => service.id === 'other');
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/services'));

  return (
    <ScrollView
      className="flex-1 bg-obsidian"
      contentContainerClassName="px-5"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-center gap-3.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={4}
          onPress={goBack}
          className="h-11 w-11 items-center justify-center rounded-full bg-field active:opacity-80"
        >
          <ChevronLeft size={22} color={colors.platinum} />
        </Pressable>
        <Typography variant="bodyLarge" weight="semibold">
          Otros servicios
        </Typography>
      </View>

      <View className="mt-6 gap-1">
        <Typography variant="h2" accessibilityRole="header">
          Emergencias
        </Typography>
        <Typography tone="secondary">Córdoba Capital</Typography>
      </View>

      <View className="mt-4">
        {PUBLIC_EMERGENCY_CONTACTS.map((contact, index) => (
          <Fragment key={contact.id}>
            {index > 0 ? <View className="ml-[88px] h-px bg-charcoal" /> : null}
            <ContactRow contact={contact} />
          </Fragment>
        ))}
      </View>

      <View className="mt-1.5 h-px bg-charcoal" />

      <Typography variant="caption" weight="semibold" tone="accent" className="mt-6 uppercase tracking-widest">
        Contacto de Transfer Black
      </Typography>
      <ContactRow contact={TRANSFER_BLACK_EMERGENCY_CONTACT} highlighted />

      <View className="mt-1 h-px bg-charcoal" />

      {otherService ? (
        <View className="mt-7 gap-3">
          <Typography variant="bodyLarge" weight="semibold">
            ¿Necesitás otro servicio?
          </Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Consultar otro servicio por WhatsApp"
            onPress={() => contactWhatsAppService(otherService)}
            className="min-h-[52px] flex-row items-center justify-center gap-3 rounded-full bg-success/10 px-5 active:opacity-80"
          >
            <MessageCircle size={20} color={colors.success} />
            <Typography variant="bodyLarge" weight="semibold" style={{ color: colors.success }}>
              Consultar por WhatsApp
            </Typography>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );
}
