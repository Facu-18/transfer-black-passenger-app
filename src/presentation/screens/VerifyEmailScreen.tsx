import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Mail, MessageCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { AuthHero, AuthTrustNote } from '@/presentation/components/AuthHero';
import { ChannelToggle } from '@/presentation/components/ChannelToggle';
import { OtpCodeInput } from '@/presentation/components/OtpCodeInput';
import { OtpDeliveryNotice } from '@/presentation/components/OtpDeliveryNotice';
import { Screen } from '@/presentation/components/Screen';
import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useAccountPhone } from '@/presentation/hooks/useAccountPhone';
import { useLogout } from '@/presentation/hooks/useLogout';
import { EMAIL_RESEND_COOLDOWN_SECONDS, VERIFICATION_CODE_LENGTH, useVerifyEmail } from '@/presentation/hooks/useVerifyEmail';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { canVerifyBySms, type VerificationMethod } from '@/presentation/utils/verification-methods';

/** Cambio entre correo y SMS: aparece suave y lo de abajo se acomoda sin saltar. */
const STEP_ENTERING = FadeIn.duration(260);
const STEP_LAYOUT = LinearTransition.duration(260);

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/** Enlace para pasar al otro canal desde el paso del codigo ("Recibir por correo"). */
function SwitchChannelLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress} className="min-h-11 items-center justify-center">
      <Typography weight="semibold" tone="accent">
        {label}
      </Typography>
    </Pressable>
  );
}

/**
 * Verificar la cuenta (rediseno 03.1 a 03.4): codigo por SMS al celular del
 * registro o por correo. El del correo ya salio al crear la cuenta, asi que esa
 * opcion va directo a escribirlo; el SMS se pide con "Enviar codigo".
 */
export function VerifyEmailScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  // El registro pide correo y celular: el pasajero elige por cual recibir el codigo.
  const smsAvailable = canVerifyBySms(user);
  // Por defecto SMS (si hay celular para verificar): suele llegar mas rapido que el correo.
  const [method, setMethod] = useState<VerificationMethod>('sms');
  const bySms = smsAvailable && method === 'sms';
  // Ruta sin grupos, como al validar el correo: `/home` resuelve dentro de `(app)/(tabs)`.
  const smsFlow = useAccountPhone({ onVerified: () => router.replace('/home') });
  const smsCodeSent = bySms && smsFlow.phoneE164 !== null;
  // Desde el registro es el ultimo paso del alta: se muestran las barritas.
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

  // Sin una identidad verificada toda ruta privada vuelve aca: salir es cerrar la sesion
  // (la cuenta queda creada y se retoma al iniciar sesion). En el paso del SMS, volver
  // es corregir el celular.
  const goBack = () => (smsCodeSent ? smsFlow.reset() : void logout());
  const switchToEmail = () => {
    smsFlow.reset();
    setMethod('email');
  };

  return (
    <Screen scrollable>
      <AuthHero
        overline={fromRegister ? 'Registro  /  Paso 3 de 3' : 'Verificación'}
        steps={fromRegister ? { current: 3, total: 3 } : undefined}
        onBack={goBack}
        backLabel={smsCodeSent ? 'Cambiar celular' : 'Salir y volver al inicio de sesión'}
        backDisabled={isLoggingOut}
      />

      <Animated.View layout={STEP_LAYOUT} className="mt-1 gap-8">
        <Animated.View key={smsCodeSent ? 'code-title' : 'title'} entering={STEP_ENTERING} className="gap-2">
          <Typography variant="h2">{smsCodeSent ? 'Ingresá el código' : 'Verificá tu identidad'}</Typography>
          {smsCodeSent ? null : (
            <Typography tone="secondary">
              {smsAvailable
                ? 'Elegí dónde querés recibir el código para activar tu cuenta.'
                : 'Ingresá el código que te enviamos para activar tu cuenta.'}
            </Typography>
          )}
        </Animated.View>

        {smsAvailable && !smsCodeSent ? (
          <ChannelToggle
            value={bySms ? 'phone' : 'email'}
            onChange={(channel) => setMethod(channel === 'phone' ? 'sms' : 'email')}
            phoneLabel="SMS"
            phoneIcon={MessageCircle}
          />
        ) : null}

        {bySms && user?.phone ? (
          <Animated.View key="sms" entering={STEP_ENTERING}>
            <SmsCodeVerification
              flow={smsFlow}
              initialPhone={user.phone}
              phoneHint="Te vamos a enviar un código por SMS."
              verifyLabel="Verificar y continuar"
              codeFooter={<SwitchChannelLink label="Recibir por correo" onPress={switchToEmail} />}
            />
          </Animated.View>
        ) : isEditingEmail ? (
          <Animated.View key="edit-email" entering={STEP_ENTERING} className="gap-4">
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
            <VIPButton
              title="Enviar código al correo nuevo"
              loading={isSavingEmail}
              onPress={() => void saveNewEmail()}
              className="mt-4"
            />
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={cancelEditingEmail}
              disabled={isSavingEmail}
              className="min-h-11 items-center justify-center"
            >
              <Typography weight="semibold" tone="secondary">
                Cancelar
              </Typography>
            </Pressable>
          </Animated.View>
        ) : (
          <Animated.View key="email" entering={STEP_ENTERING} className="gap-6">
            <View className="gap-1">
              <Typography tone="secondary">Te enviamos un correo a</Typography>
              <Typography weight="semibold">{email ?? 'tu correo'}</Typography>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={startEditingEmail} className="mt-2 self-start">
                <Typography variant="caption" weight="semibold" tone="accent">
                  Cambiar correo
                </Typography>
              </Pressable>
            </View>

            {code.length === 0 && feedback?.tone !== 'danger' ? (
              <OtpDeliveryNotice
                channel="email"
                secondsLeft={resendSecondsLeft}
                totalSeconds={EMAIL_RESEND_COOLDOWN_SECONDS}
              />
            ) : null}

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

            <View className="gap-5">
              <VIPButton
                title="Verificar y continuar"
                loading={isVerifying}
                disabled={code.length !== VERIFICATION_CODE_LENGTH}
                onPress={() => void verify()}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canResend, busy: isResending }}
                disabled={!canResend}
                hitSlop={8}
                onPress={() => void resend()}
                className="self-center"
              >
                <Typography variant="caption" weight="semibold" tone={canResend ? 'accent' : 'secondary'}>
                  {isResending
                    ? 'Enviando…'
                    : resendSecondsLeft > 0
                      ? `Reenviar código en ${formatCountdown(resendSecondsLeft)}`
                      : 'Reenviar código'}
                </Typography>
              </Pressable>
            </View>
          </Animated.View>
        )}
      </Animated.View>

      <Animated.View layout={STEP_LAYOUT} className="flex-1 justify-end pt-10">
        <AuthTrustNote
          text={smsCodeSent || !bySms ? 'No compartas este código con nadie.' : 'Tu código es de uso personal.'}
        />
      </Animated.View>
    </Screen>
  );
}
