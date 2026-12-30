import { RequireCompleteProfile } from '@/presentation/components/RequireCompleteProfile';
import { PricingScreen } from '@/presentation/screens/PricingScreen';

export default function PricingRoute() {
  return (
    <RequireCompleteProfile>
      <PricingScreen />
    </RequireCompleteProfile>
  );
}
