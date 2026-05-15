'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { toast } from 'sonner'
import type { Product, CartItem, User, Order, StoreSettings } from './types'
import { supabase, isSupabaseConfigured } from './supabase'

// Battery products from catalog
const INITIAL_PRODUCTS: Product[] = []

// Sample orders
const INITIAL_ORDERS: Order[] = []

interface StoreState {
  // Auth
  user: User | null
  users: User[]
  fetchUsers: () => Promise<void>
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (email: string, password: string, name: string, phone: string, shopName: string, cedula: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  checkSession: () => Promise<void>
  updateProfile: (data: { name?: string; phone?: string; shopName?: string; cedula?: string; address?: string }, avatarFile?: File) => Promise<void>
  updatePassword: (password: string) => Promise<void>

  // Products
  products: Product[]
  fetchProducts: () => Promise<void>
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Promise<void>
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>
  deleteProduct: (id: string) => Promise<void>

  // Cart
  cart: CartItem[]
  addToCart: (product: Product, quantity?: number) => void
  removeFromCart: (productId: string) => void
  updateCartQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  getCartTotal: () => number

  // Orders
  orders: Order[]
  fetchOrders: () => Promise<void>
  createOrder: (shippingAddress: string, paymentMethod: string, transferRef: string, paymentProofFile?: File) => Promise<Order | null>
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>

  // Settings
  settings: StoreSettings | null
  fetchSettings: () => Promise<void>
  updateSettings: (settings: Partial<StoreSettings>) => Promise<void>
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      users: [],

      login: async (email, password) => {
        if (!isSupabaseConfigured) {
          return { success: false, error: 'Supabase no está configurado. Por favor, añade las variables de entorno.' }
        }
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          })

          if (error) throw error

          if (data.user) {
            // Fetch profile for role and other info
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', data.user.id)
              .single()

            if (profileError && profileError.code !== 'PGRST116') {
              console.error('Error fetching profile:', profileError)
            }

            const userData: User = {
              id: data.user.id,
              email: data.user.email || '',
              name: profile?.full_name || data.user.user_metadata?.name || 'Usuario',
              phone: profile?.phone || data.user.user_metadata?.phone,
              shopName: profile?.shop_name || data.user.user_metadata?.shopName,
              cedula: profile?.cedula || data.user.user_metadata?.cedula,
              avatarUrl: profile?.avatar_url,
              role: profile?.role || (data.user.email === 'olvinpao006@gmail.com' || data.user.email === 'admin@tienda.com' ? 'admin' : 'user'),
            }

            set({ user: userData })
            return { success: true }
          }
          return { success: false, error: 'No user data' }
        } catch (error: any) {
          console.error('Login error:', error)
          return { success: false, error: error.message }
        }
      },

      register: async (email, password, name, phone, shopName, cedula) => {
        if (!isSupabaseConfigured) {
          return { success: false, error: 'Supabase no está configurado. Por favor, añade las variables de entorno.' }
        }
        try {
          // 1. Sign up user
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                name,
                phone,
                shopName,
                cedula,
              },
            },
          })

          if (error) throw error

          if (data.user) {
            // 2. Create profile in 'profiles' table
            const { error: profileError } = await supabase.from('profiles').insert([
              {
                id: data.user.id,
                full_name: name,
                email,
                phone,
                shop_name: shopName,
                cedula,
                role: 'user', // Default role
              },
            ])

            if (profileError) {
              console.error('Error creating profile:', profileError)
              // We don't throw here to avoid blocking registration if profile table isn't ready
              // But in production you definitely should have it ready.
            }

            const userData: User = {
              id: data.user.id,
              email: data.user.email || '',
              name,
              phone,
              shopName,
              cedula,
              role: 'user',
            }

            set({ user: userData })
            return { success: true }
          }
          return { success: false, error: 'No user data returned' }
        } catch (error: any) {
          console.error('Registration error:', error)
          return { success: false, error: error.message }
        }
      },

      logout: async () => {
        if (!isSupabaseConfigured) {
          set({ user: null })
          return
        }
        await supabase.auth.signOut()
        set({ user: null })
      },

      checkSession: async () => {
        if (!isSupabaseConfigured) return
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()

          const userData: User = {
            id: session.user.id,
            email: session.user.email || '',
            name: profile?.full_name || session.user.user_metadata?.name || 'Usuario',
            phone: profile?.phone || session.user.user_metadata?.phone,
            shopName: profile?.shop_name || session.user.user_metadata?.shopName,
            cedula: profile?.cedula || session.user.user_metadata?.cedula,
            avatarUrl: profile?.avatar_url,
            role: profile?.role || (session.user.email === 'olvinpao006@gmail.com' || session.user.email === 'admin@tienda.com' ? 'admin' : 'user'),
          }
          set({ user: userData })
        } else {
          set({ user: null })
        }
      },

      updateProfile: async (profileData, avatarFile) => {
        const { user } = get()
        if (!user) return
        try {
          const payload: any = {}
          if (profileData.name) payload.full_name = profileData.name
          if (profileData.phone) payload.phone = profileData.phone
          if (profileData.shopName) payload.shop_name = profileData.shopName
          if (profileData.cedula) payload.cedula = profileData.cedula
          if (profileData.address) payload.address = profileData.address

          if (avatarFile) {
            const fileExt = avatarFile.name.split('.').pop()
            const fileName = `${user.id}-${Date.now()}.${fileExt}`
            const filePath = `avatars/${fileName}`

            const { error: uploadError } = await supabase.storage
              .from('avatars')
              .upload(filePath, avatarFile)

            if (uploadError) throw uploadError

            const { data: { publicUrl } } = supabase.storage
              .from('avatars')
              .getPublicUrl(filePath)
            
            payload.avatar_url = publicUrl
          }

          const { data, error } = await supabase
            .from('profiles')
            .update(payload)
            .eq('id', user.id)
            .select()
            .single()

          if (error) throw error

          if (data) {
            set((state) => ({
              user: state.user ? {
                ...state.user,
                name: data.full_name || state.user.name,
                phone: data.phone || state.user.phone,
                shopName: data.shop_name || state.user.shopName,
                cedula: data.cedula || state.user.cedula,
                address: data.address || state.user.address,
                avatarUrl: data.avatar_url || state.user.avatarUrl,
              } : null
            }))
            toast.success('Perfil actualizado correctamente')
          }
        } catch (error) {
          console.error('Error updating profile:', error)
          toast.error('Error al actualizar el perfil')
        }
      },

      updatePassword: async (password) => {
        try {
          const { error } = await supabase.auth.updateUser({ password })
          if (error) throw error
          toast.success('Contraseña actualizada correctamente')
        } catch (error) {
          console.error('Error updating password:', error)
          toast.error('Error al actualizar la contraseña')
          throw error
        }
      },

      fetchUsers: async () => {
        const { user } = get()
        if (!user || user.role !== 'admin') return

        try {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('updated_at', { ascending: false })

          if (error) throw error

          if (data) {
            const formattedUsers: User[] = data.map((profile: any) => ({
              id: profile.id,
              email: profile.email || '',
              name: profile.full_name || 'Usuario',
              phone: profile.phone,
              shopName: profile.shop_name,
              cedula: profile.cedula,
              avatarUrl: profile.avatar_url,
              role: profile.role || 'user',
            }))
            set({ users: formattedUsers })
          }
        } catch (error) {
          console.error('Error fetching users:', error)
          toast.error('Error al cargar usuarios desde la base de datos')
        }
      },

      // Products
      products: INITIAL_PRODUCTS,

      fetchProducts: async () => {
        try {
          let allProducts: any[] = []
          let from = 0
          let to = 999
          let hasMore = true

          while (hasMore) {
            const { data, error } = await supabase
              .from('products')
              .select('*')
              .order('created_at', { ascending: false })
              .range(from, to)
            
            if (error) throw error
            
            if (data && data.length > 0) {
              allProducts = [...allProducts, ...data]
              if (data.length < 1000) {
                hasMore = false
              } else {
                from += 1000
                to += 1000
              }
            } else {
              hasMore = false
            }
          }

          set({ products: allProducts.map((p: any) => ({
            ...p,
            createdAt: p.created_at,
          })) as Product[] })
        } catch (error) {
          console.error('Error fetching products:', error)
        }
      },

      addProduct: async (productData) => {
        try {
          const { data, error } = await supabase
            .from('products')
            .insert([productData])
            .select()
            .single()
          
          if (error) throw error
          if (data) {
            const newProduct = { ...data, createdAt: data.created_at } as Product
            set((state) => ({ products: [newProduct, ...state.products] }))
          }
        } catch (error) {
          console.error('Error adding product:', error)
          toast.error('Error al guardar en la base de datos')
        }
      },

      updateProduct: async (id, productData) => {
        try {
          const { data, error } = await supabase
            .from('products')
            .update(productData)
            .eq('id', id)
            .select()
            .single()
          
          if (error) throw error
          if (data) {
            const updatedProduct = { ...data, createdAt: data.created_at } as Product
            set((state) => ({
              products: state.products.map((p) =>
                p.id === id ? updatedProduct : p
              ),
            }))
          }
        } catch (error) {
          console.error('Error updating product:', error)
          toast.error('Error al actualizar en la base de datos')
        }
      },

      deleteProduct: async (id) => {
        try {
          const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id)
          
          if (error) throw error
          set((state) => ({
            products: state.products.filter((p) => p.id !== id),
          }))
        } catch (error) {
          console.error('Error deleting product:', error)
          toast.error('Error al eliminar de la base de datos')
        }
      },

      // Cart
      cart: [],

      addToCart: (product, quantity = 1) => {
        set((state) => {
          const existingItem = state.cart.find(
            (item) => item.product.id === product.id
          )
          if (existingItem) {
            return {
              cart: state.cart.map((item) =>
                item.product.id === product.id
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            }
          }
          return { cart: [...state.cart, { product, quantity }] }
        })
      },

      removeFromCart: (productId) => {
        set((state) => ({
          cart: state.cart.filter((item) => item.product.id !== productId),
        }))
      },

      updateCartQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeFromCart(productId)
          return
        }
        set((state) => ({
          cart: state.cart.map((item) =>
            item.product.id === productId ? { ...item, quantity } : item
          ),
        }))
      },

      clearCart: () => set({ cart: [] }),

      getCartTotal: () => {
        return get().cart.reduce(
          (total, item) => total + item.product.price * item.quantity,
          0
        )
      },

      // Orders
      orders: INITIAL_ORDERS,
      
      fetchOrders: async () => {
        const { user } = get()
        if (!user) return

        try {
          let query = supabase
            .from('orders')
            .select(`
              *,
              order_items (
                *,
                products (*)
              )
            `)
            .order('created_at', { ascending: false })

          // If not admin, only fetch user's orders
          if (user.role !== 'admin') {
            query = query.eq('user_id', user.id)
          }

          const { data, error } = await query

          if (error) throw error

          if (data) {
            const formattedOrders: Order[] = data.map((o: any) => ({
              id: o.id,
              userId: o.user_id,
              userName: user.name, // Simplified
              total: parseFloat(o.total),
              status: o.status as Order['status'],
              createdAt: o.created_at,
              shippingAddress: o.shipping_address,
              paymentProof: o.payment_proof,
              paymentMethod: o.payment_method,
              transferReference: o.transfer_reference,
              items: o.order_items.map((item: any) => ({
                product: {
                  ...item.products,
                  createdAt: item.products.created_at
                } as Product,
                quantity: item.quantity
              }))
            }))
            set({ orders: formattedOrders })
          }
        } catch (error) {
          console.error('Error fetching orders:', error)
          toast.error('Error al cargar pedidos')
        }
      },

      createOrder: async (shippingAddress, paymentMethod, transferRef, paymentProofFile) => {
        const { cart, user, clearCart } = get()
        if (!user || cart.length === 0) return null

        try {
          let paymentProofUrl = ''
          
          // 0. Upload payment proof if provided
          if (paymentProofFile) {
            const fileExt = paymentProofFile.name.split('.').pop()
            const fileName = `${user.id}-${Date.now()}.${fileExt}`
            const filePath = `receipts/${fileName}`

            const { error: uploadError } = await supabase.storage
              .from('payment-proofs')
              .upload(filePath, paymentProofFile)

            if (uploadError) throw uploadError

            const { data: { publicUrl } } = supabase.storage
              .from('payment-proofs')
              .getPublicUrl(filePath)
            
            paymentProofUrl = publicUrl
          }

          // 1. Create order using RPC (Atomic)
          const orderItemsJson = cart.map(item => ({
            product_id: item.product.id,
            quantity: item.quantity,
            price: item.product.price
          }))

          const { data: orderId, error: orderError } = await supabase.rpc('create_order_with_items', {
            p_shipping_address: shippingAddress,
            p_payment_method: paymentMethod,
            p_transfer_reference: transferRef,
            p_payment_proof: paymentProofUrl,
            p_items: orderItemsJson
          })

          if (orderError) throw orderError

          // 2. Fetch the created order to include it in the state
          const { data: orderData, error: fetchError } = await supabase
            .from('orders')
            .select(`
              *,
              order_items (
                *,
                products (*)
              )
            `)
            .eq('id', orderId)
            .single()

          if (fetchError) throw fetchError

          const newOrder: Order = {
            id: orderData.id,
            userId: orderData.user_id,
            userName: user.name,
            items: orderData.order_items.map((item: any) => ({
              product: {
                ...item.products,
                createdAt: item.products.created_at
              } as Product,
              quantity: item.quantity
            })),
            total: parseFloat(orderData.total),
            status: orderData.status as Order['status'],
            createdAt: orderData.created_at,
            shippingAddress: orderData.shipping_address,
            paymentProof: orderData.payment_proof,
            paymentMethod: orderData.payment_method,
            transferReference: orderData.transfer_reference,
          }

          set((state) => ({ orders: [newOrder, ...state.orders] }))
          clearCart()
          toast.success('Pedido creado correctamente')
          return newOrder
        } catch (error) {
          console.error('Error creating order:', error)
          toast.error('Error al procesar el pedido')
          return null
        }
      },

      updateOrderStatus: async (orderId, status) => {
        try {
          const { error } = await supabase
            .from('orders')
            .update({ status })
            .eq('id', orderId)
          
          if (error) throw error

          set((state) => ({
            orders: state.orders.map((o) =>
              o.id === orderId ? { ...o, status } : o
            ),
          }))
          toast.success('Estado actualizado')
        } catch (error) {
          console.error('Error updating order status:', error)
          toast.error('Error al actualizar estado')
        }
      },

      // Settings
      settings: null,

      fetchSettings: async () => {
        try {
          const { data, error } = await supabase
            .from('store_settings')
            .select('*')
            .eq('id', 'main')
            .single()
          
          if (error) throw error
          if (data) {
            set({
              settings: {
                id: data.id,
                popular: {
                  holder: data.popular_holder,
                  account: data.popular_account,
                  accountType: data.popular_type || 'Corriente',
                  enabled: data.popular_enabled
                },
                reservas: {
                  holder: data.reservas_holder,
                  account: data.reservas_account,
                  accountType: data.reservas_type || 'Ahorros',
                  enabled: data.reservas_enabled
                },
                bhd: {
                  holder: data.bhd_holder,
                  account: data.bhd_account,
                  accountType: data.bhd_type || 'Ahorros',
                  enabled: data.bhd_enabled
                },
                updatedAt: data.updated_at
              }
            })
          }
        } catch (error) {
          console.error('Error fetching settings:', error)
        }
      },

      updateSettings: async (settingsData) => {
        try {
          const payload: any = {}
          
          if (settingsData.popular) {
            if (settingsData.popular.holder !== undefined) payload.popular_holder = settingsData.popular.holder
            if (settingsData.popular.account !== undefined) payload.popular_account = settingsData.popular.account
            if (settingsData.popular.accountType !== undefined) payload.popular_type = settingsData.popular.accountType
            if (settingsData.popular.enabled !== undefined) payload.popular_enabled = settingsData.popular.enabled
          }
          
          if (settingsData.reservas) {
            if (settingsData.reservas.holder !== undefined) payload.reservas_holder = settingsData.reservas.holder
            if (settingsData.reservas.account !== undefined) payload.reservas_account = settingsData.reservas.account
            if (settingsData.reservas.accountType !== undefined) payload.reservas_type = settingsData.reservas.accountType
            if (settingsData.reservas.enabled !== undefined) payload.reservas_enabled = settingsData.reservas.enabled
          }
          
          if (settingsData.bhd) {
            if (settingsData.bhd.holder !== undefined) payload.bhd_holder = settingsData.bhd.holder
            if (settingsData.bhd.account !== undefined) payload.bhd_account = settingsData.bhd.account
            if (settingsData.bhd.accountType !== undefined) payload.bhd_type = settingsData.bhd.accountType
            if (settingsData.bhd.enabled !== undefined) payload.bhd_enabled = settingsData.bhd.enabled
          }

          const { data, error } = await supabase
            .from('store_settings')
            .update(payload)
            .eq('id', 'main')
            .select()
            .single()
          
          if (error) throw error
          if (data) {
            set({
              settings: {
                id: data.id,
                popular: {
                  holder: data.popular_holder,
                  account: data.popular_account,
                  accountType: data.popular_type || 'Corriente',
                  enabled: data.popular_enabled
                },
                reservas: {
                  holder: data.reservas_holder,
                  account: data.reservas_account,
                  accountType: data.reservas_type || 'Ahorros',
                  enabled: data.reservas_enabled
                },
                bhd: {
                  holder: data.bhd_holder,
                  account: data.bhd_account,
                  accountType: data.bhd_type || 'Ahorros',
                  enabled: data.bhd_enabled
                },
                updatedAt: data.updated_at
              }
            })
            toast.success('Configuración actualizada')
          }
        } catch (error) {
          console.error('Error updating settings:', error)
          toast.error('Error al actualizar configuración')
        }
      },
    }),
    {
      name: 'ecommerce-store',
    }
  )
)
