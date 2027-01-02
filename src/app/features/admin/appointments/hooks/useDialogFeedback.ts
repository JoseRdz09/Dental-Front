import { useEffect, useId } from "react";
import toast from "react-hot-toast";

// El diálogo nativo queda por encima del Toaster de la página.
export function useDialogFeedback() {
  const toasterId = useId();
  useEffect(() => () => toast.removeAll(toasterId), [toasterId]);

  function itemAdded(message: string) {
    toast(message, {
      toasterId,
      id: `item-${toasterId}`,
      duration: 2400,
      style: { borderLeft: "4px solid #1769aa", overflowWrap: "anywhere", pointerEvents: "none" },
    });
  }

  return { toasterId, itemAdded };
}
