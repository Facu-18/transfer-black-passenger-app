import { router } from 'expo-router';
import { TriangleAlert, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Screen } from '@/presentation/components/Screen';
import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useDeleteAccount } from '@/presentation/hooks/useDeleteAccount';
import { useDeleteAccountByPhone } from '@/presentation/hooks/useDeleteAccountByPhone';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { appAlert } from '@/presentation/utils/app-alert';
import { deleteAccountMethod } from '@/presentation/utils/delete-account-method';
import { formatPhone } from '@/presentation/utils/phone';

/** Confirma con la contraseña de la cuenta. */
function PasswordConfirmation() {
  const [password, setPassword] = useState('');
  const { submit, isDeleting, errorMessage } = useDeleteAccount();

  const confirmDelete = () => {
    if (password.length === 0) return;
    appAlert('Eliminar tu cuenta', 'Esta acción no se puede deshacer. ¿Confirmás que querés eliminar tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => void submit(password) },
    ]);
  };

  return (
    <>
      <VIPTextInput
        label="Confirmá tu contraseña"
        icon={Lock}
        placeholder="Tu contraseña actual"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={confirmDelete}
        editable={!isDeleting}
      />

      {errorMessage ? (
        <Typography tone="danger" className="text-center">
          {errorMessage}
        </Typography>
      ) : null}

      <VIPButton
        title="Eliminar mi cuenta"
        loading={isDeleting}
        disabled={password.length === 0}
        onPress={confirmDelete}
      />
    </>
  );
}

/**
 * Cuenta sin contraseña: confirma con un código por SMS a su celular. La pregunta
 * va antes de mandarlo porque el código se valida solo al completarse.
 */
function SmsConfirmation({ phone }: { phone: string }) {
  const flow = useDeleteAccountByPhone();

  const confirmSend = () => {
    appAlert(
      'Eliminar tu cuenta',
      'Te mandamos un código por SMS. Al ingresarlo, tu cuenta se elimina y no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Enviar código', style: 'destructive', onPress: () => void flow.send(phone) },
      ],
    );
  };

  return (
    <>
      <SmsCodeVerification flow={flow} verifyLabel="Eliminar mi cuenta" withPhoneStep={false} canChangePhone={false} />
      {flow.phoneE164 === null ? (
        <>
          <Typography tone="secondary" className="text-center">
            Para confirmar, te mandamos un código al {formatPhone(phone)}.
          </Typography>
          <VIPButton title="Eliminar mi cuenta" loading={flow.isSending} onPress={confirmSend} />
        </>
      ) : null}
    </>
  );
}

/** "Mi cuenta" → "Eliminar mi cuenta": explica las consecuencias y pide confirmar la identidad. */
export function DeleteAccountScreen() {
  const user = useAuthStore((state) => state.user);
  // Fijo desde que se abre: al eliminarla se limpia el usuario y la pantalla no debe cambiar de paso.
  const [{ method, phone }] = useState(() => ({ method: deleteAccountMethod(user), phone: user?.phone ?? '' }));

  return (
    <Screen scrollable contentClassName="gap-6">
      <View className="items-center gap-3">
        <View className="h-16 w-16 items-center justify-center rounded-full border border-danger/40 bg-danger/10">
          <TriangleAlert size={30} color={colors.danger} />
        </View>
        <Typography variant="h2" className="text-center">
          Eliminar mi cuenta
        </Typography>
      </View>

      <GlassSurface className="gap-3 rounded-2xl p-5">
        <Typography tone="secondary">
          Se borran tus datos personales (nombre, teléfono, documento, dirección, etc.).
        </Typography>
        <Typography tone="secondary">
          Tus viajes y comprobantes se conservan de forma anonimizada: es una obligación contable y no
          se pueden eliminar del todo.
        </Typography>
        <Typography tone="secondary">
          Esta acción no se puede deshacer. Si tenés un viaje en curso o una reserva próxima, primero
          tenés que resolverla.
        </Typography>
      </GlassSurface>

      {method === 'password' ? <PasswordConfirmation /> : null}
      {method === 'sms' ? <SmsConfirmation phone={phone} /> : null}
      {method === 'unavailable' ? (
        <Typography tone="secondary" className="text-center">
          Para eliminar tu cuenta, primero verificá tu celular en Mi cuenta → Datos personales.
        </Typography>
      ) : null}

      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()} className="items-center">
        <Typography tone="secondary" weight="medium">
          Cancelar
        </Typography>
      </Pressable>
    </Screen>
  );
}
