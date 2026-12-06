import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, CircleAlert, CircleCheck, MapPin, Package } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { BackHeader } from '@/presentation/components/BackHeader';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { MerchantLogo, stockLabel } from '@/presentation/components/PromotionCard';
import { Screen } from '@/presentation/components/Screen';
import { SecondaryButton } from '@/presentation/components/SecondaryButton';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { usePromotionDetail } from '@/presentation/hooks/usePromotionDetail';
import { colors } from '@/presentation/theme/colors';
import { formatPromotionDate } from '@/presentation/utils/promotion-dates';

function InfoRow({ icon: Icon, text }: { icon: typeof MapPin; text: string }) {
  return (
    <View className="flex-row items-start gap-3">
      <Icon size={16} color={colors.gold} />
      <Typography variant="caption" tone="secondary" className="flex-1 leading-5">
        {text}
      </Typography>
    </View>
  );
}

function Reasons({ reasons }: { reasons: string[] }) {
  return (
    <View className="gap-1.5">
      {reasons.map((reason) => (
        <Typography key={reason} variant="caption" tone="secondary" className="leading-5">
          • {reason}
        </Typography>
      ))}
    </View>
  );
}

/** Detalle de un beneficio: condiciones, vigencia, elegibilidad y "Obtener cupón". */
export function PromotionDetailScreen() {
  const { promotionId } = useLocalSearchParams<{ promotionId: string }>();
  const {
    promotion,
    activeVoucher,
    eligibility,
    isCheckingEligibility,
    eligibilityError,
    retryEligibility,
    issue,
    isIssuing,
    issueProblem,
  } = usePromotionDetail(promotionId);

  if (!promotion) {
    return (
      <Screen contentClassName="gap-6">
        <BackHeader title="Beneficio" fallbackHref="/home" />
        <Typography tone="secondary">Este beneficio ya no está disponible.</Typography>
      </Screen>
    );
  }

  const stock = stockLabel(promotion.remainingStock);
  const soldOut = promotion.remainingStock !== null && promotion.remainingStock <= 0;
  const canIssue = eligibility?.eligible === true && !soldOut;

  return (
    <Screen scrollable contentClassName="gap-6">
      <BackHeader title="Beneficio" fallbackHref="/home" />

      <View className="flex-row items-center gap-4">
        <MerchantLogo logoUrl={promotion.merchant.logoUrl} size={64} />
        <View className="flex-1 gap-0.5">
          <Typography weight="semibold">{promotion.merchant.name}</Typography>
          {promotion.merchant.category ? (
            <Typography variant="caption" tone="secondary">
              {promotion.merchant.category}
            </Typography>
          ) : null}
        </View>
      </View>

      <View className="gap-2">
        <View className="self-start rounded-full border border-gold/40 bg-gold/15 px-4 py-1.5">
          <Typography weight="bold" tone="accent">
            {promotion.discountLabel}
            {promotion.maxDiscountLabel ? ` · ${promotion.maxDiscountLabel}` : ''}
          </Typography>
        </View>
        <Typography variant="h3">{promotion.title}</Typography>
        {promotion.description ? <Typography tone="secondary">{promotion.description}</Typography> : null}
      </View>

      <GlassSurface className="gap-3 rounded-2xl p-4">
        <InfoRow
          icon={CalendarDays}
          text={`Vigente del ${formatPromotionDate(promotion.validFrom)} al ${formatPromotionDate(promotion.validUntil)}`}
        />
        {stock ? <InfoRow icon={Package} text={soldOut ? 'Sin cupones disponibles' : `${stock} cupones`} /> : null}
        {promotion.merchant.address ? <InfoRow icon={MapPin} text={promotion.merchant.address} /> : null}
      </GlassSurface>

      {promotion.terms ? (
        <View className="gap-2">
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Condiciones de uso
          </Typography>
          <Typography tone="secondary" className="leading-6">
            {promotion.terms}
          </Typography>
        </View>
      ) : null}

      {/* Elegibilidad: si no cumple, los motivos que devuelve el backend, tal cual. */}
      {activeVoucher ? null : isCheckingEligibility ? (
        <View className="flex-row items-center gap-3">
          <ActivityIndicator color={colors.gold} />
          <Typography variant="caption" tone="secondary">
            Consultando si podés obtenerlo…
          </Typography>
        </View>
      ) : eligibilityError ? (
        <View className="gap-3">
          <Typography tone="danger">{eligibilityError}</Typography>
          <SecondaryButton title="Reintentar" onPress={retryEligibility} />
        </View>
      ) : eligibility && !eligibility.eligible ? (
        <View className="gap-2 rounded-2xl border border-danger/40 bg-danger/10 p-4">
          <View className="flex-row items-center gap-2">
            <CircleAlert size={18} color={colors.danger} />
            <Typography weight="semibold" tone="danger">
              Todavía no podés obtener este beneficio
            </Typography>
          </View>
          <Reasons reasons={eligibility.reasons} />
        </View>
      ) : eligibility?.eligible && !soldOut ? (
        <View className="flex-row items-center gap-2">
          <CircleCheck size={18} color={colors.gold} />
          <Typography variant="caption" tone="accent">
            Cumplís las condiciones: podés obtener tu cupón.
          </Typography>
        </View>
      ) : null}

      {issueProblem ? (
        <View className="gap-2 rounded-2xl border border-danger/40 bg-danger/10 p-4" accessibilityLiveRegion="polite">
          <Typography weight="semibold" tone="danger">
            {issueProblem.message}
          </Typography>
          {issueProblem.reasons.length > 0 ? <Reasons reasons={issueProblem.reasons} /> : null}
        </View>
      ) : null}

      {activeVoucher ? (
        <VIPButton
          title="Ver mi cupón"
          onPress={() => router.push({ pathname: '/voucher/[voucherId]', params: { voucherId: activeVoucher.id } })}
        />
      ) : (
        <VIPButton title="Obtener cupón" loading={isIssuing} disabled={!canIssue} onPress={() => void issue()} />
      )}
    </Screen>
  );
}
