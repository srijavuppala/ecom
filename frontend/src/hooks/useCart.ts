import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { cartApi } from "@/lib/ecom-api"
import { isLoggedIn } from "./useAuth"
import useCustomToast from "./useCustomToast"

export function useCart() {
  const qc = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  const cartQuery = useQuery({
    queryKey: ["cart"],
    queryFn: cartApi.get,
    enabled: isLoggedIn(),
  })

  const addMutation = useMutation({
    mutationFn: ({
      product_id,
      quantity,
    }: {
      product_id: string
      quantity?: number
    }) => cartApi.add(product_id, quantity),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cart"] })
      showSuccessToast("Added to cart!")
    },
    onError: (e: Error) => showErrorToast(e.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ item_id, quantity }: { item_id: string; quantity: number }) =>
      cartApi.update(item_id, quantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cart"] }),
    onError: (e: Error) => showErrorToast(e.message),
  })

  const removeMutation = useMutation({
    mutationFn: (item_id: string) => cartApi.remove(item_id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cart"] }),
    onError: (e: Error) => showErrorToast(e.message),
  })

  const clearMutation = useMutation({
    mutationFn: cartApi.clear,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cart"] }),
  })

  const itemCount =
    cartQuery.data?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0

  const total =
    cartQuery.data?.items.reduce(
      (sum, i) => sum + (i.product?.price ?? 0) * i.quantity,
      0
    ) ?? 0

  return {
    cart: cartQuery.data,
    isLoading: cartQuery.isLoading,
    itemCount,
    total,
    addToCart: addMutation.mutate,
    updateItem: updateMutation.mutate,
    removeItem: removeMutation.mutate,
    clearCart: clearMutation.mutate,
    isAdding: addMutation.isPending,
  }
}
