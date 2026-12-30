import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { SubscriptionPaymentNotice } from "../types/subscriptionBilling";

const messages = {
  subscription: {
    paid: "Suscripción contratada correctamente. Tu plan ya está activo.",
    failed: "No se completó el pago de la contratación. Puedes intentarlo de nuevo.",
    action_required: "Confirma el pago con tu banco para activar tu suscripción.",
  },
  upgrade: {
    paid: "Pago confirmado. Tu nuevo plan ya está activo.",
    failed: "No se completó el pago de la mejora. Tu plan actual se conserva.",
    action_required: "Confirma el pago de la mejora con tu banco. Tu plan actual se conserva mientras tanto.",
  },
} as const;

interface Props {
  organizationId: number;
  userId: number;
  notice: SubscriptionPaymentNotice;
  visible: boolean;
}

export default function SubscriptionPaymentFeedback({ organizationId, userId, notice, visible }: Props) {
  const lastShown = useRef<string | null>(null);
  const storageKey = `dental:billing-payment:${userId}:${organizationId}`;
  const toastId = `${storageKey}:${notice.id}`;
  const message = messages[notice.operation][notice.status];

  useEffect(() => {
    if (!visible || lastShown.current === toastId) return;
    lastShown.current = toastId;
    try {
      if (sessionStorage.getItem(storageKey) === notice.id) return;
      sessionStorage.setItem(storageKey, notice.id);
    } catch {
      // The in-memory guard still prevents repeated notifications in this mount.
    }

    if (notice.status === "paid") toast.success(message, { id: toastId });
    else if (notice.status === "failed") toast.error(message, { id: toastId });
    else toast(message, { id: toastId });
  }, [message, notice.id, notice.status, storageKey, toastId, visible]);

  if (!visible) return null;
  const Icon = notice.status === "paid" ? CircleCheck : CircleAlert;
  return (
    <p className={`subscription-card__payment-feedback is-${notice.status}`} role="status">
      <Icon size={17} aria-hidden="true" /> {message}
    </p>
  );
}
