import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { useCart } from "@/hooks/useCart"

export const Route = createFileRoute("/_layout/cart")({
  component: CartPage,
  head: () => ({ meta: [{ title: "Cart - MiniAmazon" }] }),
})

function CartPage() {
  const { cart, isLoading, itemCount, total, updateItem, removeItem } = useCart()
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Your Cart</h1>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <ShoppingCart size={64} className="text-muted-foreground" />
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="text-muted-foreground">Add some products to get started!</p>
        <Link to="/shop">
          <Button size="lg">
            Browse Products
            <ArrowRight size={16} className="ml-2" />
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      {/* Cart Items */}
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Your Cart</h1>
          <span className="text-muted-foreground">{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
        </div>

        {cart.items.map((item) => (
          <div
            key={item.id}
            className="flex gap-4 border rounded-xl p-4 bg-card"
          >
            {/* Product Image */}
            <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted shrink-0">
              {item.product?.image_url ? (
                <img
                  src={item.product.image_url}
                  alt={item.product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl">🛒</div>
              )}
            </div>

            {/* Details */}
            <div className="flex-1 min-w-0">
              <Link
                to="/shop/$productId"
                params={{ productId: item.product_id }}
                className="font-semibold hover:text-primary transition-colors line-clamp-1"
              >
                {item.product?.name ?? "Product"}
              </Link>
              <p className="text-sm text-muted-foreground mt-1">
                ${Number(item.product?.price ?? 0).toFixed(2)} each
              </p>
              <div className="flex items-center gap-3 mt-3">
                <div className="flex items-center border rounded-lg overflow-hidden">
                  <button
                    className="px-2 py-1 hover:bg-muted"
                    onClick={() =>
                      item.quantity > 1
                        ? updateItem({ item_id: item.id, quantity: item.quantity - 1 })
                        : removeItem(item.id)
                    }
                  >
                    <Minus size={14} />
                  </button>
                  <span className="px-3 py-1 text-sm font-semibold min-w-[2rem] text-center">
                    {item.quantity}
                  </span>
                  <button
                    className="px-2 py-1 hover:bg-muted"
                    onClick={() =>
                      updateItem({ item_id: item.id, quantity: item.quantity + 1 })
                    }
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  onClick={() => removeItem(item.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Line Total */}
            <div className="text-right shrink-0">
              <span className="font-bold text-lg">
                ${(Number(item.product?.price ?? 0) * item.quantity).toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Order Summary */}
      <div className="lg:col-span-1">
        <div className="border rounded-xl p-6 bg-card sticky top-24 space-y-5">
          <h2 className="text-xl font-bold">Order Summary</h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal ({itemCount} items)</span>
              <span>${total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="text-green-600">Free</span>
            </div>
          </div>

          <Separator />

          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <Button
            className="w-full"
            size="lg"
            onClick={() => navigate({ to: "/checkout" })}
          >
            Proceed to Checkout
            <ArrowRight size={16} className="ml-2" />
          </Button>

          <Link to="/shop" className="block text-center text-sm text-muted-foreground hover:text-foreground">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  )
}
