export interface GlassSupport {
  /** El modulo nativo `ExpoGlassEffect` existe en este binario (Expo Go o build). */
  nativeAvailable: boolean;
  /** `isLiquidGlassAvailable()`: iOS 26 o mas y compilado con el SDK que lo trae. */
  liquidGlassAvailable: boolean;
  /** `isGlassEffectAPIAvailable()`: algunas betas de iOS 26 no tienen la API y crashean. */
  apiAvailable: boolean;
  /** Ajuste de accesibilidad "Reducir transparencia". */
  reduceTransparency: boolean;
}

/**
 * Decide si se dibuja vidrio real. Falla cerrado: ante cualquier duda va la
 * superficie opaca, que se ve bien en cualquier iPhone.
 */
export function canUseGlass(support: GlassSupport): boolean {
  return (
    support.nativeAvailable === true &&
    support.liquidGlassAvailable === true &&
    support.apiAvailable === true &&
    support.reduceTransparency === false
  );
}
