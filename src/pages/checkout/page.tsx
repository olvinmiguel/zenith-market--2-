import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useStore } from '@/lib/store'
import { storeConfig, formatPrice } from '@/lib/config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Building2, Copy, CheckCircle2, Smartphone, Shield } from 'lucide-react'

const BANK_OPTIONS = [
  {
    id: 'popular',
    name: 'Banco Popular Dominicano',
    shortName: 'Popular',
    accountNumber: '123-456789-0',
    accountHolder: 'TechParts SRL',
    accountType: 'Corriente',
  },
  {
    id: 'banreservas',
    name: 'Banreservas',
    shortName: 'Banreservas',
    accountNumber: '987-654321-0',
    accountHolder: 'TechParts SRL',
    accountType: 'Ahorros',
  },
  {
    id: 'bhd',
    name: 'BHD León',
    shortName: 'BHD',
    accountNumber: '456-789012-3',
    accountHolder: 'TechParts SRL',
    accountType: 'Ahorros',
  },
]

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { cart, getCartTotal, createOrder, user, settings, fetchSettings } = useStore()
  const [loading, setLoading] = useState(false)
  const [address, setAddress] = useState('')
  const [selectedBank, setSelectedBank] = useState('')
  const [transferRef, setTransferRef] = useState('')
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null)
  const [paymentProofPreview, setPaymentProofPreview] = useState<string | null>(null)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  // Handle redirects in a single effect
  useEffect(() => {
    if (!user) {
      navigate('/auth/login?redirect=/checkout')
      return
    }
    if (cart.length === 0) {
      navigate('/carrito')
      return
    }
  }, [user, cart.length, navigate])

  const subtotal = getCartTotal()
  const shipping = subtotal > storeConfig.freeShippingThreshold ? 0 : 5.99
  const total = subtotal + shipping

  // Early return for loading states
  if (!user || cart.length === 0) {
    return null
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('El archivo es demasiado grande (máximo 5MB)')
        return
      }
      setPaymentProofFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPaymentProofPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const effectiveBankOptions = settings ? [
    {
      id: 'popular',
      name: 'Banco Popular Dominicano',
      shortName: 'Popular',
      accountNumber: settings.popular?.account || '',
      accountHolder: settings.popular?.holder || '',
      accountType: settings.popular?.accountType || 'Corriente',
      enabled: settings.popular?.enabled ?? false,
    },
    {
      id: 'banreservas',
      name: 'Banreservas',
      shortName: 'Reservas',
      accountNumber: settings.reservas?.account || '',
      accountHolder: settings.reservas?.holder || '',
      accountType: settings.reservas?.accountType || 'Ahorros',
      enabled: settings.reservas?.enabled ?? false,
    },
    {
      id: 'bhd',
      name: 'Banco BHD',
      shortName: 'BHD',
      accountNumber: settings.bhd?.account || '',
      accountHolder: settings.bhd?.holder || '',
      accountType: settings.bhd?.accountType || 'Ahorros',
      enabled: settings.bhd?.enabled ?? false,
    }
  ].filter(b => b.enabled) : BANK_OPTIONS

  const selectedBankData = effectiveBankOptions.find(b => b.id === selectedBank)

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    toast.success('Copiado al portapapeles')
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!address.trim()) {
      toast.error('Por favor, introduce una dirección de envío')
      return
    }

    if (!selectedBank) {
      toast.error('Por favor, selecciona un banco')
      return
    }

    if (!transferRef.trim()) {
      toast.error('Por favor, introduce el número de referencia de la transferencia')
      return
    }

    if (!paymentProofFile) {
      toast.error('Por favor, sube una foto o captura de tu comprobante de pago')
      return
    }

    setLoading(true)
    
    const order = await createOrder(
      address, 
      selectedBank, 
      transferRef, 
      paymentProofFile || undefined
    )
    if (order) {
      toast.success('¡Pedido registrado! Verificaremos tu pago pronto.')
      navigate(`/pedidos/${order.id}`)
    } else {
      toast.error('Error al procesar el pedido')
    }
    setLoading(false)
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold">Finalizar Compra</h1>
      <p className="mt-2 text-muted-foreground">
        Completa tu pedido mediante transferencia bancaria
      </p>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Shipping Information */}
          <Card>
            <CardHeader>
              <CardTitle>Información de Envío</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Nombre completo</Label>
                  <Input id="name" placeholder="Tu nombre" defaultValue={user.name} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="tu@email.com"
                    defaultValue={user.email}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Dirección de envío</Label>
                <Textarea
                  id="address"
                  placeholder="Calle, número, sector, ciudad, provincia..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  rows={3}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input id="phone" type="tel" placeholder="809-000-0000" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notas (opcional)</Label>
                  <Input id="notes" placeholder="Instrucciones especiales..." />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bank Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-5" />
                Método de Pago - Transferencia Bancaria
              </CardTitle>
              <CardDescription>
                Selecciona el banco de tu preferencia para realizar la transferencia
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <RadioGroup value={selectedBank} onValueChange={setSelectedBank}>
                <div className="grid gap-3 sm:grid-cols-3">
                  {effectiveBankOptions.length > 0 ? (
                    effectiveBankOptions.map((bank) => (
                      <Label
                        key={bank.id}
                        htmlFor={bank.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-all hover:border-primary ${
                          selectedBank === bank.id 
                            ? 'border-primary bg-primary/5 ring-1 ring-primary' 
                            : 'border-border'
                        }`}
                      >
                        <RadioGroupItem value={bank.id} id={bank.id} />
                        <div>
                          <p className="font-medium">{bank.shortName}</p>
                        </div>
                      </Label>
                    ))
                  ) : (
                    <div className="col-span-full py-4 text-center text-muted-foreground border rounded-lg border-dashed">
                      No hay bancos configurados para pagos. Por favor, contacta soporte.
                    </div>
                  )}
                </div>
              </RadioGroup>

              {/* Bank Account Details */}
              {selectedBankData && (
                <div className="rounded-lg border bg-muted/50 p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-5 text-primary" />
                    <h4 className="font-semibold">Datos para la transferencia - {selectedBankData.name}</h4>
                  </div>
                  
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Titular de la cuenta</p>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{selectedBankData.accountHolder}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => copyToClipboard(selectedBankData.accountHolder, 'holder')}
                        >
                          {copiedField === 'holder' ? (
                            <CheckCircle2 className="size-4 text-green-600" />
                          ) : (
                            <Copy className="size-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Tipo de Cuenta</p>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{selectedBankData.accountType}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1 sm:col-span-2">
                      <p className="text-sm text-muted-foreground">Número de cuenta</p>
                      <div className="flex items-center gap-2">
                        <p className="font-mono text-lg font-bold">{selectedBankData.accountNumber}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => copyToClipboard(selectedBankData.accountNumber, 'account')}
                        >
                          {copiedField === 'account' ? (
                            <CheckCircle2 className="size-4 text-green-600" />
                          ) : (
                            <Copy className="size-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <p className="text-sm text-muted-foreground">Monto a transferir</p>
                      <div className="flex items-center gap-2">
                        <p className="font-mono text-xl font-bold text-primary">{formatPrice(total)}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => copyToClipboard(total.toString(), 'amount')}
                        >
                          {copiedField === 'amount' ? (
                            <CheckCircle2 className="size-4 text-green-600" />
                          ) : (
                            <Copy className="size-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Transfer Reference Input */}
              <div className="space-y-4 pt-4 border-t">
                <div className="space-y-2">
                  <Label htmlFor="transfer-ref">Número de Referencia de la Transferencia</Label>
                  <Input
                    id="transfer-ref"
                    placeholder="Ingresa el número de confirmación de tu transferencia"
                    value={transferRef}
                    onChange={(e) => setTransferRef(e.target.value)}
                    required={!!selectedBank}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-proof">Comprobante de Pago (Imagen/Captura)</Label>
                  <div className="flex flex-col gap-4">
                    <Input
                      id="payment-proof"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="cursor-pointer"
                    />
                    {paymentProofPreview && (
                      <div className="relative mt-2 aspect-video w-full max-w-sm overflow-hidden rounded-lg border bg-muted">
                        <img
                          src={paymentProofPreview}
                          alt="Vista previa del comprobante"
                          className="h-full w-full object-contain"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute right-2 top-2 size-8"
                          onClick={() => {
                            setPaymentProofFile(null)
                            setPaymentProofPreview(null)
                          }}
                        >
                          <span className="sr-only">Eliminar</span>
                          ×
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Sube una foto o captura de pantalla de tu comprobante de transferencia
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-primary/10 p-3 text-sm">
                <Shield className="size-4 text-primary" />
                <span>Tu pedido será procesado una vez confirmemos la transferencia</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Resumen del Pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-60 space-y-3 overflow-auto">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex gap-3">
                    <div className="relative size-16 shrink-0 overflow-hidden rounded bg-muted">
                      {item.product.image ? (
                        <img
                          src={item.product.image}
                          alt={item.product.modelo}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Smartphone className="size-6 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 mb-1">
                        <Badge variant="outline" className="text-[10px]">{item.product.codigo}</Badge>
                        <Badge className="text-[10px]">{item.product.marca}</Badge>
                      </div>
                      <p className="line-clamp-1 text-sm font-medium">
                        {item.product.modelo}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Cant: {item.quantity}
                        {storeConfig.showPrices && ` x ${formatPrice(item.product.price)}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {storeConfig.showPrices && (
                <div className="space-y-2 border-t pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Envío</span>
                    <span>
                      {shipping === 0 ? (
                        <span className="text-green-600">Gratis</span>
                      ) : (
                        formatPrice(shipping)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2 text-lg font-bold">
                    <span>Total</span>
                    <span className="text-primary">{formatPrice(total)}</span>
                  </div>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full" 
                size="lg" 
                disabled={loading}
              >
                {loading ? 'Procesando...' : 'Confirmar Pedido'}
              </Button>
              
              <p className="text-xs text-center text-muted-foreground">
                Al confirmar, aceptas que has realizado la transferencia por el monto indicado
              </p>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}
