export const storeConfig = {
  // Set to true to display prices across the store
  showPrices: true,
  
  // Currency settings for when prices are enabled
  currency: {
    code: 'DOP',
    symbol: 'RD$',
    locale: 'es-DO',
  },
  
  // Store metadata
  storeName: 'TiendaOnline',
  
  // Free shipping threshold (used when prices are shown)
  freeShippingThreshold: 50,
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat(storeConfig.currency.locale, {
    style: 'currency',
    currency: storeConfig.currency.code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price).replace('DOP', 'RD$')
}
