import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '@/lib/store'
import { ProductCard } from '@/components/product-card'
import { ProductFilters } from '@/components/product-filters'
import { Truck, Shield, ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Category } from '@/lib/types'

const ITEMS_PER_PAGE = 250

export default function HomePage() {
  const { products, fetchProducts } = useStore()
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    fetchProducts()
  }, [])

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<'name' | 'price-asc' | 'price-desc' | 'newest'>('name')

  const availableCategories = useMemo(() => {
    const categories = new Set<string>()
    products.forEach(p => {
      if (p.category) {
        // Find existing category with different case or add new one
        const normalized = p.category.trim()
        const existing = Array.from(categories).find(c => c.toLowerCase() === normalized.toLowerCase())
        if (!existing) categories.add(normalized)
      }
    })
    return Array.from(categories).sort((a, b) => a.localeCompare(b))
  }, [products])

  const availableBrands = useMemo(() => {
    const brands = new Set<string>()
    products.forEach(p => {
      // If a category is selected, only consider brands from that category
      if (selectedCategory) {
        if (p.category.toLowerCase().trim() === selectedCategory.toLowerCase().trim()) {
          if (p.marca) {
            const normalized = p.marca.trim()
            const existing = Array.from(brands).find(b => b.toLowerCase() === normalized.toLowerCase())
            if (!existing) brands.add(normalized)
          }
        }
      } else {
        // If no category is selected, show all brands
        if (p.marca) {
          const normalized = p.marca.trim()
          const existing = Array.from(brands).find(b => b.toLowerCase() === normalized.toLowerCase())
          if (!existing) brands.add(normalized)
        }
      }
    })
    return Array.from(brands).sort((a, b) => a.localeCompare(b))
  }, [products, selectedCategory])

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
    
    // If a brand is selected but no longer available in the current category/search context
    if (selectedBrand && !availableBrands.includes(selectedBrand)) {
      setSelectedBrand(null)
    }
  }, [search, selectedCategory, selectedBrand, sortBy, availableBrands])

  const filteredProducts = useMemo(() => {
    let filtered = [...products]

    if (search) {
      const searchTerms = search.toLowerCase().split(' ').filter(term => term.length > 0)
      filtered = filtered.filter((p) => {
        const modelo = p.modelo.toLowerCase()
        const marca = p.marca.toLowerCase()
        const codigo = p.codigo.toLowerCase()
        const category = p.category.toLowerCase()
        
        // Expand searchable text with synonyms
        let synonyms = ''
        if (modelo.includes('ip') || marca.includes('apple') || marca.includes('iphone')) synonyms += ' iphone ip apple'
        if (modelo.includes('rm') || marca.includes('redmi') || marca.includes('xiaomi')) synonyms += ' redmi rm xiaomi'
        if (modelo.includes('sam') || marca.includes('samsung')) synonyms += ' samsung sam'
        if (category.includes('tapa')) synonyms += ' tapas tapa'

        const searchableText = `${modelo} ${marca} ${codigo} ${category} ${p.calidad} ${synonyms}`.toLowerCase()
        
        return searchTerms.every(term => {
          // If user searches for a term, it should match if the searchable text contains the term
          // OR if the term is a synonym and searchable text contains the official name
          if (searchableText.includes(term)) return true
          
          // Bidirectional mapping for search terms
          if (term === 'ip' && searchableText.includes('iphone')) return true
          if (term === 'iphone' && searchableText.includes('ip')) return true
          if (term === 'rm' && searchableText.includes('redmi')) return true
          if (term === 'redmi' && searchableText.includes('rm')) return true
          if (term === 'sam' && searchableText.includes('samsung')) return true
          if (term === 'samsung' && searchableText.includes('sam')) return true
          
          return false
        })
      })
    }

    if (selectedCategory) {
      // Normalize category comparison
      const cat = selectedCategory.toLowerCase().trim()
      filtered = filtered.filter((p) => 
        p.category.toLowerCase().trim() === cat || 
        (cat === 'tapas' && p.category.toLowerCase().includes('tapa'))
      )
    }

    if (selectedBrand) {
      filtered = filtered.filter((p) => p.marca.toLowerCase() === selectedBrand.toLowerCase())
    }

    switch (sortBy) {
      case 'name':
        filtered.sort((a, b) => a.modelo.localeCompare(b.modelo))
        break
      case 'price-asc':
        filtered.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        filtered.sort((a, b) => b.price - a.price)
        break
      case 'newest':
        filtered.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        break
    }

    return filtered
  }, [products, search, selectedCategory, selectedBrand, sortBy])

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredProducts, currentPage])

  return (
    <div className="flex flex-col">

      {/* Full Catalog */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="mb-6">
            <h2 className="text-2xl font-bold md:text-3xl">
              Catálogo de Baterías y Repuestos
            </h2>
            <p className="mt-1 text-muted-foreground">
              {filteredProducts.length} producto{filteredProducts.length !== 1 ? 's' : ''} disponible{filteredProducts.length !== 1 ? 's' : ''}
            </p>
          </div>

          <ProductFilters
            search={search}
            setSearch={setSearch}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedBrand={selectedBrand}
            setSelectedBrand={setSelectedBrand}
            sortBy={sortBy}
            setSortBy={setSortBy}
            availableCategories={availableCategories as any}
            availableBrands={availableBrands}
          />

          {filteredProducts.length === 0 ? (
            <div className="mt-12 text-center">
              <p className="text-lg text-muted-foreground">
                No se encontraron productos
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Intenta con otros filtros o términos de búsqueda
              </p>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-12 flex flex-col items-center justify-center gap-4 border-t pt-8">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="mr-2 h-4 w-4" />
                      Anterior
                    </Button>
                    <div className="flex items-center gap-1 px-4 text-sm font-medium">
                      Página {currentPage} de {totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Siguiente
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Mostrando {paginatedProducts.length} de {filteredProducts.length} productos
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="border-y bg-muted/50 py-8">
        <div className="container mx-auto px-4">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex items-center gap-4">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                <Truck className="size-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Envío a Todo el País</h3>
                <p className="text-sm text-muted-foreground">
                  Entregas rápidas y seguras
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                <Shield className="size-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Garantía Real</h3>
                <p className="text-sm text-muted-foreground">
                  Productos probados y garantizados
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                <ShoppingBag className="size-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Variedad de Marcas</h3>
                <p className="text-sm text-muted-foreground">
                  Soporte para todas las marcas principales
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-muted-foreground">
              © 2026 TechParts. Todos los derechos reservados.
            </p>
            <div className="flex gap-6">
              <Link
                to="#"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Términos
              </Link>
              <Link
                to="#"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Privacidad
              </Link>
              <Link
                to="#"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Contacto
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
