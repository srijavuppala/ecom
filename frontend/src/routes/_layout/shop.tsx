import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ShoppingCart, Star, Search, Filter } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { productsApi } from "@/lib/ecom-api"
import { useCart } from "@/hooks/useCart"

export const Route = createFileRoute("/_layout/shop")({
  component: Shop,
  head: () => ({ meta: [{ title: "Shop - MiniAmazon" }] }),
})

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={12}
          className={
            s <= Math.round(rating)
              ? "fill-yellow-400 text-yellow-400"
              : "text-muted-foreground"
          }
        />
      ))}
      <span className="text-xs text-muted-foreground ml-1">({rating.toFixed(1)})</span>
    </div>
  )
}

function ProductCard({ product }: { product: any }) {
  const { addToCart, isAdding } = useCart()

  return (
    <div className="group rounded-xl border bg-card overflow-hidden hover:shadow-lg transition-all duration-200">
      <Link to="/shop/$productId" params={{ productId: product.id }}>
        <div className="aspect-square overflow-hidden bg-muted">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-4xl">
              🛒
            </div>
          )}
        </div>
      </Link>
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <Link to="/shop/$productId" params={{ productId: product.id }}>
            <h3 className="font-semibold text-sm leading-tight hover:text-primary transition-colors line-clamp-2">
              {product.name}
            </h3>
          </Link>
          {product.category && (
            <Badge variant="secondary" className="shrink-0 text-xs">
              {product.category.name}
            </Badge>
          )}
        </div>
        <StarRating rating={product.rating} />
        <p className="text-xs text-muted-foreground line-clamp-2">
          {product.description}
        </p>
        <div className="flex items-center justify-between pt-2">
          <span className="text-xl font-bold">${Number(product.price).toFixed(2)}</span>
          <div className="flex flex-col items-end gap-1">
            <span className={`text-xs ${product.stock > 0 ? "text-green-600" : "text-red-500"}`}>
              {product.stock > 0 ? `${product.stock} left` : "Out of stock"}
            </span>
            <Button
              size="sm"
              disabled={product.stock === 0 || isAdding}
              onClick={() => addToCart({ product_id: product.id, quantity: 1 })}
            >
              <ShoppingCart size={14} className="mr-1" />
              Add
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ProductSkeleton() {
  return (
    <div className="rounded-xl border overflow-hidden">
      <Skeleton className="aspect-square w-full" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-8 w-full" />
      </div>
    </div>
  )
}

function Shop() {
  const [search, setSearch] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [categoryId, setCategoryId] = useState<string | undefined>()
  const [page, setPage] = useState(0)
  const limit = 12

  const { data: catData } = useQuery({
    queryKey: ["categories"],
    queryFn: productsApi.categories,
  })

  const { data, isLoading } = useQuery({
    queryKey: ["products", { search, categoryId, page }],
    queryFn: () =>
      productsApi.list({
        skip: page * limit,
        limit,
        search: search || undefined,
        category_id: categoryId,
      }),
  })

  const totalPages = Math.ceil((data?.count ?? 0) / limit)

  const handleSearch = () => {
    setSearch(searchInput)
    setPage(0)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Shop</h1>
          <p className="text-muted-foreground">
            {data?.count ?? 0} products available
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex gap-2 flex-1 min-w-64">
          <Input
            placeholder="Search products..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1"
          />
          <Button variant="outline" onClick={handleSearch}>
            <Search size={16} />
          </Button>
        </div>
        <Select
          value={categoryId ?? "all"}
          onValueChange={(v) => {
            setCategoryId(v === "all" ? undefined : v)
            setPage(0)
          }}
        >
          <SelectTrigger className="w-44">
            <Filter size={14} className="mr-2" />
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {catData?.data.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)
          : data?.data.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="flex items-center text-sm px-3 text-muted-foreground">
            {page + 1} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
