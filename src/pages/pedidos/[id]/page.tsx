import { useParams, useNavigate, Link } from 'react-router-dom'
import { useStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowLeft, MapPin, Package, Smartphone, Image as ImageIcon, FileText } from 'lucide-react'
import { useEffect } from 'react'
import { formatPrice } from '@/lib/config'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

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

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, orders } = useStore()

  useEffect(() => {
    if (!user) {
      navigate('/auth/login')
    }
  }, [user, navigate])

  if (!user) return null

  const order = orders.find((o) => o.id === id)

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold">Pedido no encontrado</h1>
        <Button onClick={() => navigate('/pedidos')} className="mt-4">
          Volver a mis pedidos
        </Button>
      </div>
    )
  }

  // Check if user has access to this order
  if (order.userId !== user.id && user.role !== 'admin') {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold">Acceso denegado</h1>
        <Button onClick={() => navigate('/')} className="mt-4">
          Volver al inicio
        </Button>
      </div>
    )
  }

  const exportToPDF = () => {
    const doc = new jsPDF()
    
    // Header
    doc.setFontSize(18)
    doc.text(`Detalle del Pedido #${order.id}`, 14, 20)
    
    doc.setFontSize(10)
    doc.text(`Cliente: ${order.userName}`, 14, 30)
    doc.text(`Fecha: ${new Date(order.createdAt).toLocaleDateString('es-ES')}`, 14, 35)
    doc.text(`Dirección: ${order.shippingAddress}`, 14, 40)
    
    // Items table
    const tableData = order.items.map(item => [
      item.product.modelo,
      item.product.codigo,
      item.quantity.toString(),
      formatPrice(item.product.price),
      formatPrice(item.product.price * item.quantity)
    ])
    
    autoTable(doc, {
      startY: 50,
      head: [['Producto', 'Código', 'Cantidad', 'Precio Unit.', 'Subtotal']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [79, 70, 229] }, // Indigo-600
    })
    
    // Total
    const finalY = (doc as any).lastAutoTable.finalY || 150
    doc.setFontSize(12)
    doc.text(`TOTAL: ${formatPrice(order.total)}`, 14, finalY + 10)
    
    doc.save(`pedido-${order.id}.pdf`)
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/pedidos"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-2 size-4" />
          Volver a mis pedidos
        </Link>
        {user.role === 'admin' && (
          <Button variant="outline" size="sm" onClick={exportToPDF} className="gap-2">
            <FileText className="size-4" />
            Descargar PDF
          </Button>
        )}
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pedido #{order.id}</h1>
          <p className="mt-1 text-muted-foreground">
            Realizado el{' '}
            {new Date(order.createdAt).toLocaleDateString('es-ES', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
        <Badge className={`text-sm ${STATUS_COLORS[order.status]}`}>
          {STATUS_LABELS[order.status]}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="size-5" />
                Productos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex gap-4 border-b pb-4 last:border-0 last:pb-0"
                  >
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-muted flex items-center justify-center">
                      {item.product.image ? (
                        <img
                          src={item.product.image}
                          alt={item.product.modelo}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Smartphone className="size-10 text-muted-foreground/30" />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-[10px]">{item.product.codigo}</Badge>
                          <Badge className="text-[10px]">{item.product.marca}</Badge>
                        </div>
                        <h3 className="font-medium">{item.product.modelo}</h3>
                        <p className="text-xs text-muted-foreground">
                          Calidad: {item.product.calidad}
                        </p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          Cantidad: {item.quantity}
                        </span>
                        <span className="font-semibold">
                          {formatPrice(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="size-5" />
                Dirección de Envío / Retiro
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{order.shippingAddress}</p>
            </CardContent>
          </Card>

          {order.paymentProof && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="size-5" />
                  Comprobante de Pago
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-hidden rounded-lg border bg-muted">
                  <img
                    src={order.paymentProof}
                    alt="Comprobante de pago"
                    className="max-h-[500px] w-full object-contain"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <Button variant="outline" size="sm" asChild>
                    <a href={order.paymentProof} target="_blank" rel="noopener noreferrer">
                      Abrir en nueva pestaña
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Resumen del Pago</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total de productos</span>
                <span>{formatPrice(order.total)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Impuestos / Otros</span>
                <span>RD$0</span>
              </div>
              <div className="flex justify-between border-t pt-3 text-xl font-bold">
                <span>Total</span>
                <span className="text-primary">{formatPrice(order.total)}</span>
              </div>
              <p className="mt-4 text-xs text-center text-muted-foreground">
                Pagado mediante transferencia / efectivo al recibir
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
