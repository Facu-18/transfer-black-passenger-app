import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Mail, MessageSquareText, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { OtpCodeInput } from '@/presentation/components/OtpCodeInput';
import { Screen } from '@/presentation/components/Screen';
import { REGISTER_STEPS, StepProgress } from '@/presentation/components/StepProgress';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useLogout } from '@/presentation/hooks/useLogout';
import { VERIFICATION_CODE_LENGTH, useVerifyEmail } from '@/presentation/hooks/useVerifyEmail';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { VerifyBySmsPanel } from '@/presentation/components/VerifyBySmsPanel';
import { canVerifyBySms, type VerificationMethod } from '@/presentation/utils/verification-methods';

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** Una de las dos formas de verificar (correo o SMS), como pastilla seleccionable. */
function MethodOption({
  icon: Icon,
  label,
  selected,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={`min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-full px-3 py-2.5 ${
        selected ? 'border border-gold/60 bg-gold/15' : 'active:opacity-80'
      }`}
    >
      <Icon size={16} color={selected ? colors.gold : colors.ash} />
      <Typography weight="semibold" tone={selected ? 'accent' : 'secondary'}>
        {label}
      </Typography>
    </Pressable>
  );
}

export function VerifyEmailScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  // El registro pide correo y celular: el pasajero elige por cual recibir el codigo.
  const smsAvailable = canVerifyBySms(user);
  const [method, setMethod] = useState<VerificationMethod>('email');
  const bySms = smsAvailable && method === 'sms';
  // Desde el registro es el ultimo paso del alta: se muestra la misma barra.
  const { step } = useLocalSearchParams<{ step?: string }>();
  const fromRegister = step === '3';
  const {
    email,
    otpRef,
    code,
    onCodeChange,
    verify,
    isVerifying,
    resend,
    isResending,
    resendSecondsLeft,
    canResend,
    feedback,
    isEditingEmail,
    newEmail,
    setNewEmail,
    newEmailError,
    isSavingEmail,
    startEditingEmail,
    cancelEditingEmail,
    saveNewEmail,
  } = useVerifyEmail();
  const { logout, isLoggingOut } = useLogout();

  // El endpoint exige sesion: sin ella (app recargada, enlace directo) no hay nada que validar.
  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  // Sin el correo verificado toda ruta privada vuelve aca: salir es cerrar la sesion
  // (la cuenta queda creada y se retoma al iniciar sesion).
  const goBack = () => void logout();

  return (
    <Screen scrollable contentClassName="gap-8">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Salir y volver al inicio de sesión"
        hitSlop={8}
        disabled={isLoggingOut}
        onPress={goBack}
        className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
      >
        <ChevronLeft size={22} color={colors.platinum} />
      </Pressable>

      {fromRegister ? <StepProgress current={3} steps={REGISTER_STEPS} /> : null}

      <View className="items-center gap-6">
        <View className="h-24 w-24 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
          <ShieldCheck size={44} color={colors.gold} />
        </View>

        <View className="items-center gap-3">
          <Typography variant="h2" className="text-center">
            Verifica tu identidad
          </Typography>
          {bySms ? (
            <Typography tone="secondary" className="text-center leading-6">
              Te mandamos un código por SMS a tu celular. Con el celular verificado ya podés pedir viajes.
            </Typography>
          ) : (
          <>
          <Typography tone="secondary" className="text-center leading-6">
            Ingresa el código de 6 dígitos que enviamos a{' '}
            {email ? (
              <Typography weight="semibold" tone="accent">
                {email}
              </Typography>
            ) : (
              'tu correo'
            )}
            .
          </Typography>
          {isEditingEmail ? null : (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={startEditingEmail}>
              <Typography variant="caption" weight="semibold" tone="accent" className="underline">
                ¿Lo escribiste mal? Cambiar correo
              </Typography>
            </Pressable>
          )}
          </>
          )}
        </View>
      </View>

      {smsAvailable ? (
        <View className="gap-2">
          <Typography variant="caption" weight="semibold" tone="secondary" className="text-center uppercase tracking-widest">
            Recibir el código por
          </Typography>
          <View accessibilityRole="radiogroup" className="flex-row gap-2 rounded-full border border-charcoal bg-surface p-1">
            <MethodOption icon={Mail} label="Correo" selected={!bySms} onPress={() => setMethod('email')} />
            <MethodOption icon={MessageSquareText} label="SMS" selected={bySms} onPress={() => setMethod('sms')} />
          </View>
        </View>
      ) : null}

      {bySms && user?.phone ? (
        // Ruta sin grupos, como al validar el correo: `/home` resuelve dentro de `(app)/(tabs)`.
        <VerifyBySmsPanel phoneE164={user.phone} onVerified={() => router.replace('/home')} />
      ) : (
      <>

      {isEditingEmail ? (
        <GlassSurface className="gap-4 rounded-2xl px-4 py-5">
          <VIPTextInput
            label="Correo electrónico"
            icon={Mail}
            placeholder="tu@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            autoFocus
            value={newEmail}
            onChangeText={setNewEmail}
            onSubmitEditing={() => void saveNewEmail()}
            error={newEmailError}
            editable={!isSavingEmail}
          />
          <VIPButton title="Enviar código al correo nuevo" loading={isSavingEmail} onPress={() => void saveNewEmail()} />
          <Pressable accessibilityRole="button" hitSlop={8} onPress={cancelEditingEmail} disabled={isSavingEmail} className="items-center">
            <Typography variant="caption" weight="semibold" tone="secondary">
              Cancelar
            </Typography>
          </Pressable>
        </GlassSurface>
      ) : null}

      <GlassSurface className="gap-4 rounded-2xl px-3 py-5">
        <OtpCodeInput
          ref={otpRef}
          length={VERIFICATION_CODE_LENGTH}
          onTextChange={onCodeChange}
          onFilled={(value) => void verify(value)}
          // Sin `disabled` durante la validacion: un input deshabilitado ignora el
          // focus() que devuelve el teclado despues de un codigo incorrecto.
          hasError={feedback?.tone === 'danger'}
        />

        {feedback ? (
          <Typography tone={feedback.tone} accessibilityLiveRegion="polite" className="text-center">
            {feedback.message}
          </Typography>
        ) : null}
      </GlassSurface>

      <View className="gap-6">
        <VIPButton
          title="Validar Identidad"
          loading={isVerifying}
          disabled={code.length !== VERIFICATION_CODE_LENGTH}
          onPress={() => void verify()}
        />

        <View className="flex-row flex-wrap items-center justify-center gap-1">
          <Typography tone="secondary">¿No recibiste el código?</Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canResend, busy: isResending }}
            disabled={!canResend}
            hitSlop={8}
            onPress={() => void resend()}
          >
            <Typography weight="semibold" tone={canResend ? 'accent' : 'secondary'}>
              {isResending
                ? 'Enviando…'
                : resendSecondsLeft > 0
                  ? `Reenviar en ${formatCountdown(resendSecondsLeft)}`
                  : 'Reenviar código'}
            </Typography>
          </Pressable>
        </View>
      </View>
      </>
      )}
    </Screen>
  );
}
