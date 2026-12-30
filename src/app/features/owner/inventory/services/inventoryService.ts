
import { isAxiosError } from "axios";
import { api as axios } from "../../../../../lib/axios";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export async function api<T = unknown>(
  endpoint: string,
  method: HttpMethod = "GET",
  body?: unknown
): Promise<T> {
  const path = endpoint.replace(/^\/+/, "");

  const response = await axios.request<T>({
    url: `/api/${path}`,
    method,
    data: body,
  });

  return response.data;
}

export function inventoryError(error: unknown, fallback: string) {
  if (isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    const data = error.response?.data;
    if (error.response?.status === 422 && data?.errors) {
      const validationMessage = Object.values(data.errors).flat()
        .find((message) => typeof message === "string" && message.trim());
      if (validationMessage) return validationMessage;
    }
    if (typeof data?.message === "string" && data.message.trim()) return data.message;
    return fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
