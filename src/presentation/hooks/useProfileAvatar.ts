import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';

import { AVATAR_ERROR_CODES, deleteAvatarAction, uploadAvatarAction } from '@/core/actions/upload-avatar.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { appAlert } from '@/presentation/utils/app-alert';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

/** Mensaje segun `code` (nunca el texto del backend). */
function getAvatarErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case AVATAR_ERROR_CODES.INVALID_TYPE:
        return 'Elegí una imagen JPG, PNG o WebP.';
      case AVATAR_ERROR_CODES.TOO_LARGE:
        return 'La imagen pesa más de 5 MB. Elegí otra.';
      case AVATAR_ERROR_CODES.LOCAL_READ:
        return 'No pudimos leer la imagen. Probá con otra.';
      case AVATAR_ERROR_CODES.STORAGE_REJECTED:
        return 'No pudimos guardar la imagen. Intentá de nuevo.';
    }
  }
  return getApiErrorMessage(error, 'No pudimos actualizar tu foto. Intentá de nuevo.');
}

/**
 * Foto de perfil opcional del pasajero: elegirla de la galeria (recortada
 * cuadrada), subirla o quitarla. El perfil actualizado reemplaza al de la sesion.
 */
export function useProfileAvatar() {
  const hasAvatar = useAuthStore((state) => Boolean(state.user?.avatarUrl));
  const setUser = useAuthStore((state) => state.setUser);
  const [isUpdating, setIsUpdating] = useState(false);

  const run = async (operation: () => Promise<Parameters<typeof setUser>[0]>) => {
    setIsUpdating(true);
    try {
      setUser(await operation());
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleExpiredSession();
        return;
      }
      appAlert('Foto de perfil', getAvatarErrorMessage(error), [{ text: 'Entendido' }]);
    } finally {
      setIsUpdating(false);
    }
  };

  const pickAndUpload = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      appAlert('Sin acceso a tus fotos', 'Habilitá el acceso a la galería desde los ajustes del teléfono.', [
        { text: 'Entendido' },
      ]);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      // Comprimida: una foto de perfil no necesita la resolucion de la camara.
      quality: 0.7,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;

    await run(() => uploadAvatarAction({ uri: asset.uri, mimeType: asset.mimeType, fileSize: asset.fileSize }));
  };

  const remove = () => run(deleteAvatarAction);

  /** Con foto ofrece cambiarla o quitarla; sin foto abre la galeria directo. */
  const editAvatar = () => {
    if (isUpdating) return;
    if (!hasAvatar) {
      void pickAndUpload();
      return;
    }
    appAlert('Foto de perfil', 'Podés cambiarla o quitarla cuando quieras.', [
      { text: 'Elegir otra', onPress: () => void pickAndUpload() },
      { text: 'Quitar foto', style: 'destructive', onPress: () => void remove() },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return { editAvatar, isUpdating };
}
