import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { CheckCircle, CreditCard, ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { ordersApi } from "@/lib/ecom-api"
import { useCart } from "@/hooks/useCart"
import useCustomToast from "@/hooks/useCustomToast"

export const Route = createFileRoute("/_layout/checkout")({
  component: CheckoutPage,
  head: () => ({ meta: [{ title: "Checkout - MiniAmazon" }] }),
})

function CheckoutPage() {
  const { cart, total, itemCount } = useCart()
  const { showErrorToast } = useCustomToast()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [ordered, setOrdered] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    cardNumber: "4111 1111 1111 1111",
    cardExpiry: "12/26",
    cardCvv: "123",
  })

  const orderMutation = useMutation({
    mutationFn: () =>
      ordersApi.place({
        shipping_address: `${form.fullName}, ${form.address}, ${form.city}, ${form.state} ${form.zip}`,
        payment_method: "mock_card",
      }),
    onSuccess: (order) => {
      setOrdered(true)
      setOrderId(order.id)
      qc.invalidateQueries({ queryKey: ["cart"] })
      qc.invalidateQueries({ queryKey: ["orders"] })
    },
    onError: (e: Error) => showErrorToast(e.message),
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const isFormValid =
    form.fullName && form.address && form.city && form.state && form.zip

  if (ordered) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-6 text-center">
        <CheckCircle size={72} className="text-green-500" />
        <div>
          <h1 className="text-3xl font-bold">Order Placed!</h1>
          <p className="text-muted-foreground mt-2">
            Thank you for your purchase. Your order is being processed.
          </p>
          {orderId && (
            <p className="text-sm text-muted-foreground mt-1">
              Order ID: <span className="font-mono font-semibold">{orderId.slice(0, 8)}...</span>
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <Link to="/orders">
            <Button>View My Orders</Button>
          </Link>
          <Link to="/shop">
            <Button variant="outline">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="text-center py-16 space-y-4">
        <p className="text-xl font-semibold">Your cart is empty</p>
        <Link to="/shop">
          <Button>Go Shopping</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link to="/cart" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} /> Back to Cart
      </Link>

      <h1 className="text-3xl font-bold">Checkout</h1>

      <div className="grid lg:grid-cols-5 gap-8">
        {/* Form */}
        <div className="lg:col-span-3 space-y-8">
          {/* Shipping */}
          <div className="border rounded-xl p-6 space-y-4 bg-card">
            <h2 className="text-lg font-semibold">Shipping Information</h2>
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    placeholder="John Doe"
                    value={form.fullName}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="john@example.com"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="address">Street Address</Label>
                <Input
                  id="address"
                  name="address"
                  placeholder="123 Main St"
                  value={form.address}
                  onChange={handleChange}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1 col-span-1">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    name="city"
                    placeholder="New York"
                    value={form.city}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    name="state"
                    placeholder="NY"
                    value={form.state}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input
                    id="zip"
                    name="zip"
                    placeholder="10001"
                    value={form.zip}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payment (Mock) */}
          <div className="border rounded-xl p-6 space-y-4 bg-card">
            <div className="flex items-center gap-2">
              <CreditCard size={18} />
              <h2 className="text-lg font-semibold">Payment (Mock)</h2>
              <span className="text-xs bg-yellow-100 text-yellow-800 rounded-full px-2 py-0.5 font-medium">
                Test Mode
              </span>
            </div>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="cardNumber">Card Number</Label>
                <Input
                  id="cardNumber"
                  name="cardNumber"
                  value={form.cardNumber}
                  onChange={handleChange}
                  className="font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="cardExpiry">Expiry</Label>
                  <Input
                    id="cardExpiry"
                    name="cardExpiry"
                    value={form.cardExpiry}
                    onChange={handleChange}
                    className="font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cardCvv">CVV</Label>
                  <Input
                    id="cardCvv"
                    name="cardCvv"
                    value={form.cardCvv}
                    onChange={handleChange}
                    className="font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-2">
          <div className="border rounded-xl p-6 sticky top-24 space-y-5 bg-card">
            <h2 className="text-xl font-bold">Order Summary</h2>

            <div className="space-y-3 max-h-60 overflow-y-auto">
              {cart.items.map((item) => (
                <div key={item.id} className="flex gap-3 items-center">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted shrink-0">
                    {item.product?.image_url ? (
                      <img
                        src={item.product.image_url}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">🛒</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium line-clamp-1">
                      {item.product?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Qty: {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    ${(Number(item.product?.price ?? 0) * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>${(total * 0.08).toFixed(2)}</span>
              </div>
            </div>

            <Separator />

            <div className="flex justify-between font-bold text-xl">
              <span>Total</span>
              <span>${(total * 1.08).toFixed(2)}</span>
            </div>

            <Button
              className="w-full"
              size="lg"
              disabled={!isFormValid || orderMutation.isPending}
              onClick={() => orderMutation.mutate()}
            >
              {orderMutation.isPending ? "Placing Order..." : `Place Order — $${(total * 1.08).toFixed(2)}`}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              This is a mock payment — no real charges will be made.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
