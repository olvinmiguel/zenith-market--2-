import { supabase } from './supabase'
import type { Product } from './types'

export const productService = {
  /**
   * Fetches all products from Supabase
   */
  async getProducts() {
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
    
    return allProducts as Product[]
  },

  /**
   * Creates or updates a product
   */
  async saveProduct(product: Omit<Product, 'id' | 'createdAt'>, id?: string) {
    if (id) {
      const { data, error } = await supabase
        .from('products')
        .update(product)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data as Product
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert([product])
        .select()
        .single()
      if (error) throw error
      return data as Product
    }
  },

  /**
   * Deletes a product
   */
  async deleteProduct(id: string) {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  /**
   * Uploads an image to the 'product-images' bucket
   */
  async uploadProductImage(file: File) {
    const fileExt = file.name.split('.').pop()
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`
    const filePath = `${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(filePath, file)

    if (uploadError) {
      throw uploadError
    }

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath)

    return data.publicUrl
  }
}
