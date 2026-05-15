'use client'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { type Category } from '@/lib/types'
import { Search, X, Filter, ChevronDown } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

interface ProductFiltersProps {
  search: string
  setSearch: (search: string) => void
  selectedCategory: Category | null
  setSelectedCategory: (category: Category | null) => void
  selectedBrand: string | null
  setSelectedBrand: (brand: string | null) => void
  sortBy: 'name' | 'price-asc' | 'price-desc' | 'newest'
  setSortBy: (sort: 'name' | 'price-asc' | 'price-desc' | 'newest') => void
  availableCategories?: Category[]
  availableBrands?: string[]
}

export function ProductFilters({
  search,
  setSearch,
  selectedCategory,
  setSelectedCategory,
  selectedBrand,
  setSelectedBrand,
  sortBy,
  setSortBy,
  availableCategories = [],
  availableBrands = [],
}: ProductFiltersProps) {
  const activeFiltersCount = (selectedCategory ? 1 : 0) + (selectedBrand ? 1 : 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por código, modelo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
          {search && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
              onClick={() => setSearch('')}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>

        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-9 gap-2">
                <Filter className="size-4" />
                Filtros {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                <ChevronDown className="ml-1 size-3 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4" align="end">
              <div className="space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="space-y-2">
                  <h4 className="text-sm font-medium leading-none font-bold">Categorías</h4>
                  <div className="flex flex-wrap gap-2">
                    {availableCategories.length === 0 && (
                      <p className="text-xs text-muted-foreground">No hay categorías disponibles</p>
                    )}
                    {availableCategories.map((category) => (
                      <Badge
                        key={category}
                        variant={selectedCategory === category ? 'default' : 'outline'}
                        className="cursor-pointer transition-colors"
                        onClick={() => {
                          if (selectedCategory === category) {
                            setSelectedCategory(null)
                          } else {
                            setSelectedCategory(category)
                          }
                        }}
                      >
                        {category}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <h4 className="text-sm font-medium leading-none font-bold">Marcas</h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge
                      variant={selectedBrand === null ? 'secondary' : 'outline'}
                      className="cursor-pointer transition-colors"
                      onClick={() => setSelectedBrand(null)}
                    >
                      Todas
                    </Badge>
                    {availableBrands.length === 0 && (
                      <p className="text-xs text-muted-foreground">No hay marcas disponibles</p>
                    )}
                    {availableBrands.map((brand) => (
                      <Badge
                        key={brand}
                        variant={selectedBrand === brand ? 'secondary' : 'outline'}
                        className="cursor-pointer transition-colors"
                        onClick={() => setSelectedBrand(brand)}
                      >
                        {brand}
                      </Badge>
                    ))}
                  </div>
                </div>

                {(selectedCategory || selectedBrand) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-full text-xs"
                    onClick={() => {
                      setSelectedCategory(null)
                      setSelectedBrand(null)
                    }}
                  >
                    Limpiar filtros
                  </Button>
                )}
              </div>
            </PopoverContent>
          </Popover>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            <option value="name">Nombre A-Z</option>
            <option value="price-asc">Menor precio</option>
            <option value="price-desc">Mayor precio</option>
          </select>
        </div>
      </div>

      {(selectedCategory || selectedBrand) && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Filtrando por:</span>
          {selectedCategory && (
            <Badge 
              variant="secondary" 
              className="px-2 py-1 gap-1 cursor-pointer hover:bg-secondary/80 transition-colors"
              onClick={() => {
                setSelectedCategory(null)
                setSelectedBrand(null)
              }}
            >
              Cat: {selectedCategory}
              <X className="size-3.5 opacity-60" />
            </Badge>
          )}
          {selectedBrand && (
            <Badge 
              variant="secondary" 
              className="px-2 py-1 gap-1 cursor-pointer hover:bg-secondary/80 transition-colors"
              onClick={() => setSelectedBrand(null)}
            >
              Marca: {selectedBrand}
              <X className="size-3.5 opacity-60" />
            </Badge>
          )}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              setSelectedCategory(null)
              setSelectedBrand(null)
            }}
          >
            Limpiar todo
          </Button>
        </div>
      )}
    </div>
  )
}
