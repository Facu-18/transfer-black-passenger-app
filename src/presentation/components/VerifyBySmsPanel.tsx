import { GlassSurface } from '@/presentation/components/GlassSurface';
import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { useAccountPhone } from '@/presentation/hooks/useAccountPhone';

interface VerifyBySmsPanelProps {
  /** Celular cargado en el registro, en E.164: arranca escrito y se puede corregir. */
  phoneE164: string;
  /** El celular quedo verificado: la cuenta ya puede entrar y pedir viajes. */
  onVerified: () => void;
}

/**
 * Verificar la cuenta nueva con un codigo por SMS al celular del registro, en
 * vez del codigo por correo. Mismo flujo que "Mi cuenta" (`useAccountPhone`):
 * si el numero estaba mal escrito, se corrige aca antes de pedir el codigo.
 */
export function VerifyBySmsPanel({ phoneE164, onVerified }: VerifyBySmsPanelProps) {
  const flow = useAccountPhone({ onVerified: () => onVerified() });

  return (
    <GlassSurface className="gap-4 rounded-2xl px-4 py-5">
      <SmsCodeVerification
        flow={flow}
        initialPhone={phoneE164}
        sendLabel="Enviarme el código por SMS"
        verifyLabel="Validar Identidad"
      />
    </GlassSurface>
  );
}
