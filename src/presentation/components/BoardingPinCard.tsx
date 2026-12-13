import { View } from 'react-native';

import { Typography } from './Typography';

interface BoardingPinCardProps {
  pin: string;
}

/**
 * PIN de abordaje dentro del panel del viaje (Figma, 12 · Chofer llegó):
 * texto a la izquierda y un casillero por digito a la derecha. Se dicta en
 * persona; nunca se envia al conductor desde esta app.
 */
export function BoardingPinCard({ pin }: BoardingPinCardProps) {
  return (
    <View
      accessible
      accessibilityLabel={`Tu PIN de abordaje: ${pin.split('').join(' ')}. Dictáselo al chofer antes de subir.`}
      className="flex-row items-center gap-3 rounded-2xl border border-gold/40 bg-gold/5 px-4 py-3.5"
    >
      <View className="flex-1 gap-1">
        <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
          Tu PIN de abordaje
        </Typography>
        <Typography variant="caption" tone="secondary">
          Dictáselo al chofer antes de subir.
        </Typography>
      </View>

      <View className="flex-row gap-1.5">
        {pin.split('').map((digit, index) => (
          <View
            // El PIN no cambia de posicion: el indice alcanza como clave.
            key={index}
            className="h-11 w-9 items-center justify-center rounded-lg border border-charcoal bg-obsidian"
          >
            <Typography variant="h2" weight="bold">
              {digit}
            </Typography>
          </View>
        ))}
      </View>
    </View>
  );
}
