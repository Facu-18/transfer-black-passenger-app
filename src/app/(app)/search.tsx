import { RequireCompleteProfile } from '@/presentation/components/RequireCompleteProfile';
import { PlanTripScreen } from '@/presentation/screens/PlanTripScreen';

export default function SearchRoute() {
  return (
    <RequireCompleteProfile>
      <PlanTripScreen />
    </RequireCompleteProfile>
  );
}
