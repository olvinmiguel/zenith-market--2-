import { Link } from 'react-router-dom'
import { useStore } from '@/lib/store'
import { storeConfig, formatPrice } from '@/lib/config'
import { CartItem } from '@/components/cart-item'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ShoppingBag, ArrowRight, LogIn } from 'lucide-react'

export default function CartPage() {
  const { cart, getCartTotal, user } = useStore()

  const subtotal = getCartTotal()
  const shipping = subtotal > storeConfig.freeShippingThreshold ? 0 : 5.99
  const total = subtotal + shipping

  if (cart.length === 0) {
    return (
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 py-16">
        <ShoppingBag className="size-16 text-muted-foreground" />
        <h1 className="mt-6 text-2xl font-bold">Tu carrito está vacío</h1>
        <p className="mt-2 text-muted-foreground">
          Explora nuestro catálogo y encuentra productos increíbles
        </p>
        <Link to="/" className="mt-8">
          <Button>
            Ver Productos
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold">Carrito de Compras</h1>
      <p className="mt-2 text-muted-foreground">
        {cart.length} {cart.length === 1 ? 'producto' : 'productos'} en tu
        carrito
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {cart.map((item) => (
            <CartItem key={item.product.id} item={item} />
          ))}
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Resumen del Pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Productos</span>
                <span>{cart.reduce((sum, item) => sum + item.quantity, 0)} artículos</span>
              </div>
              {storeConfig.showPrices && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Envío</span>
                    <span>
                      {shipping === 0 ? (
                        <span className="text-green-600">Gratis</span>
                      ) : (
                        formatPrice(shipping)
                      )}
                    </span>
                  </div>
                  {subtotal < storeConfig.freeShippingThreshold && (
                    <p className="text-xs text-muted-foreground">
                      Añade {formatPrice(storeConfig.freeShippingThreshold - subtotal)} más para envío gratis
                    </p>
                  )}
                  <div className="border-t pt-4">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                  </div>
                </>
              )}
              
              {user ? (
                <Link to="/checkout" className="block">
                  <Button className="w-full" size="lg">
                    Proceder al Pedido
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
              ) : (
                <div className="space-y-3">
                  <Link to="/auth/login?redirect=/checkout" className="block">
                    <Button className="w-full" size="lg">
                      <LogIn className="mr-2 size-4" />
                      Iniciar Sesión para Continuar
                    </Button>
                  </Link>
                  <p className="text-xs text-center text-muted-foreground">
                    Debes iniciar sesión para proceder con tu pedido
                  </p>
                  <Link to="/auth/register?redirect=/checkout" className="block">
                    <Button variant="outline" className="w-full" size="sm">
                      ¿No tienes cuenta? Regístrate
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
