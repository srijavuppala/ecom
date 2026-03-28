import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

async function checkApiHealth() {
  const base = import.meta.env.VITE_API_URL || ""
  const res = await fetch(`${base}/api/v1/utils/health-check/`, {
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) throw new Error("API unhealthy")
  return true
}

export function ApiStatusBanner() {
  const { isError, isFetching, refetch } = useQuery({
    queryKey: ["api-health"],
    queryFn: checkApiHealth,
    retry: 2,
    retryDelay: 2000,
    staleTime: 30_000,
  })

  if (!isError) return null

  return (
    <div className="bg-yellow-50 dark:bg-yellow-950 border-b border-yellow-200 dark:border-yellow-800 px-4 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
          <AlertTriangle size={16} className="shrink-0" />
          <span className="text-sm font-medium">
            Backend API is not reachable. This is a demo UI — products and login require a deployed backend.
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 border-yellow-400 text-yellow-800 dark:text-yellow-200 hover:bg-yellow-100 dark:hover:bg-yellow-900"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw size={14} className={`mr-1 ${isFetching ? "animate-spin" : ""}`} />
          Retry
        </Button>
      </div>
    </div>
  )
}
