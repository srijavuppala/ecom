import { Link } from "@tanstack/react-router"
import { ShoppingBag } from "lucide-react"
import { cn } from "@/lib/utils"

interface LogoProps {
  variant?: "full" | "icon" | "responsive"
  className?: string
  asLink?: boolean
}

export function Logo({
  variant = "full",
  className,
  asLink = true,
}: LogoProps) {
  const icon = (
    <div className={cn("flex items-center justify-center rounded-lg bg-blue-600 text-white", variant === "icon" ? "size-8" : "size-7")}>
      <ShoppingBag size={variant === "icon" ? 18 : 16} />
    </div>
  )

  const content =
    variant === "icon" ? (
      icon
    ) : variant === "responsive" ? (
      <>
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
          {icon}
          <span className={cn("text-lg font-bold tracking-tight", className)}>ecom</span>
        </div>
        <div className="hidden group-data-[collapsible=icon]:flex items-center justify-center">
          {icon}
        </div>
      </>
    ) : (
      <div className="flex items-center gap-2">
        {icon}
        <span className={cn("text-lg font-bold tracking-tight", className)}>ecom</span>
      </div>
    )

  if (!asLink) return content

  return <Link to="/">{content}</Link>
}
