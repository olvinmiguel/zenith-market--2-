export interface Product {
  id: string
  codigo: string
  category: Category
  marca: Brand | string
  modelo: string
  calidad: string
  price: number
  costo?: number
  image?: string
  createdAt: string
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface User {
  id: string
  email: string
  name: string
  phone?: string
  shopName?: string
  cedula?: string
  address?: string
  role: 'user' | 'admin'
  avatarUrl?: string
}

export interface Order {
  id: string
  userId: string
  userName: string
  items: CartItem[]
  total: number
  status: 'pendiente' | 'procesando' | 'enviado' | 'entregado' | 'cancelado'
  createdAt: string
  shippingAddress: string
  paymentProof?: string
  paymentMethod?: string
  transferReference?: string
}

export const CATEGORIES = [
  'Pantalla',
  'Tapas',
  'Flex Pin',
  'Bateria',
] as const

export type Category = (typeof CATEGORIES)[number]

export const BRANDS = [
  'iPhone',
  'Samsung',
  'Xiaomi',
  'LG',
  'TCL',
  'ZTE',
  'Huawei',
  'Tecno',
  'Motorola',
] as const

export type Brand = (typeof BRANDS)[number]

export interface BankSettings {
  holder: string
  account: string
  accountType: 'Ahorros' | 'Corriente' | 'Tarjeta de Crédito'
  enabled: boolean
}

export interface StoreSettings {
  id: string
  popular: BankSettings
  reservas: BankSettings
  bhd: BankSettings
  updatedAt: string
}
