import { useStore } from '@/lib/store'
import { storeConfig, formatPrice } from '@/lib/config'
import type { CartItem as CartItemType } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Minus, Plus, Trash2, Smartphone } from 'lucide-react'

interface CartItemProps {
  item: CartItemType
  key?: string | number
}

export function CartItem({ item }: CartItemProps) {
  const { updateCartQuantity, removeFromCart } = useStore()

  return (
    <div className="flex gap-4 rounded-lg border bg-card p-4">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-md bg-muted">
        {item.product.image ? (
          <img
            src={item.product.image}
            alt={item.product.modelo}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Smartphone className="size-8 text-muted-foreground/40" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-xs">{item.product.codigo}</Badge>
            <Badge className="text-xs">{item.product.marca}</Badge>
          </div>
          <h3 className="font-medium text-sm">{item.product.modelo}</h3>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary" className="text-xs">{item.product.calidad}</Badge>
            {storeConfig.showPrices && (
              <span className="text-xs text-muted-foreground">
                {formatPrice(item.product.price)} c/u
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() =>
                updateCartQuantity(item.product.id, item.quantity - 1)
              }
            >
              <Minus className="size-4" />
            </Button>
            <span className="w-8 text-center font-medium">{item.quantity}</span>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() =>
                updateCartQuantity(item.product.id, item.quantity + 1)
              }
            >
              <Plus className="size-4" />
            </Button>
          </div>
          <div className="flex items-center gap-4">
            {storeConfig.showPrices && (
              <span className="font-semibold">
                {formatPrice(item.product.price * item.quantity)}
              </span>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => removeFromCart(item.product.id)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
