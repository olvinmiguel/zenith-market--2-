import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useStore } from '@/lib/store'
import { formatPrice } from '@/lib/config'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ArrowLeft, Minus, Plus, ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'

export default function ProductPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { products, addToCart } = useStore()
  const [quantity, setQuantity] = useState(1)

  const product = products.find((p) => p.id === id)

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold">Producto no encontrado</h1>
        <Button onClick={() => navigate('/')} className="mt-4">
          Volver al catálogo
        </Button>
      </div>
    )
  }

  const handleAddToCart = () => {
    addToCart(product, quantity)
    toast.success(`${quantity}x ${product.modelo} agregado al carrito`)
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link
        to="/"
        className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 size-4" />
        Volver al catálogo
      </Link>

      <div className={`grid gap-8 ${product.image ? 'lg:grid-cols-2' : 'max-w-2xl mx-auto'}`}>
        {product.image && (
          <div className="relative aspect-square overflow-hidden rounded-xl bg-muted flex items-center justify-center">
            <img
              src={product.image}
              alt={product.modelo}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <Badge className="w-fit">{product.marca}</Badge>
            <Badge variant="outline" className="w-fit">Código: {product.codigo}</Badge>
          </div>
          <h1 className="mt-4 text-3xl font-bold">{product.modelo}</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Calidad: <span className="font-medium text-foreground">{product.calidad}</span>
          </p>

          <div className="mt-6 flex items-center gap-4">
            <span className="text-4xl font-bold text-primary">
              {formatPrice(product.price)}
            </span>
            <Badge variant="outline" className="text-green-600">
              En Stock
            </Badge>
          </div>

          <Card className="mt-8">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <span className="font-medium">Cantidad</span>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    <Minus className="size-4" />
                  </Button>
                  <span className="w-12 text-center text-lg font-medium">
                    {quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(quantity + 1)}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end border-t pt-6">
                <div className="mr-auto">
                  <span className="text-sm text-muted-foreground">Total</span>
                  <p className="text-2xl font-bold">
                    {formatPrice(product.price * quantity)}
                  </p>
                </div>
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className="mr-2 size-5" />
                  Añadir al carrito
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <div className="mt-8 space-y-4 rounded-lg border bg-muted/50 p-4">
            <h3 className="font-semibold">Información del producto</h3>
            <div className="grid gap-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Referencia</span>
                    <span>{product.codigo}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Marca compatible</span>
                    <span>{product.marca}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Calidad garantizada</span>
                    <span>{product.calidad}</span>
                </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
