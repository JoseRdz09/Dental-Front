// import { api } from '../../../../../lib/axios';
// import type { Template } from '../types/WhatsAppTypes';

// const BASE = '/api/admin/whatsapp';

// // Caché simple para no pedir las plantillas en cada fila de la lista.
// const templatesCache = new Map<string, Promise<Template[]>>();

// // Llamar al cerrar sesión o cambiar de usuario para no reutilizar plantillas de otra clínica.
// export function clearWhatsAppTemplatesCache() {
//   templatesCache.clear();
// }

// export function loadTemplates(category?: string) {
//   const key = category ?? '';
//   if (!templatesCache.has(key)) {
//     const request = api
//       .get(`${BASE}/templates`, { params: { category } })
//       .then((r) => r.data.data as Template[])
//       .catch((e) => {
//         templatesCache.delete(key);
//         throw e;
//       });
//     templatesCache.set(key, request);
//   }
//   return templatesCache.get(key)!;
// }

// export async function createLink(
//   patientId: number,
//   appointmentId: number | undefined,
//   templateId: number,
// ): Promise<string> {
//   const { data } = await api.post(`${BASE}/link`, {
//     patient_id: patientId,
//     template_id: templateId,
//     appointment_id: appointmentId,
//   });
//   return data.data.url as string;
// }
