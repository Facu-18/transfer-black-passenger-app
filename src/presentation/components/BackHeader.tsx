import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { colors } from '@/presentation/theme/colors';

import { Typography } from './Typography';

interface BackHeaderProps {
  title: string;
  /** A donde ir si no hay pantalla anterior (enlace directo, app recien abierta). */
  fallbackHref?: '/account' | '/home' | '/login';
}

/** Volver y titulo de pantalla, para las pantallas que se abren desde "Mi cuenta". */
export function BackHeader({ title, fallbackHref = '/account' }: BackHeaderProps) {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(fallbackHref));

  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        hitSlop={8}
        onPress={goBack}
        className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
      >
        <ChevronLeft size={22} color={colors.platinum} />
      </Pressable>
      <Typography variant="h2" className="flex-1">
        {title}
      </Typography>
    </View>
  );
}
