import { useState, useEffect, useMemo } from 'react'
import { useStore } from '@/lib/store'
import { CATEGORIES, BRANDS } from '@/lib/types'
import type { Product } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Plus, Pencil, Trash2, Search, Upload, X as CloseIcon, Image as ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { formatPrice } from '@/lib/config'

const ITEMS_PER_PAGE = 250

type ProductFormData = Omit<Product, 'id' | 'createdAt'>

const EMPTY_FORM: ProductFormData = {
  codigo: '',
  category: 'Bateria',
  marca: 'iPhone',
  modelo: '',
  calidad: '',
  price: 0,
  costo: 0,
  image: '',
}

export default function AdminProductsPage() {
  const { products, fetchProducts, addProduct, updateProduct, deleteProduct } = useStore()

  useEffect(() => {
    fetchProducts()
  }, [])

  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [formData, setFormData] = useState<ProductFormData>(EMPTY_FORM)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const availableCategories = useMemo(() => {
    const cats = new Set<string>(CATEGORIES)
    products.forEach(p => {
      if (p.category) {
        const normalized = p.category.trim()
        const existing = Array.from(cats).find(c => c.toLowerCase() === normalized.toLowerCase())
        if (!existing) cats.add(normalized)
      }
    })
    return Array.from(cats).sort((a, b) => a.localeCompare(b))
  }, [products])

  const availableBrands = useMemo(() => {
    const brs = new Set<string>(BRANDS)
    products.forEach(p => {
      if (p.marca) {
        const normalized = p.marca.trim()
        const existing = Array.from(brs).find(b => b.toLowerCase() === normalized.toLowerCase())
        if (!existing) brs.add(normalized)
      }
    })
    return Array.from(brs).sort((a, b) => a.localeCompare(b))
  }, [products])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      toast.error('La imagen es demasiado grande. Máximo 2MB.')
      return
    }

    setIsUploading(true)
    const reader = new FileReader()
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, image: reader.result as string }))
      setIsUploading(false)
    }
    reader.onerror = () => {
      toast.error('Error al leer el archivo')
      setIsUploading(false)
    }
    reader.readAsDataURL(file)
  }

  const filteredProducts = useMemo(() => {
    let filtered = products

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
          if (searchableText.includes(term)) return true
          
          // Bidirectional mapping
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

    return filtered
  }, [products, search])

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredProducts, currentPage])

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1)
  }, [search])

  const openCreateDialog = () => {
    setEditingProduct(null)
    setFormData(EMPTY_FORM)
    setIsDialogOpen(true)
  }

  const openEditDialog = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      codigo: product.codigo,
      category: product.category,
      marca: product.marca,
      modelo: product.modelo,
      calidad: product.calidad,
      price: product.price,
      costo: product.costo || 0,
      image: product.image || '',
    })
    setIsDialogOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.codigo || !formData.modelo || formData.price <= 0) {
      toast.error('Por favor, completa los campos básicos correctamente')
      return
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, formData)
      toast.success('Producto actualizado correctamente')
    } else {
      addProduct(formData)
      toast.success('Producto creado correctamente')
    }

    setIsDialogOpen(false)
    setFormData(EMPTY_FORM)
    setEditingProduct(null)
  }

  const handleDelete = (id: string) => {
    deleteProduct(id)
    toast.success('Producto eliminado correctamente')
    setDeleteConfirm(null)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Productos</h1>
          <p className="mt-1 text-muted-foreground">
            Gestiona tu catálogo de piezas y baterías
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 size-4" />
          Nuevo Producto
        </Button>
      </div>

      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por modelo, código o marca..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead>Marca</TableHead>
              <TableHead>Calidad</TableHead>
              <TableHead>Costo</TableHead>
              <TableHead>Precio</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground"
                >
                  No se encontraron productos
                </TableCell>
              </TableRow>
            ) : (
              paginatedProducts.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-mono text-xs">{product.codigo}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {product.image && (
                        <div className="relative size-10 shrink-0 overflow-hidden rounded bg-muted">
                          <img
                            src={product.image}
                            alt={product.modelo}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <span className="font-medium">{product.modelo}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{product.marca}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">{product.calidad}</span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatPrice(product.costo || 0)}
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatPrice(product.price)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(product)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleteConfirm(product.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex flex-col items-center justify-between gap-4 border-t pt-4 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Mostrando {paginatedProducts.length} de {filteredProducts.length} productos
          </p>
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
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
            </DialogTitle>
            <DialogDescription>
              {editingProduct
                ? 'Modifica los datos del producto'
                : 'Añade un nuevo producto al catálogo'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value as any })
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="marca">Marca</Label>
                <select
                  id="marca"
                  value={formData.marca}
                  onChange={(e) =>
                    setFormData({ ...formData, marca: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  {availableBrands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="codigo">Código</Label>
                <Input
                  id="codigo"
                  value={formData.codigo}
                  onChange={(e) =>
                    setFormData({ ...formData, codigo: e.target.value })
                  }
                  required
                  placeholder="Ej: 3856"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="calidad">Calidad</Label>
                <Input
                  id="calidad"
                  value={formData.calidad}
                  onChange={(e) =>
                    setFormData({ ...formData, calidad: e.target.value })
                  }
                  placeholder="Ej: PROGRAMABLE"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="modelo">Modelo / Descripción</Label>
              <Input
                id="modelo"
                value={formData.modelo}
                onChange={(e) =>
                  setFormData({ ...formData, modelo: e.target.value })
                }
                required
                placeholder="Ej: IP-BATERIA-12 pro-ORI"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="costo">Costo (RD$)</Label>
                <Input
                  id="costo"
                  type="number"
                  min="0"
                  value={formData.costo}
                  onChange={(e) =>
                    setFormData({ ...formData, costo: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Precio (RD$)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
                  }
                  required
                />
              </div>
            </div>
            <div className="space-y-4">
              <Label>Imagen del Producto</Label>
              <div className="flex flex-col gap-4">
                {formData.image ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
                    <img
                      src={formData.image}
                      alt="Vista previa"
                      className="h-full w-full object-contain"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute right-2 top-2 size-8 rounded-full shadow-lg"
                      onClick={() => setFormData({ ...formData, image: '' })}
                    >
                      <CloseIcon className="size-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-muted/50 p-6 text-center transition-colors hover:bg-muted">
                    <div className="rounded-full bg-background p-3 shadow-sm">
                      <ImageIcon className="size-6 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">No hay imagen</p>
                      <p className="text-xs text-muted-foreground">Sube un archivo o pega una URL</p>
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="file-upload" className="text-xs text-muted-foreground">Subir archivo</Label>
                    <div className="relative">
                      <Input
                        id="file-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="cursor-pointer pr-10 text-xs"
                        disabled={isUploading}
                      />
                      <Upload className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="image-url" className="text-xs text-muted-foreground">O pegar URL</Label>
                    <Input
                      id="image-url"
                      type="url"
                      value={formData.image && !formData.image.startsWith('data:') ? formData.image : ''}
                      onChange={(e) =>
                        setFormData({ ...formData, image: e.target.value })
                      }
                      placeholder="https://..."
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirm !== null}
        onOpenChange={() => setDeleteConfirm(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar producto?</DialogTitle>
            <DialogDescription>
              Esta acción no se puede deshacer. El producto será eliminado
              permanentemente del catálogo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
