import { useStore } from '@/lib/store'
import { formatPrice } from '@/lib/config'
import { useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Package,
  ShoppingCart,
  Users,
  TrendingUp,
  DollarSign,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'

export default function AdminDashboard() {
  const { products, orders, users, fetchOrders, fetchProducts } = useStore()

  useEffect(() => {
    fetchOrders()
    fetchProducts()
  }, [])

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0)
  const pendingOrders = orders.filter((o) => o.status === 'pendiente').length
  const processingOrders = orders.filter((o) => o.status === 'procesando').length
  // Removed low stock check as 'stock' is not in Product type
  // const lowStockProducts = products.filter((p) => p.stock < 10).length

  const stats = [
    {
      title: 'Ingresos Totales',
      value: formatPrice(totalRevenue),
      icon: DollarSign,
      change: 'Desde el inicio',
      trend: 'neutral',
    },
    {
      title: 'Pedidos Totales',
      value: orders.length,
      icon: ShoppingCart,
      change: 'Pedidos registrados',
      trend: 'neutral',
    },
    {
      title: 'Productos',
      value: products.length,
      icon: Package,
      change: 'En el catálogo',
      trend: 'neutral',
    },
    {
      title: 'Usuarios',
      value: users.length,
      icon: Users,
      change: 'Usuarios registrados',
      trend: 'neutral',
    },
  ]

  const recentOrders = orders.slice(0, 5)

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Resumen general de tu tienda
        </p>
      </div>

      {/* Stats Grid */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p
                className={`flex items-center text-xs ${
                  stat.trend === 'up'
                    ? 'text-green-600'
                    : stat.trend === 'down'
                    ? 'text-red-600'
                    : 'text-muted-foreground'
                }`}
              >
                {stat.trend === 'up' && <ArrowUp className="mr-1 size-3" />}
                {stat.trend === 'down' && <ArrowDown className="mr-1 size-3" />}
                {stat.change}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions & Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pending Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="size-5" />
              Acciones Pendientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pendingOrders > 0 && (
                <div className="flex items-center justify-between rounded-lg bg-yellow-50 p-3 dark:bg-yellow-900/20">
                  <div>
                    <p className="font-medium text-yellow-800 dark:text-yellow-200">
                      Pedidos Pendientes
                    </p>
                    <p className="text-sm text-yellow-600 dark:text-yellow-300">
                      {pendingOrders} pedidos esperando confirmación
                    </p>
                  </div>
                  <ShoppingCart className="size-6 text-yellow-600 dark:text-yellow-400" />
                </div>
              )}
              {processingOrders > 0 && (
                <div className="flex items-center justify-between rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
                  <div>
                    <p className="font-medium text-blue-800 dark:text-blue-200">
                      En Procesamiento
                    </p>
                    <p className="text-sm text-blue-600 dark:text-blue-300">
                      {processingOrders} pedidos siendo preparados
                    </p>
                  </div>
                  <Package className="size-6 text-blue-600 dark:text-blue-400" />
                </div>
              )}
              {pendingOrders === 0 && processingOrders === 0 && (
                <p className="text-center text-muted-foreground">
                  ¡Todo está al día! No hay acciones pendientes.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader>
            <CardTitle>Pedidos Recientes</CardTitle>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="text-center text-muted-foreground">
                No hay pedidos recientes
              </p>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">#{order.id}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.userName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatPrice(order.total)}</p>
                      <p className="text-xs capitalize text-muted-foreground">
                        {order.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
