
import { isAxiosError } from "axios";

export const calculateAge = (
  date?: string | null
): string => {
  if (!date) return "No registrada";

  const [year, month, day] = date.split("-").map(Number);

  const now = new Date();

  const birthdayPending =
    now.getMonth() + 1 < month ||
    (now.getMonth() + 1 === month && now.getDate() < day);

  const years =
    now.getFullYear() - year - (birthdayPending ? 1 : 0);

  if (years >= 2) return `${years} años`;

  const months =
    (now.getFullYear() - year) * 12 +
    now.getMonth() +
    1 -
    month -
    (now.getDate() < day ? 1 : 0);

  return `${months} meses`;
};

export const getPrescriptionError = (
  error: unknown
): string => {
  if (isAxiosError<{
    message?: string;
    errors?: Record<string, string[]>;
  }>(error)) {
    const data = error.response?.data;

    if (data?.errors) {
      return Object.values(data.errors).flat().join(" ");
    }

    return (
      data?.message ||
      "No se pudo conectar con el servidor."
    );
  }

  return "Ocurrió un error inesperado.";
};
