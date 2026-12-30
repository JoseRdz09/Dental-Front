import { Toaster } from "react-hot-toast";

export default function AppToaster({ toasterId }: { toasterId?: string }) {
  return (
    <Toaster
      toasterId={toasterId}
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          borderRadius: "10px",
          padding: "14px 16px",
          fontSize: "14px",
        },
        success: {
          duration: 3000,
        },
        error: {
          duration: 5000,
        },
      }}
    />
  );
}
