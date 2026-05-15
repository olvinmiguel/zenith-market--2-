import React from 'react'
import { useStore } from '@/lib/store'
import { storeConfig, formatPrice } from '@/lib/config'
import type { Product } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ShoppingCart, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'

interface ProductCardProps {
  product: Product
  key?: string | number
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore()

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    addToCart(product)
    toast.success(`${product.modelo} agregado al carrito`)
  }

  return (
    <Link to={`/productos/${product.id}`} className="block h-full">
      <Card className="group overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 h-full flex flex-col">
        {/* Product Image */}
        {product.image ? (
          <div className="relative aspect-square overflow-hidden bg-muted shrink-0">
            <img
              src={product.image}
              alt={product.modelo}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <Badge className="absolute top-2 right-2">{product.marca}</Badge>
          </div>
        ) : null}
        
        <CardContent className="p-4 flex flex-col flex-grow">
          {!product.image && (
            <div className="flex items-center justify-between mb-3">
              <Badge>{product.marca}</Badge>
              <Badge variant="outline" className="text-xs">{product.codigo}</Badge>
            </div>
          )}
          <div className="flex items-center gap-2 mb-2">
            {product.image && <Badge variant="outline" className="text-xs">{product.codigo}</Badge>}
            <Badge variant="secondary" className="text-xs">
              {product.calidad}
            </Badge>
          </div>
          <h3 className="text-sm font-semibold text-foreground line-clamp-2 min-h-[2.5rem]">
            {product.modelo}
          </h3>
          <div className="mt-auto pt-3 flex items-center justify-between">
            {storeConfig.showPrices && (
              <span className="text-lg font-bold text-primary">
                {formatPrice(product.price)}
              </span>
            )}
            <Button
              size="sm"
              onClick={handleAddToCart}
              className={!storeConfig.showPrices ? 'ml-auto' : ''}
            >
              <ShoppingCart className="size-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
