import { useEffect, useRef } from "react"
import { useQuery } from "@tanstack/react-query"
import toast from "react-hot-toast"
import { Bell } from "lucide-react"
import { getNotices } from "../services/supportApi"
import { statuses } from "../types/ticket"
import { useAuth } from "../../../auth/hooks/useAuth"

export function SupportAlerts() {
  const { user, activeOrganization } = useAuth()
  const org = activeOrganization?.id
  const seen = useRef(new Set<string>())
  const { data } = useQuery({
    queryKey: ["support-notices", user?.id, org],
    enabled: !!org && !!user,
    queryFn: ({ signal }) => getNotices(org!, signal),
    staleTime: Infinity,
  })
  useEffect(() => {
    const latest = data?.latest
    if (!latest?.owner_notice || seen.current.has(latest.owner_notice)) return
    seen.current.add(latest.owner_notice)
    toast("Soporte actualizó tu solicitud #" + latest.id + " · " + statuses[latest.status], {
      id: "support-notice", icon: <Bell size={20} />, duration: 6000,
    })
  }, [data])
  return data?.count ? <b className="owner-support-count" aria-live="polite">{data.count}</b> : null
}
