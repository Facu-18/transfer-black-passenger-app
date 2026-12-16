import { Gift, History, LayoutGrid, Navigation, User, type LucideIcon } from 'lucide-react-native';

/** Pestanas de la zona privada, en orden: ruta, titulo (y etiqueta accesible) e icono. */
export const TAB_ROUTES: { name: string; title: string; icon: LucideIcon }[] = [
  { name: 'home', title: 'Inicio', icon: Navigation },
  { name: 'services', title: 'Servicios', icon: LayoutGrid },
  { name: 'benefits', title: 'Beneficios', icon: Gift },
  { name: 'activity', title: 'Viajes', icon: History },
  { name: 'account', title: 'Cuenta', icon: User },
];
