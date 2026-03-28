import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowLeft, ShoppingCart, Star, Package } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { productsApi } from "@/lib/ecom-api"
import { useCart } from "@/hooks/useCart"
import useCustomToast from "@/hooks/useCustomToast"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/shop/$productId")({
  component: ProductDetail,
  head: () => ({ meta: [{ title: "Product - MiniAmazon" }] }),
})

function StarRating({ rating, interactive = false, onRate }: { rating: number; interactive?: boolean; onRate?: (r: number) => void }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={interactive ? 20 : 14}
          className={`${
            s <= (hover || Math.round(rating))
              ? "fill-yellow-400 text-yellow-400"
              : "text-muted-foreground"
          } ${interactive ? "cursor-pointer" : ""}`}
          onMouseEnter={() => interactive && setHover(s)}
          onMouseLeave={() => interactive && setHover(0)}
          onClick={() => interactive && onRate?.(s)}
        />
      ))}
    </div>
  )
}

function ProductDetail() {
  const { productId } = Route.useParams()
  const { addToCart, isAdding } = useCart()
  const { user } = useAuth()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const qc = useQueryClient()
  const [qty, setQty] = useState(1)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState("")

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => productsApi.get(productId),
  })

  const { data: reviewData } = useQuery({
    queryKey: ["reviews", productId],
    queryFn: () => productsApi.reviews(productId),
    enabled: !!productId,
  })

  const reviewMutation = useMutation({
    mutationFn: () =>
      productsApi.addReview(productId, {
        rating: reviewRating,
        comment: reviewComment,
        product_id: productId,
      }),
    onSuccess: () => {
      showSuccessToast("Review submitted!")
      setReviewComment("")
      qc.invalidateQueries({ queryKey: ["reviews", productId] })
      qc.invalidateQueries({ queryKey: ["product", productId] })
      qc.invalidateQueries({ queryKey: ["products"] })
    },
    onError: (e: Error) => showErrorToast(e.message),
  })

  if (isLoading) {
    return (
      <div className="grid md:grid-cols-2 gap-8">
        <Skeleton className="aspect-square rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-10 w-40" />
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Product not found.</p>
        <Link to="/shop">
          <Button className="mt-4">Back to Shop</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-10">
      <Link to="/shop" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} /> Back to Shop
      </Link>

      <div className="grid md:grid-cols-2 gap-10">
        {/* Image */}
        <div className="rounded-xl overflow-hidden bg-muted aspect-square">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-6xl">🛒</div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-5">
          {product.category && (
            <Badge variant="secondary">{product.category.name}</Badge>
          )}
          <h1 className="text-3xl font-bold">{product.name}</h1>

          <div className="flex items-center gap-3">
            <StarRating rating={product.rating} />
            <span className="text-sm text-muted-foreground">
              {product.num_reviews} review{product.num_reviews !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="text-4xl font-bold">${Number(product.price).toFixed(2)}</div>

          <p className="text-muted-foreground leading-relaxed">{product.description}</p>

          <div className="flex items-center gap-2">
            <Package size={16} className={product.stock > 0 ? "text-green-500" : "text-red-500"} />
            <span className={`text-sm font-medium ${product.stock > 0 ? "text-green-600" : "text-red-500"}`}>
              {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
            </span>
          </div>

          <Separator />

          {/* Quantity + Add to Cart */}
          <div className="flex items-center gap-4">
            <div className="flex items-center border rounded-lg overflow-hidden">
              <button
                className="px-3 py-2 hover:bg-muted text-lg font-bold"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="px-4 py-2 min-w-[3rem] text-center font-semibold">{qty}</span>
              <button
                className="px-3 py-2 hover:bg-muted text-lg font-bold"
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
              >
                +
              </button>
            </div>
            <Button
              size="lg"
              disabled={product.stock === 0 || isAdding}
              onClick={() => addToCart({ product_id: product.id, quantity: qty })}
              className="flex-1"
            >
              <ShoppingCart size={18} className="mr-2" />
              Add to Cart
            </Button>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Reviews</h2>

        {/* Add Review */}
        {user && (
          <div className="border rounded-xl p-5 space-y-4 bg-muted/30">
            <h3 className="font-semibold">Write a Review</h3>
            <div className="flex items-center gap-2">
              <span className="text-sm">Rating:</span>
              <StarRating rating={reviewRating} interactive onRate={setReviewRating} />
            </div>
            <textarea
              className="w-full rounded-lg border bg-background p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              rows={3}
              placeholder="Share your thoughts about this product..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />
            <Button
              size="sm"
              onClick={() => reviewMutation.mutate()}
              disabled={reviewMutation.isPending}
            >
              Submit Review
            </Button>
          </div>
        )}

        {/* Review List */}
        <div className="space-y-4">
          {reviewData?.data.length === 0 && (
            <p className="text-muted-foreground text-sm">
              No reviews yet. Be the first!
            </p>
          )}
          {reviewData?.data.map((r) => (
            <div key={r.id} className="border rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <StarRating rating={r.rating} />
                <span className="text-xs text-muted-foreground">
                  {r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}
                </span>
              </div>
              {r.comment && <p className="text-sm">{r.comment}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
