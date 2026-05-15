import { useNavigate, Link } from 'react-router-dom'
import { useStore } from '@/lib/store'
import { formatPrice } from '@/lib/config'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Package, ArrowRight, ShoppingBag } from 'lucide-react'
import { useEffect } from 'react'

const STATUS_COLORS: Record<string, string> = {
  pendiente: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  procesando: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  enviado: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  entregado: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  cancelado: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

const STATUS_LABELS: Record<string, string> = {
  pendiente: 'Pendiente',
  procesando: 'Procesando',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

export default function OrdersPage() {
  const navigate = useNavigate()
  const { user, orders, fetchOrders } = useStore()

  useEffect(() => {
    if (!user) {
      navigate('/auth/login')
    } else {
      fetchOrders()
    }
  }, [user, navigate])

  if (!user) return null

  const userOrders = orders.filter((order) => order.userId === user.id)

  if (userOrders.length === 0) {
    return (
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 py-16">
        <Package className="size-16 text-muted-foreground" />
        <h1 className="mt-6 text-2xl font-bold">No tienes pedidos</h1>
        <p className="mt-2 text-muted-foreground">
          Cuando realices una compra, aparecerá aquí
        </p>
        <Link to="/" className="mt-8">
          <Button>
            <ShoppingBag className="mr-2 size-4" />
            Explorar Productos
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold">Mis Pedidos</h1>
      <p className="mt-2 text-muted-foreground">
        Historial de tus compras
      </p>

      <div className="mt-8 space-y-4">
        {userOrders.map((order) => (
          <Card key={order.id}>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-lg">Pedido #{order.id}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <Badge className={STATUS_COLORS[order.status]}>
                  {STATUS_LABELS[order.status]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    {order.items.length}{' '}
                    {order.items.length === 1 ? 'producto' : 'productos'}
                  </p>
                  <p className="text-lg font-semibold">
                    {formatPrice(order.total)}
                  </p>
                </div>
                <Link to={`/pedidos/${order.id}`}>
                  <Button variant="outline" size="sm">
                    Ver Detalles
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
