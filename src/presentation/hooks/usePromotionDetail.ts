import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { getPromotionEligibilityAction } from '@/core/actions/get-promotion-eligibility.action';
import { issueVoucherAction } from '@/core/actions/issue-voucher.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import type { PromotionEligibility } from '@/infrastructure/interfaces/promotions';
import type { PromotionEligibilityFailedDetails } from '@/infrastructure/interfaces/promotions-api';
import { issuedVouchersStorage } from '@/infrastructure/storage/issued-vouchers-storage';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { usePromotionsStore } from '@/presentation/store/usePromotionsStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

/** Por que no se pudo emitir: un titulo y, si el backend los manda, los motivos. */
export interface IssueProblem {
  message: string;
  reasons: string[];
}

function readReasons(details: unknown): string[] {
  const reasons = (details as PromotionEligibilityFailedDetails | null)?.reasons;
  return Array.isArray(reasons) ? reasons.filter((reason): reason is string => typeof reason === 'string') : [];
}

/** El mensaje se decide por `code`; los motivos de elegibilidad vienen del backend tal cual. */
function describeIssueError(error: unknown): IssueProblem {
  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case 'PROMOTION_ELIGIBILITY_FAILED':
        return { message: 'Todavía no cumplís las condiciones de este beneficio.', reasons: readReasons(error.details) };
      case 'PROMOTION_OUT_OF_STOCK':
        return { message: 'Se agotaron los cupones de este beneficio.', reasons: [] };
      case 'USER_EMISSION_LIMIT_REACHED':
        return { message: 'Ya usaste todos los cupones que te corresponden de este beneficio.', reasons: [] };
      case 'PROMOTION_OUTSIDE_VALIDITY_WINDOW':
        return { message: 'Este beneficio todavía no está vigente o ya terminó.', reasons: [] };
      case 'PROMOTION_EXPIRED':
        return { message: 'Este beneficio ya venció.', reasons: [] };
      case 'PROMOTION_NOT_FOUND':
        return { message: 'Este beneficio ya no está disponible.', reasons: [] };
    }
  }
  return { message: getApiErrorMessage(error, 'No pudimos generar tu cupón. Intentá de nuevo.'), reasons: [] };
}

/**
 * Detalle de un beneficio: elegibilidad consultada al backend, cupon vigente
 * si ya se emitio uno, y "Obtener cupon".
 */
export function usePromotionDetail(promotionId: string | undefined) {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const promotion = usePromotionsStore((state) => state.promotions.find((item) => item.id === promotionId) ?? null);
  const activeVoucher = usePromotionsStore(
    (state) =>
      state.vouchers.find((voucher) => voucher.promotionId === promotionId && voucher.expiresAt.getTime() > Date.now()) ??
      null,
  );
  const addVoucher = usePromotionsStore((state) => state.addVoucher);
  const [eligibility, setEligibility] = useState<PromotionEligibility | null>(null);
  const [isCheckingEligibility, setIsCheckingEligibility] = useState(true);
  const [eligibilityError, setEligibilityError] = useState<string | null>(null);
  const [isIssuing, setIsIssuing] = useState(false);
  const [issueProblem, setIssueProblem] = useState<IssueProblem | null>(null);

  const checkEligibility = useCallback(async () => {
    if (!promotionId) return;
    setIsCheckingEligibility(true);
    setEligibilityError(null);
    try {
      setEligibility(await getPromotionEligibilityAction(promotionId));
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleExpiredSession();
        return;
      }
      setEligibilityError(getApiErrorMessage(error, 'No pudimos consultar si podés obtener este beneficio.'));
    } finally {
      setIsCheckingEligibility(false);
    }
  }, [promotionId]);

  useEffect(() => {
    void checkEligibility();
  }, [checkEligibility]);

  const issue = async () => {
    if (!promotion || isIssuing) return;
    setIsIssuing(true);
    setIssueProblem(null);
    try {
      const voucher = await issueVoucherAction(promotion);
      addVoucher(voucher);
      if (userId) await issuedVouchersStorage.save(userId, voucher);
      router.push({ pathname: '/voucher/[voucherId]', params: { voucherId: voucher.id } });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleExpiredSession();
        return;
      }
      setIssueProblem(describeIssueError(error));
      // El estado cambio (por ejemplo, se agoto o ya no cumple): se vuelve a consultar.
      void checkEligibility();
    } finally {
      setIsIssuing(false);
    }
  };

  return {
    promotion,
    activeVoucher,
    eligibility,
    isCheckingEligibility,
    eligibilityError,
    retryEligibility: () => void checkEligibility(),
    issue,
    isIssuing,
    issueProblem,
  };
}
