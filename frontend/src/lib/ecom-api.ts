import { OpenAPI } from "@/client"

const BASE = () => OpenAPI.BASE
const token = () => localStorage.getItem("access_token") || ""

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE()}/api/v1${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token()}`,
      ...options.headers,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || "Request failed")
  }
  return res.json() as Promise<T>
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Category {
  id: string
  name: string
  slug: string
  description?: string | null
}

export interface Product {
  id: string
  name: string
  description?: string | null
  price: number
  stock: number
  image_url?: string | null
  is_active: boolean
  rating: number
  num_reviews: number
  created_at?: string | null
  category_id?: string | null
  category?: Category | null
}

export interface ProductsPublic {
  data: Product[]
  count: number
}

export interface CartItemPublic {
  id: string
  quantity: number
  product_id: string
  product?: Product | null
}

export interface CartPublic {
  id: string
  items: CartItemPublic[]
}

export interface OrderItem {
  id: string
  quantity: number
  price: number
  product_id?: string | null
  product?: Product | null
}

export interface Order {
  id: string
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled"
  total_price: number
  shipping_address: string
  payment_method: string
  created_at?: string | null
  items: OrderItem[]
}

export interface OrdersPublic {
  data: Order[]
  count: number
}

export interface Review {
  id: string
  rating: number
  comment?: string | null
  created_at?: string | null
  product_id: string
  user_id: string
}

// ─── Products ────────────────────────────────────────────────────────────────

export const productsApi = {
  list: (params?: {
    skip?: number
    limit?: number
    search?: string
    category_id?: string
    min_price?: number
    max_price?: number
  }) => {
    const qs = new URLSearchParams()
    if (params?.skip !== undefined) qs.set("skip", String(params.skip))
    if (params?.limit !== undefined) qs.set("limit", String(params.limit))
    if (params?.search) qs.set("search", params.search)
    if (params?.category_id) qs.set("category_id", params.category_id)
    if (params?.min_price !== undefined) qs.set("min_price", String(params.min_price))
    if (params?.max_price !== undefined) qs.set("max_price", String(params.max_price))
    return apiFetch<ProductsPublic>(`/products/?${qs}`)
  },

  get: (id: string) => apiFetch<Product>(`/products/${id}`),

  create: (data: {
    name: string
    description?: string
    price: number
    stock: number
    image_url?: string
    category_id?: string
  }) =>
    apiFetch<Product>("/products/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (
    id: string,
    data: Partial<{
      name: string
      description: string
      price: number
      stock: number
      image_url: string
      is_active: boolean
      category_id: string
    }>
  ) =>
    apiFetch<Product>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiFetch<{ message: string }>(`/products/${id}`, { method: "DELETE" }),

  categories: () =>
    apiFetch<{ data: Category[]; count: number }>("/products/categories"),

  reviews: (productId: string) =>
    apiFetch<{ data: Review[]; count: number }>(
      `/products/${productId}/reviews`
    ),

  addReview: (
    productId: string,
    data: { rating: number; comment?: string; product_id: string }
  ) =>
    apiFetch<Review>(`/products/${productId}/reviews`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
}

// ─── Cart ────────────────────────────────────────────────────────────────────

export const cartApi = {
  get: () => apiFetch<CartPublic>("/cart/"),
  add: (product_id: string, quantity = 1) =>
    apiFetch<CartItemPublic>("/cart/items", {
      method: "POST",
      body: JSON.stringify({ product_id, quantity }),
    }),
  update: (item_id: string, quantity: number) =>
    apiFetch<CartItemPublic>(`/cart/items/${item_id}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    }),
  remove: (item_id: string) =>
    apiFetch<{ message: string }>(`/cart/items/${item_id}`, {
      method: "DELETE",
    }),
  clear: () => apiFetch<{ message: string }>("/cart/", { method: "DELETE" }),
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export const ordersApi = {
  place: (data: { shipping_address: string; payment_method?: string }) =>
    apiFetch<Order>("/orders/", {
      method: "POST",
      body: JSON.stringify({ payment_method: "mock_card", ...data }),
    }),
  list: (skip = 0, limit = 20) =>
    apiFetch<OrdersPublic>(`/orders/?skip=${skip}&limit=${limit}`),
  get: (id: string) => apiFetch<Order>(`/orders/${id}`),
  cancel: (id: string) =>
    apiFetch<{ message: string }>(`/orders/${id}`, { method: "DELETE" }),
  updateStatus: (id: string, status: Order["status"]) =>
    apiFetch<Order>(`/orders/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
}
