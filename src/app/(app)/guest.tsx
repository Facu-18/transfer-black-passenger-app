import { RequireCompleteProfile } from '@/presentation/components/RequireCompleteProfile';
import { GuestPassengerScreen } from '@/presentation/screens/GuestPassengerScreen';

export default function GuestRoute() {
  return (
    <RequireCompleteProfile>
      <GuestPassengerScreen />
    </RequireCompleteProfile>
  );
}
