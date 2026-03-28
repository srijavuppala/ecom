import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ShoppingCart, Package, ClipboardList, TrendingUp, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { productsApi } from "@/lib/ecom-api"
import { useCart } from "@/hooks/useCart"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
  head: () => ({
    meta: [{ title: "Dashboard - MiniAmazon" }],
  }),
})

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any
  label: string
  value: string | number
  color: string
}) {
  return (
    <div className="border rounded-xl p-5 bg-card flex items-center gap-4">
      <div className={`rounded-lg p-3 ${color}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  )
}

function Dashboard() {
  const { user: currentUser } = useAuth()
  const { itemCount, total } = useCart()

  const { data: productsData } = useQuery({
    queryKey: ["products", {}],
    queryFn: () => productsApi.list({ limit: 4 }),
  })

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-3xl font-bold">
          Welcome back, {currentUser?.full_name?.split(" ")[0] || "there"} 👋
        </h1>
        <p className="text-muted-foreground mt-1">
          Your mini-Amazon dashboard. Shop, manage orders, and more.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={ShoppingCart}
          label="Cart Items"
          value={itemCount}
          color="bg-blue-100 text-blue-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Cart Total"
          value={`$${total.toFixed(2)}`}
          color="bg-green-100 text-green-600"
        />
        <StatCard
          icon={Package}
          label="Products"
          value={productsData?.count ?? "—"}
          color="bg-purple-100 text-purple-600"
        />
        <StatCard
          icon={ClipboardList}
          label="Your Role"
          value={currentUser?.is_superuser ? "Admin" : "Customer"}
          color="bg-orange-100 text-orange-600"
        />
      </div>

      {/* Featured Products */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Featured Products</h2>
          <Link to="/shop">
            <Button variant="ghost" size="sm">
              View All <ArrowRight size={14} className="ml-1" />
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {productsData?.data.map((p) => (
            <Link
              key={p.id}
              to="/shop/$productId"
              params={{ productId: p.id }}
              className="group border rounded-xl overflow-hidden bg-card hover:shadow-md transition-all"
            >
              <div className="aspect-square overflow-hidden bg-muted">
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl">🛒</div>
                )}
              </div>
              <div className="p-3">
                <p className="text-sm font-semibold line-clamp-1">{p.name}</p>
                <p className="text-sm font-bold mt-1">${Number(p.price).toFixed(2)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link to="/shop">
          <Button size="lg">
            <ShoppingCart size={16} className="mr-2" />
            Browse Shop
          </Button>
        </Link>
        <Link to="/cart">
          <Button variant="outline" size="lg">
            <Package size={16} className="mr-2" />
            View Cart {itemCount > 0 && `(${itemCount})`}
          </Button>
        </Link>
        <Link to="/orders">
          <Button variant="outline" size="lg">
            <ClipboardList size={16} className="mr-2" />
            My Orders
          </Button>
        </Link>
      </div>
    </div>
  )
}
