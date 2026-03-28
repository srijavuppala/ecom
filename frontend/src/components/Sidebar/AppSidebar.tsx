import { Briefcase, Home, ShoppingCart, Package, ClipboardList, LayoutDashboard, Users } from "lucide-react"

import { SidebarAppearance } from "@/components/Common/Appearance"
import { Logo } from "@/components/Common/Logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import useAuth from "@/hooks/useAuth"
import { useCart } from "@/hooks/useCart"
import { type Item, Main } from "./Main"
import { User } from "./User"

const shopItems: Item[] = [
  { icon: Home, title: "Dashboard", path: "/" },
  { icon: ShoppingCart, title: "Shop", path: "/shop" },
  { icon: Package, title: "Cart", path: "/cart" },
  { icon: ClipboardList, title: "My Orders", path: "/orders" },
]

export function AppSidebar() {
  const { user: currentUser } = useAuth()
  const { itemCount } = useCart()

  const items = currentUser?.is_superuser
    ? [
        ...shopItems,
        { icon: LayoutDashboard, title: "Admin: Products", path: "/admin/products" },
        { icon: Users, title: "Admin: Users", path: "/admin" },
      ]
    : shopItems

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-4 py-6 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
        <Logo variant="responsive" />
      </SidebarHeader>
      <SidebarContent>
        <Main items={items} cartCount={itemCount} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarAppearance />
        <User user={currentUser} />
      </SidebarFooter>
    </Sidebar>
  )
}

export default AppSidebar
