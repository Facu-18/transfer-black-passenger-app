/**
 * Paleta oficial de Transfer Black: unica fuente de los valores de color.
 *
 * La consumen `tailwind.config.js` (para las clases `bg-gold`, `text-ash`...) y
 * los componentes que reciben el color como prop en lugar de `className`
 * (iconos, `placeholderTextColor`, `ActivityIndicator`). Esta en JavaScript y
 * CommonJS porque `tailwind.config.js` la carga con `require`.
 *
 * Passenger app colors follow the Figma design foundations.
 */
const colors = {
  // Paleta base
  obsidian: '#0A090C',
  gold: '#DFBE6A',
  // Extremos del metal dorado (degradado electrum de la tarjeta de tarifa y
  // el boton principal); la ruta del mapa usa los mismos tres tonos.
  goldLight: '#F0D893',
  goldDeep: '#BC9A45',
  // Metal plateado (rhodium): tarjeta de una tarifa sin elegir.
  rhodiumLight: '#F6F7FA',
  rhodiumDeep: '#C9CCD8',
  platinum: '#F1F2F6',
  ash: '#9CA1B5',
  charcoal: '#2E2B38',

  // Superficies y estados
  surface: '#16141C',
  field: '#211E29',
  danger: '#F87171',
  success: '#34D399',
};

module.exports = { colors };
