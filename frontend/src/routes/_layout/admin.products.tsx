import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { Plus, Pencil, Trash2, Package } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { productsApi, type Product } from "@/lib/ecom-api"
import useCustomToast from "@/hooks/useCustomToast"
import { isLoggedIn } from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/admin/products")({
  component: AdminProducts,
  beforeLoad: async () => {
    if (!isLoggedIn()) throw redirect({ to: "/login" })
  },
  head: () => ({ meta: [{ title: "Admin: Products - MiniAmazon" }] }),
})

const BLANK = {
  name: "",
  description: "",
  price: "",
  stock: "",
  image_url: "",
  category_id: "",
  is_active: true,
}

function ProductForm({
  initial,
  onClose,
  onSave,
}: {
  initial?: Product
  onClose: () => void
  onSave: (data: any) => void
}) {
  const [form, setForm] = useState({
    ...BLANK,
    ...(initial
      ? {
          name: initial.name,
          description: initial.description ?? "",
          price: String(initial.price),
          stock: String(initial.stock),
          image_url: initial.image_url ?? "",
          category_id: initial.category_id ?? "",
          is_active: initial.is_active,
        }
      : {}),
  })

  const { data: catData } = useQuery({
    queryKey: ["categories"],
    queryFn: productsApi.categories,
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      name: form.name,
      description: form.description || undefined,
      price: parseFloat(form.price),
      stock: parseInt(form.stock),
      image_url: form.image_url || undefined,
      category_id: form.category_id || undefined,
      is_active: form.is_active,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 space-y-1">
          <Label htmlFor="name">Product Name *</Label>
          <Input
            id="name"
            name="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="Wireless Headphones"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="price">Price *</Label>
          <Input
            id="price"
            name="price"
            type="number"
            step="0.01"
            min="0.01"
            required
            value={form.price}
            onChange={handleChange}
            placeholder="29.99"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="stock">Stock *</Label>
          <Input
            id="stock"
            name="stock"
            type="number"
            min="0"
            required
            value={form.stock}
            onChange={handleChange}
            placeholder="100"
          />
        </div>
        <div className="col-span-2 space-y-1">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            name="description"
            className="w-full rounded-lg border bg-background p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            rows={3}
            value={form.description}
            onChange={handleChange}
            placeholder="Product description..."
          />
        </div>
        <div className="col-span-2 space-y-1">
          <Label htmlFor="image_url">Image URL</Label>
          <Input
            id="image_url"
            name="image_url"
            value={form.image_url}
            onChange={handleChange}
            placeholder="https://..."
          />
        </div>
        <div className="col-span-2 space-y-1">
          <Label>Category</Label>
          <Select
            value={form.category_id || "none"}
            onValueChange={(v) =>
              setForm((f) => ({ ...f, category_id: v === "none" ? "" : v }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Category</SelectItem>
              {catData?.data.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-2 flex items-center gap-2">
          <input
            type="checkbox"
            id="is_active"
            checked={form.is_active}
            onChange={(e) =>
              setForm((f) => ({ ...f, is_active: e.target.checked }))
            }
            className="h-4 w-4"
          />
          <Label htmlFor="is_active">Active (visible to customers)</Label>
        </div>
      </div>

      <div className="flex gap-3 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">{initial ? "Update Product" : "Create Product"}</Button>
      </div>
    </form>
  )
}

function AdminProducts() {
  const qc = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const [editProduct, setEditProduct] = useState<Product | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [page, setPage] = useState(0)
  const limit = 15

  const { data, isLoading } = useQuery({
    queryKey: ["admin-products", page],
    queryFn: () => productsApi.list({ skip: page * limit, limit }),
  })

  const createMutation = useMutation({
    mutationFn: productsApi.create,
    onSuccess: () => {
      showSuccessToast("Product created!")
      setShowCreate(false)
      qc.invalidateQueries({ queryKey: ["admin-products"] })
      qc.invalidateQueries({ queryKey: ["products"] })
    },
    onError: (e: Error) => showErrorToast(e.message),
  })

  const updateMutation = useMutation({
    mutationFn: (data: any) => productsApi.update(editProduct!.id, data),
    onSuccess: () => {
      showSuccessToast("Product updated!")
      setEditProduct(null)
      qc.invalidateQueries({ queryKey: ["admin-products"] })
      qc.invalidateQueries({ queryKey: ["products"] })
    },
    onError: (e: Error) => showErrorToast(e.message),
  })

  const deleteMutation = useMutation({
    mutationFn: productsApi.delete,
    onSuccess: () => {
      showSuccessToast("Product deleted!")
      qc.invalidateQueries({ queryKey: ["admin-products"] })
      qc.invalidateQueries({ queryKey: ["products"] })
    },
    onError: (e: Error) => showErrorToast(e.message),
  })

  const totalPages = Math.ceil((data?.count ?? 0) / limit)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-muted-foreground">{data?.count ?? 0} total products</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus size={16} className="mr-2" />
          Add Product
        </Button>
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Product</DialogTitle>
          </DialogHeader>
          <ProductForm
            onClose={() => setShowCreate(false)}
            onSave={(d) => createMutation.mutate(d)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editProduct} onOpenChange={(o) => !o && setEditProduct(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          {editProduct && (
            <ProductForm
              initial={editProduct}
              onClose={() => setEditProduct(null)}
              onSave={(d) => updateMutation.mutate(d)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Table */}
      <div className="border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left p-3 font-semibold">Product</th>
              <th className="text-left p-3 font-semibold">Category</th>
              <th className="text-right p-3 font-semibold">Price</th>
              <th className="text-right p-3 font-semibold">Stock</th>
              <th className="text-center p-3 font-semibold">Status</th>
              <th className="text-right p-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-t">
                  <td className="p-3" colSpan={6}>
                    <Skeleton className="h-8 w-full" />
                  </td>
                </tr>
              ))}
            {data?.data.map((p) => (
              <tr key={p.id} className="border-t hover:bg-muted/30 transition-colors">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted shrink-0">
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package size={14} className="text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <span className="font-medium line-clamp-1 max-w-48">{p.name}</span>
                  </div>
                </td>
                <td className="p-3 text-muted-foreground">
                  {p.category?.name ?? "—"}
                </td>
                <td className="p-3 text-right font-semibold">
                  ${Number(p.price).toFixed(2)}
                </td>
                <td className="p-3 text-right">
                  <span className={p.stock === 0 ? "text-red-500 font-semibold" : ""}>
                    {p.stock}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <Badge
                    variant={p.is_active ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {p.is_active ? "Active" : "Draft"}
                  </Badge>
                </td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditProduct(p)}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm("Delete this product?"))
                          deleteMutation.mutate(p.id)
                      }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
