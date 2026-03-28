import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Package, ChevronDown, ChevronUp, XCircle } from "lucide-react"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ordersApi, type Order } from "@/lib/ecom-api"
import useCustomToast from "@/hooks/useCustomToast"

export const Route = createFileRoute("/_layout/orders")({
  component: OrdersPage,
  head: () => ({ meta: [{ title: "My Orders - MiniAmazon" }] }),
})

const STATUS_COLORS: Record<Order["status"], string> = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
}

function OrderRow({ order }: { order: Order }) {
  const [expanded, setExpanded] = useState(false)
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const qc = useQueryClient()

  const cancelMutation = useMutation({
    mutationFn: () => ordersApi.cancel(order.id),
    onSuccess: () => {
      showSuccessToast("Order cancelled")
      qc.invalidateQueries({ queryKey: ["orders"] })
    },
    onError: (e: Error) => showErrorToast(e.message),
  })

  return (
    <div className="border rounded-xl overflow-hidden bg-card">
      <div
        className="flex items-center gap-4 p-4 cursor-pointer hover:bg-muted/50 transition-colors"
        onClick={() => setExpanded((e) => !e)}
      >
        <Package size={20} className="text-muted-foreground shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-mono text-sm font-medium">{order.id.slice(0, 8)}...</p>
          <p className="text-xs text-muted-foreground">
            {order.created_at ? new Date(order.created_at).toLocaleDateString() : ""}
            {" · "}
            {order.items.length} item{order.items.length !== 1 ? "s" : ""}
          </p>
        </div>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${STATUS_COLORS[order.status]}`}>
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </span>
        <span className="font-bold">${Number(order.total_price).toFixed(2)}</span>
        {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </div>

      {expanded && (
        <div className="border-t p-4 space-y-4">
          <div className="space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex gap-3 items-center">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted shrink-0">
                  {item.product?.image_url ? (
                    <img
                      src={item.product.image_url}
                      alt={item.product?.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl">📦</div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.product?.name ?? "Product"}</p>
                  <p className="text-xs text-muted-foreground">
                    ${Number(item.price).toFixed(2)} × {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  ${(Number(item.price) * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Ship to:</span> {order.shipping_address}
          </div>

          {["pending", "processing"].includes(order.status) && (
            <Button
              variant="outline"
              size="sm"
              className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
              onClick={(e) => {
                e.stopPropagation()
                cancelMutation.mutate()
              }}
              disabled={cancelMutation.isPending}
            >
              <XCircle size={14} className="mr-1" />
              Cancel Order
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: () => ordersApi.list(),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Orders</h1>
        <p className="text-muted-foreground">{data?.count ?? 0} orders total</p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && data?.data.length === 0 && (
        <div className="text-center py-16">
          <Package size={48} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-xl font-semibold">No orders yet</p>
          <p className="text-muted-foreground">Your order history will appear here.</p>
        </div>
      )}

      <div className="space-y-3">
        {data?.data.map((order) => (
          <OrderRow key={order.id} order={order} />
        ))}
      </div>
    </div>
  )
}
