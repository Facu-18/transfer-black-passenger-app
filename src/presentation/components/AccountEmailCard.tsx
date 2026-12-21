import { BadgeCheck, Mail } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import type { AuthUser } from '@/infrastructure/interfaces/auth';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { OtpCodeInput } from '@/presentation/components/OtpCodeInput';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { EMAIL_CODE_LENGTH, useAccountEmail } from '@/presentation/hooks/useAccountEmail';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';

interface AccountEmailCardProps {
  onVerified?: (user: AuthUser) => void;
}

/** Mail de la cuenta: verificado, o cargarlo y confirmarlo con el PIN del correo. */
export function AccountEmailCard({ onVerified }: AccountEmailCardProps) {
  const user = useAuthStore((state) => state.user);
  const flow = useAccountEmail({ onVerified });

  if (user?.emailVerified && user.email) {
    return (
      <GlassSurface className="flex-row items-center gap-3 rounded-2xl p-5">
        <Mail size={18} color={colors.gold} />
        <View className="flex-1 gap-0.5">
          <Typography variant="caption" weight="medium" tone="secondary" className="uppercase tracking-widest">
            Correo
          </Typography>
          <Typography weight="semibold">{user.email}</Typography>
        </View>
        <BadgeCheck size={18} color={colors.gold} accessibilityLabel="Verificado" />
      </GlassSurface>
    );
  }

  const feedback = flow.feedback ? (
    <Typography tone={flow.feedback.tone} accessibilityLiveRegion="polite" className="text-center">
      {flow.feedback.message}
    </Typography>
  ) : null;

  return (
    <GlassSurface className="gap-4 rounded-2xl p-5">
      <View className="gap-1">
        <Typography weight="semibold">Verificá tu correo</Typography>
        <Typography variant="caption" tone="secondary">
          {user?.phoneVerified
            ? 'Para recibir tus recibos y recuperar tu contraseña. Te mandamos un código de 6 dígitos.'
            : 'Lo necesitás para pedir viajes desde la app. Te mandamos un código de 6 dígitos.'}
        </Typography>
      </View>

      {flow.sentTo === null ? (
        <>
          <VIPTextInput
            label="Correo electrónico"
            icon={Mail}
            placeholder="Tu correo electrónico"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            value={flow.email}
            onChangeText={flow.setEmail}
            onSubmitEditing={() => void flow.send()}
            error={flow.emailError}
            editable={!flow.isSending}
          />
          {feedback}
          <VIPButton title="Enviarme el código" loading={flow.isSending} onPress={() => void flow.send()} />
        </>
      ) : (
        <>
          <View className="items-center gap-1">
            <Typography tone="secondary" className="text-center">
              Ingresá el código que enviamos a{' '}
              <Typography weight="semibold" tone="accent">
                {flow.sentTo}
              </Typography>
              .
            </Typography>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={flow.changeEmail}>
              <Typography variant="caption" weight="semibold" tone="accent" className="underline">
                Cambiar correo
              </Typography>
            </Pressable>
          </View>

          <OtpCodeInput
            ref={flow.otpRef}
            length={EMAIL_CODE_LENGTH}
            onTextChange={flow.onCodeChange}
            onFilled={(value) => void flow.verify(value)}
            hasError={flow.feedback?.tone === 'danger'}
          />
          {feedback}
          <VIPButton
            title="Verificar correo"
            loading={flow.isVerifying}
            disabled={flow.code.length !== EMAIL_CODE_LENGTH}
            onPress={() => void flow.verify()}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !flow.canResend, busy: flow.isSending }}
            disabled={!flow.canResend}
            hitSlop={8}
            onPress={() => void flow.resend()}
            className="items-center"
          >
            <Typography weight="semibold" tone={flow.canResend ? 'accent' : 'secondary'}>
              {flow.isSending
                ? 'Enviando…'
                : flow.resendSecondsLeft > 0
                  ? `Reenviar en ${flow.resendSecondsLeft}s`
                  : 'Reenviar código'}
            </Typography>
          </Pressable>
        </>
      )}
    </GlassSurface>
  );
}
