import React, { useState, useEffect } from 'react'
import { useStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Building2, Save, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { BankSettings } from '@/lib/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function AdminSettingsPage() {
  const { settings, fetchSettings, updateSettings } = useStore()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    popular: { holder: '', rnc: '', account: '', accountType: 'Corriente' as BankSettings['accountType'], enabled: true },
    reservas: { holder: '', rnc: '', account: '', accountType: 'Ahorros' as BankSettings['accountType'], enabled: true },
    bhd: { holder: '', rnc: '', account: '', accountType: 'Ahorros' as BankSettings['accountType'], enabled: true },
  })

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true)
      await fetchSettings()
      setLoading(false)
    }
    loadSettings()
  }, [fetchSettings])

  useEffect(() => {
    if (settings) {
      setFormData({
        popular: { 
          holder: settings.popular?.holder || '', 
          rnc: settings.popular?.rnc || '', 
          account: settings.popular?.account || '', 
          accountType: settings.popular?.accountType || 'Corriente',
          enabled: settings.popular?.enabled ?? true 
        },
        reservas: { 
          holder: settings.reservas?.holder || '', 
          rnc: settings.reservas?.rnc || '', 
          account: settings.reservas?.account || '', 
          accountType: settings.reservas?.accountType || 'Ahorros',
          enabled: settings.reservas?.enabled ?? true 
        },
        bhd: { 
          holder: settings.bhd?.holder || '', 
          rnc: settings.bhd?.rnc || '', 
          account: settings.bhd?.account || '', 
          accountType: settings.bhd?.accountType || 'Ahorros',
          enabled: settings.bhd?.enabled ?? true 
        },
      })
    }
  }, [settings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateSettings(formData)
    } finally {
      setSaving(false)
    }
  }

  const handleBankChange = (bank: 'popular' | 'reservas' | 'bhd', field: keyof BankSettings, value: any) => {
    setFormData(prev => ({
      ...prev,
      [bank]: {
        ...prev[bank],
        [field]: value
      }
    }))
  }

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Configuración</h1>
          <p className="text-muted-foreground">
            Gestiona la información de cuentas bancarias para pagos.
          </p>
        </div>
        <Button onClick={handleSubmit} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Guardando...
            </>
          ) : (
            <>
              <Save className="mr-2 size-4" />
              Guardar Todos los Cambios
            </>
          )}
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Banco Popular */}
        <BankFormCard 
          title="Banco Popular" 
          bank="popular" 
          data={formData.popular} 
          onChange={handleBankChange} 
        />

        {/* Banreservas */}
        <BankFormCard 
          title="Banreservas" 
          bank="reservas" 
          data={formData.reservas} 
          onChange={handleBankChange} 
        />

        {/* BHD */}
        <BankFormCard 
          title="Banco BHD" 
          bank="bhd" 
          data={formData.bhd} 
          onChange={handleBankChange} 
        />
      </div>
    </div>
  )
}

interface BankFormCardProps {
  title: string
  bank: 'popular' | 'reservas' | 'bhd'
  data: BankSettings
  onChange: (bank: 'popular' | 'reservas' | 'bhd', field: keyof BankSettings, value: any) => void
}

function BankFormCard({ title, bank, data, onChange }: BankFormCardProps) {
  return (
    <Card className={!data.enabled ? 'opacity-60' : ''}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="size-5 text-primary" />
            <CardTitle className="text-lg">{title}</CardTitle>
          </div>
          <Switch 
            checked={data.enabled} 
            onCheckedChange={(checked) => onChange(bank, 'enabled', checked)} 
          />
        </div>
        <CardDescription>
          Configuración para transferencias.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor={`${bank}-holder`}>Titular de la cuenta (Nombre)</Label>
          <Input
            id={`${bank}-holder`}
            value={data.holder}
            onChange={(e) => onChange(bank, 'holder', e.target.value)}
            disabled={!data.enabled}
            placeholder="Ej: TechParts SRL"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${bank}-type`}>Tipo de Cuenta</Label>
            <Select 
              value={data.accountType} 
              onValueChange={(value) => onChange(bank, 'accountType', value)}
              disabled={!data.enabled}
            >
              <SelectTrigger id={`${bank}-type`}>
                <SelectValue placeholder="Selecciona tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Ahorros">Ahorros</SelectItem>
                <SelectItem value="Corriente">Corriente</SelectItem>
                <SelectItem value="Tarjeta de Crédito">Tarjeta de Crédito</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${bank}-account`}>Número de cuenta</Label>
          <Input
            id={`${bank}-account`}
            value={data.account}
            onChange={(e) => onChange(bank, 'account', e.target.value)}
            disabled={!data.enabled}
            placeholder="Ej: 123-456789-0"
          />
        </div>
      </CardContent>
    </Card>
  )
}
