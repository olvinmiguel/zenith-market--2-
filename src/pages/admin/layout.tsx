import { useEffect } from 'react'
import { useNavigate, Link, useLocation, Outlet } from 'react-router-dom'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Settings,
  Store,
} from 'lucide-react'

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/productos', label: 'Productos', icon: Package },
  { href: '/admin/pedidos', label: 'Pedidos', icon: ShoppingCart },
  { href: '/admin/usuarios', label: 'Usuarios', icon: Users },
  { href: '/admin/configuracion', label: 'Configuración', icon: Settings },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const pathname = location.pathname
  const { user } = useStore()

  useEffect(() => {
    if (!user) {
      navigate('/auth/login')
    } else if (user.role !== 'admin') {
      navigate('/')
    }
  }, [user, navigate])

  if (!user || user.role !== 'admin') {
    return null
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r bg-sidebar md:block sticky top-0 h-[calc(100vh-4rem)]">
        <div className="flex h-full flex-col">
          <div className="border-b p-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-sidebar-foreground">
                Panel de Administración
              </h2>
              <p className="text-sm text-sidebar-foreground/70">{user.name}</p>
            </div>
            <Link 
              to="/" 
              className="flex items-center gap-2 rounded-md border px-2 py-1 bg-background text-foreground hover:bg-accent hover:text-accent-foreground transition-colors text-xs"
            >
              <Store className="size-3" />
              <span>Ver Tienda</span>
            </Link>
          </div>
          <nav className="flex-1 p-4">
            <ul className="space-y-1">
              {ADMIN_NAV.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/admin' && pathname.startsWith(item.href))
                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                      )}
                    >
                      <item.icon className="size-4" />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>
      </aside>

      {/* Mobile Nav */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:hidden">
        <nav className="flex justify-around py-2">
          {ADMIN_NAV.slice(0, 5).map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-md px-2 py-1 text-[10px] transition-colors',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <item.icon className="size-5" />
                {item.label}
              </Link>
            )
          })}
          <Link
            to="/"
            className="flex flex-col items-center gap-1 rounded-md px-2 py-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
          >
            <Store className="size-5" />
            Tienda
          </Link>
        </nav>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto pb-16 md:pb-0">
        <Outlet />
      </main>
    </div>
  )
}
