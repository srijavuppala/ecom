import { ShoppingBag } from "lucide-react"

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t py-4 px-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-muted-foreground">
          <ShoppingBag size={14} />
          <span className="text-sm font-medium">ecom</span>
          <span className="text-sm">© {currentYear}</span>
        </div>
        <p className="text-xs text-muted-foreground">Fast. Simple. Yours.</p>
      </div>
    </footer>
  )
}
