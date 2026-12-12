import { FileText, Info, MapPin, User, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';

import type { DocumentType, Gender } from '@/infrastructure/interfaces/auth';
import { AccountEmailCard } from '@/presentation/components/AccountEmailCard';
import { AccountPhoneSection } from '@/presentation/components/AccountPhoneSection';
import { BirthDateField } from '@/presentation/components/BirthDateField';
import { ChoiceField } from '@/presentation/components/ChoiceField';
import { PhoneInput } from '@/presentation/components/PhoneInput';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useProfileFieldSave } from '@/presentation/hooks/useProfileFieldSave';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { appAlert } from '@/presentation/utils/app-alert';
import { phoneValueFromE164, toMobileE164, invalidPhoneMessage } from '@/presentation/utils/phone';
import {
  ADDRESS_LABEL,
  DOCUMENT_CHOICES,
  GENDER_CHOICES,
  GENDER_WARNING,
  addressError,
  birthDateError,
  documentNumberError,
  genderChangeMessage,
  nameError,
} from '@/presentation/utils/profile-fields';

export type ProfileField = 'name' | 'gender' | 'birthDate' | 'document' | 'address' | 'phone' | 'email';

const TITLES: Record<ProfileField, string> = {
  name: 'Nombre',
  gender: 'Género',
  birthDate: 'Fecha de nacimiento',
  document: 'Documento',
  address: ADDRESS_LABEL,
  phone: 'Celular',
  email: 'Correo electrónico',
};

interface ProfileFieldEditorProps {
  /** El dato que se edita; `null` cierra el editor. */
  field: ProfileField | null;
  onClose: () => void;
}

/**
 * Edita un solo dato de "Datos personales" en una pantalla propia: se guarda
 * solo ese dato y, al guardar bien, se cierra.
 */
export function ProfileFieldEditor({ field, onClose }: ProfileFieldEditorProps) {
  const insets = useSafeInsets();

  return (
    <Modal visible={field !== null} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        className="flex-1 bg-obsidian"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="flex-row items-center justify-between px-5 pb-4" style={{ paddingTop: insets.top + 12 }}>
          <Typography variant="h3">{field ? TITLES[field] : ''}</Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={8}
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
          >
            <X size={20} color={colors.platinum} />
          </Pressable>
        </View>
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-5 px-5"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* `key`: cada vez que se abre, el editor arranca con el valor guardado. */}
          {field ? <FieldBody key={field} field={field} onDone={onClose} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function FieldBody({ field, onDone }: { field: ProfileField; onDone: () => void }) {
  switch (field) {
    case 'name':
      return <NameEditor onDone={onDone} />;
    case 'gender':
      return <GenderEditor onDone={onDone} />;
    case 'birthDate':
      return <BirthDateEditor onDone={onDone} />;
    case 'document':
      return <DocumentEditor onDone={onDone} />;
    case 'address':
      return <AddressEditor onDone={onDone} />;
    case 'phone':
      return <PhoneEditor onDone={onDone} />;
    case 'email':
      return <AccountEmailCard onVerified={onDone} />;
  }
}

interface EditorProps {
  onDone: () => void;
}

/** Error del servidor y boton Guardar, iguales en todos los editores. */
function SaveFooter({ error, loading, onSave }: { error: string | null; loading: boolean; onSave: () => void }) {
  return (
    <View className="gap-3">
      {error ? (
        <Typography tone="danger" className="text-center" accessibilityLiveRegion="polite">
          {error}
        </Typography>
      ) : null}
      <VIPButton title="Guardar" loading={loading} onPress={onSave} />
    </View>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <View className="flex-row items-start gap-2 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3">
      <Info size={16} color={colors.gold} />
      <Typography variant="caption" tone="accent" className="flex-1">
        {children}
      </Typography>
    </View>
  );
}

function NameEditor({ onDone }: EditorProps) {
  const user = useAuthStore((state) => state.user);
  const { save, isSaving, error } = useProfileFieldSave();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [touched, setTouched] = useState(false);
  const firstError = touched ? nameError(firstName) : null;
  const lastError = touched ? nameError(lastName) : null;

  const onSave = async () => {
    setTouched(true);
    if (nameError(firstName) || nameError(lastName)) return;
    if (await save({ first_name: firstName.trim(), last_name: lastName.trim() })) onDone();
  };

  return (
    <>
      <VIPTextInput label="Nombre" icon={User} value={firstName} onChangeText={setFirstName}
        autoCapitalize="words" autoComplete="given-name" error={firstError ?? undefined} editable={!isSaving} />
      <VIPTextInput label="Apellido" icon={User} value={lastName} onChangeText={setLastName}
        autoCapitalize="words" autoComplete="family-name" error={lastError ?? undefined} editable={!isSaving} />
      <SaveFooter error={error} loading={isSaving} onSave={() => void onSave()} />
    </>
  );
}

function GenderEditor({ onDone }: EditorProps) {
  const savedGender = useAuthStore((state) => state.user?.gender ?? null);
  const hasFemaleDriver = useAuthStore((state) => state.user?.tripPreferences.includes('female_driver') ?? false);
  const { save, isSaving, error } = useProfileFieldSave();
  const [gender, setGender] = useState<Gender | undefined>(savedGender ?? undefined);
  const [missing, setMissing] = useState(false);

  const commit = async (value: Gender) => {
    if (await save({ gender: value })) onDone();
  };

  const onSave = () => {
    if (!gender) {
      setMissing(true);
      return;
    }
    if (gender === savedGender) {
      onDone();
      return;
    }
    // Cambiar un genero ya cargado pide confirmacion, con el mismo aviso.
    if (savedGender) {
      appAlert('¿Cambiar tu género?', genderChangeMessage(hasFemaleDriver, gender), [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cambiar', onPress: () => void commit(gender) },
      ]);
      return;
    }
    void commit(gender);
  };

  return (
    <>
      <ChoiceField label="Género" value={gender} choices={GENDER_CHOICES} disabled={isSaving}
        error={missing && !gender ? 'Selecciona una opción' : undefined} onChange={setGender} />
      <Notice>{GENDER_WARNING}</Notice>
      <SaveFooter error={error} loading={isSaving} onSave={onSave} />
    </>
  );
}

function BirthDateEditor({ onDone }: EditorProps) {
  const saved = useAuthStore((state) => state.user?.birthDate ?? '');
  const { save, isSaving, error } = useProfileFieldSave();
  const [value, setValue] = useState(saved);
  const [touched, setTouched] = useState(false);
  const fieldError = touched ? birthDateError(value) : null;

  const onSave = async () => {
    setTouched(true);
    if (birthDateError(value)) return;
    if (await save({ birth_date: value })) onDone();
  };

  return (
    <>
      <BirthDateField value={value} onChange={setValue} onBlur={() => setTouched(true)}
        error={fieldError ?? undefined} disabled={isSaving} />
      <SaveFooter error={error} loading={isSaving} onSave={() => void onSave()} />
    </>
  );
}

function DocumentEditor({ onDone }: EditorProps) {
  const user = useAuthStore((state) => state.user);
  const { save, isSaving, error } = useProfileFieldSave();
  const [type, setType] = useState<DocumentType>(user?.documentType ?? 'DNI');
  const [number, setNumber] = useState(user?.documentNumber ?? '');
  const [touched, setTouched] = useState(false);
  const numberError = touched ? documentNumberError(type, number) : null;

  const onSave = async () => {
    setTouched(true);
    if (documentNumberError(type, number)) return;
    if (await save({ document_type: type, document_number: number.trim() })) onDone();
  };

  return (
    <>
      <ChoiceField label="Tipo de documento" value={type} choices={DOCUMENT_CHOICES} disabled={isSaving} onChange={setType} />
      <VIPTextInput label="Número de documento" icon={FileText} value={number} onChangeText={setNumber}
        keyboardType="number-pad" error={numberError ?? undefined} editable={!isSaving} />
      <SaveFooter error={error} loading={isSaving} onSave={() => void onSave()} />
    </>
  );
}

function AddressEditor({ onDone }: EditorProps) {
  const saved = useAuthStore((state) => state.user?.address ?? '');
  const { save, isSaving, error } = useProfileFieldSave();
  const [value, setValue] = useState(saved);
  const [touched, setTouched] = useState(false);
  const fieldError = touched ? addressError(value) : null;

  const onSave = async () => {
    setTouched(true);
    if (addressError(value)) return;
    // Vacia borra la direccion: es opcional.
    if (await save({ address_text: value.trim() || null })) onDone();
  };

  return (
    <>
      <VIPTextInput label={ADDRESS_LABEL} icon={MapPin} placeholder="Calle, número, ciudad" value={value}
        onChangeText={setValue} autoCapitalize="words" autoComplete="street-address"
        error={fieldError ?? undefined} editable={!isSaving} />
      <SaveFooter error={error} loading={isSaving} onSave={() => void onSave()} />
    </>
  );
}

/**
 * Un celular verificado identifica a la cuenta: no se edita, se cambia
 * verificando el nuevo por SMS. Sin verificar, se puede corregir y guardar.
 */
function PhoneEditor({ onDone }: EditorProps) {
  const user = useAuthStore((state) => state.user);
  const phoneVerified = user?.phoneVerified ?? false;
  const { save, isSaving, error } = useProfileFieldSave();
  const [phone, setPhone] = useState(phoneValueFromE164(user?.phone));
  const [fieldError, setFieldError] = useState<string | null>(null);

  const onSave = async () => {
    const phoneE164 = toMobileE164(phone);
    if (!phoneE164) {
      setFieldError(invalidPhoneMessage(phone.country));
      return;
    }
    setFieldError(null);
    if (await save({ phone_number: phoneE164 })) onDone();
  };

  return (
    <>
      <PhoneInput label="Celular" value={phone} onChange={setPhone} error={fieldError ?? undefined}
        editable={!isSaving && !phoneVerified} />
      <AccountPhoneSection
        typedPhone={phone}
        onVerified={(phoneE164) => {
          setPhone(phoneValueFromE164(phoneE164));
          onDone();
        }}
      />
      {phoneVerified ? null : <SaveFooter error={error} loading={isSaving} onSave={() => void onSave()} />}
    </>
  );
}
