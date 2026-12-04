// import { useEffect, useRef, useState } from 'react';
// import { api } from '../../../../../lib/axios'; // tu cliente axios

// type Template = { id: number; name: string; category: string };

// type Props = {
//   clinicId: number;
//   patientId: number;
//   appointmentId?: number;
//   category?: string;               // follow_up, reminder, ...
//   classification?: string | null;  // clasificación del paciente
//   label?: string;
//   disabled?: boolean;
// };

// // Caché simple para no pedir las plantillas en cada fila de la tabla.
// const templatesCache = new Map<string, Promise<Template[]>>();

// function loadTemplates(clinicId: number, category?: string, classification?: string | null) {
//   const key = `${clinicId}|${category ?? ''}|${classification ?? ''}`;
//   if (!templatesCache.has(key)) {
//     const request = api
//       .get('/admin/whatsapp/templates', {
//         params: { clinic_id: clinicId, category, classification },
//       })
//       .then((r) => r.data.data as Template[])
//       .catch((e) => {
//         templatesCache.delete(key);
//         throw e;
//       });
//     templatesCache.set(key, request);
//   }
//   return templatesCache.get(key)!;
// }

// export function WhatsAppButton({
//   clinicId, patientId, appointmentId, category, classification,
//   label = 'WhatsApp', disabled,
// }: Props) {
//   const [open, setOpen] = useState(false);
//   const [templates, setTemplates] = useState<Template[] | null>(null);
//   const [busyId, setBusyId] = useState<number | null>(null);
//   const [error, setError] = useState<string | null>(null);
//   const ref = useRef<HTMLDivElement>(null);

//   // Cierra al hacer click fuera.
//   useEffect(() => {
//     if (!open) return;
//     const onClick = (e: MouseEvent) => {
//       if (!ref.current?.contains(e.target as Node)) setOpen(false);
//     };
//     document.addEventListener('mousedown', onClick);
//     return () => document.removeEventListener('mousedown', onClick);
//   }, [open]);

//   async function toggle() {
//     const next = !open;
//     setOpen(next);
//     setError(null);
//     if (next && !templates) {
//       try {
//         setTemplates(await loadTemplates(clinicId, category, classification));
//       } catch {
//         setError('No se pudieron cargar las plantillas.');
//       }
//     }
//   }

//   async function send(template: Template) {
//     setBusyId(template.id);
//     setError(null);

//     // Se abre la pestaña de inmediato (dentro del click) para que
//     // Safari/Chrome no bloqueen el popup tras la petición asíncrona.
//     const win = window.open('', '_blank');

//     try {
//       const { data } = await api.post('/admin/whatsapp/link', {
//         clinic_id: clinicId,
//         patient_id: patientId,
//         template_id: template.id,
//         appointment_id: appointmentId,
//       });

//       const url: string = data.data.url;
//       if (win) {
//         win.opener = null;
//         win.location.href = url;
//       } else {
//         window.open(url, '_blank', 'noopener');
//       }
//       setOpen(false);
//     } catch (e: any) {
//       win?.close();
//       setError(e?.response?.data?.message ?? 'No se pudo abrir WhatsApp.');
//     } finally {
//       setBusyId(null);
//     }
//   }

//   return (
//     <div ref={ref} className="relative inline-block">
//       <button
//         type="button"
//         disabled={disabled}
//         onClick={toggle}
//         className="inline-flex items-center gap-1 rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
//       >
//         {label}
//       </button>

//       {open && (
//         <div className="absolute right-0 z-20 mt-1 w-64 rounded-md border bg-white p-1 shadow-lg">
//           {error && <p className="px-3 py-2 text-xs text-red-600">{error}</p>}
//           {!templates && !error && <p className="px-3 py-2 text-xs text-gray-500">Cargando…</p>}
//           {templates?.length === 0 && (
//             <p className="px-3 py-2 text-xs text-gray-500">No hay plantillas disponibles.</p>
//           )}
//           {templates?.map((t) => (
//             <button
//               key={t.id}
//               type="button"
//               disabled={busyId !== null}
//               onClick={() => send(t)}
//               className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-gray-100 disabled:opacity-50"
//             >
//               {busyId === t.id ? 'Abriendo…' : t.name}
//             </button>
//           ))}
//         </div>
//       )}
//     </div>
//   );
// }