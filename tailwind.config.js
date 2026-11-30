const { colors } = require('./src/presentation/theme/colors');

/**
 * Design Tokens de Transfer Black.
 *
 * Passenger typography and palette are derived from the passenger Figma file.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    // Reemplaza la paleta de Tailwind en lugar de extenderla: fuera de estos
    // colores no hay clases, asi nadie usa un `bg-red-500` por fuera del diseño.
    colors: {
      transparent: 'transparent',
      ...colors,
    },
    extend: {
      // Match the aliases registered by expo-font. Each static weight avoids
      // relying on synthetic weights or variable font support on Android.
      fontFamily: {
        sans: ['DMSans_400Regular'],
        regular: ['DMSans_400Regular'],
        medium: ['DMSans_500Medium'],
        semibold: ['DMSans_600SemiBold'],
        bold: ['DMSans_700Bold'],
        display: ['Syne_700Bold'],
      },
    },
  },
  corePlugins: {
    // Sin esto `font-bold` generaria ademas `font-weight: 700` (ver arriba).
    fontWeight: false,
  },
  plugins: [],
};
