import type { ImageSourcePropType } from 'react-native';

/** Telefono que se marca desde "Emergencias" (Figma 05.1). */
export interface EmergencyContact {
  id: string;
  name: string;
  /** Como se muestra, por ejemplo `351 660 3274`. */
  displayNumber: string;
  /** Lo que recibe `tel:`, sin espacios. */
  dialNumber: string;
  image?: ImageSourcePropType;
}

/** Servicios publicos de Cordoba Capital. */
export const PUBLIC_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'police',
    name: 'Policía',
    displayNumber: '911',
    dialNumber: '911',
    image: require('../../../assets/images/services/policia.jpg'),
  },
  {
    id: 'medical',
    name: 'Emergencias médicas',
    displayNumber: '107',
    dialNumber: '107',
    image: require('../../../assets/images/services/emergencias-medicas.jpg'),
  },
];

/** Responsable de Transfer Black que atiende las urgencias de los pasajeros. */
export const TRANSFER_BLACK_EMERGENCY_CONTACT: EmergencyContact = {
  id: 'transfer-black',
  name: 'Christian Emiliano Arrach',
  displayNumber: '351 809 4362',
  dialNumber: '+5493518094362',
  image: require('../../../assets/images/services/emiliano.jpg'),
};

/** Iniciales para el avatar sin foto: "Christian Emiliano Arrach" -> "EA". */
export function contactInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(-2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
