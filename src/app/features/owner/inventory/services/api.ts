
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
