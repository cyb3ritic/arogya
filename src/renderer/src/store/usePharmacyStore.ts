import { create } from 'zustand'

export interface Batch {
  id: number
  medicine_id: number
  batch_number: string
  manufacturing_date: string
  expiry_date: string
  quantity: number
  cost_price: number // cents
  selling_price: number // cents (MRP)
}

export interface Medicine {
  id: number
  brand_name: string
  generic_name: string
  category: string
  rack_location: string
  supplier_name: string
  supplier_contact: string
  low_stock_threshold: number
  totalStock: number
  batches: Batch[]
}

export interface PharmacyProfile {
  pharmacy_name: string
  address: string
  phone_number: string
  pan_number: string
  receipt_footer_message: string
}

export interface CartItem {
  medicine_id: number
  brand_name: string
  generic_name: string
  quantity: number
  max_qty: number
}

export interface FIFOSplitItem {
  medicine_id: number
  brand_name: string
  generic_name: string
  requested_qty: number
  splits: Array<{
    batch_id: number
    batch_number: string
    quantity: number
    selling_price: number // cents
    expiry_date: string
  }>
  is_split: boolean
  is_insufficient: boolean
}

interface PharmacyState {
  medicines: Medicine[]
  purchaseLogs: any[]
  dashboard: {
    metrics: {
      totalSales: number
      totalTransactions: number
      lowStockCount: number
      expiredCount: number
    }
    salesHistory: any[]
    transactions: any[]
    alerts: {
      lowStock: any[]
      expired: any[]
      nearExpiry: any[]
    }
  } | null
  cart: CartItem[]
  cartSplits: FIFOSplitItem[]
  theme: 'light' | 'dark'
  backupPassword: string
  pharmacyProfile: PharmacyProfile | null
  loading: boolean
  error: string | null
  toast: { message: string; type: 'success' | 'error' } | null

  // Actions
  init: () => void
  showToast: (message: string, type: 'success' | 'error') => void
  fetchMedicines: () => Promise<void>
  fetchPurchaseLogs: () => Promise<void>
  fetchDashboard: (startDate?: string, endDate?: string) => Promise<void>
  
  // Cart Actions
  addToCart: (med: Medicine, qty: number) => Promise<void>
  removeFromCart: (medicineId: number) => Promise<void>
  updateCartQty: (medicineId: number, qty: number) => Promise<void>
  clearCart: () => void
  refreshCartSplits: () => Promise<void>
  checkoutCart: (
    patientName: string,
    doctorName: string,
    discountType: 'flat' | 'percent' | 'none',
    discountValue: number
  ) => Promise<{ success: boolean; saleId?: number }>

  // Settings Actions
  setSettings: (backupPass: string) => void
  toggleTheme: () => void
  fetchPharmacyProfile: () => Promise<void>
  updatePharmacyProfile: (profileData: PharmacyProfile) => Promise<void>
}

export const usePharmacyStore = create<PharmacyState>((set, get) => ({
  medicines: [],
  purchaseLogs: [],
  dashboard: null,
  cart: [],
  cartSplits: [],
  theme: (localStorage.getItem('arogya-theme') as 'light' | 'dark') || 'light',
  backupPassword: localStorage.getItem('arogya-backup-pass') || '',
  pharmacyProfile: null,
  loading: false,
  error: null,
  toast: null,

  init: () => {
    const state = get()
    // Apply theme on init
    const root = window.document.documentElement
    root.style.colorScheme = state.theme
    if (state.theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    state.fetchMedicines()
    state.fetchDashboard()
    state.fetchPurchaseLogs()
    state.fetchPharmacyProfile()
  },

  showToast: (message: string, type: 'success' | 'error') => {
    set({ toast: { message, type } })
    setTimeout(() => {
      const currentToast = get().toast
      if (currentToast && currentToast.message === message) {
        set({ toast: null })
      }
    }, 3000)
  },

  fetchMedicines: async () => {
    set({ loading: true, error: null })
    try {
      const medicines = await window.api.getMedicines()
      set({ medicines, loading: false })
    } catch (err: any) {
      set({ error: err.message, loading: false })
    }
  },

  fetchPurchaseLogs: async () => {
    try {
      const purchaseLogs = await window.api.getPurchaseLogs()
      set({ purchaseLogs })
    } catch (err: any) {
      console.error('Failed to load purchase logs:', err)
    }
  },

  fetchDashboard: async (startDate?: string, endDate?: string) => {
    const today = new Date().toISOString().slice(0, 10)
    const start = startDate || today
    const end = endDate || today
    try {
      const dashboard = await window.api.getDashboardMetrics(start, end, today)
      set({ dashboard })
    } catch (err: any) {
      console.error('Failed to load dashboard metrics:', err)
    }
  },

  addToCart: async (med: Medicine, qty: number) => {
    const { cart } = get()
    const existing = cart.find((item) => item.medicine_id === med.id)
    
    let newCart = [...cart]
    if (existing) {
      const newQty = existing.quantity + qty
      if (newQty > med.totalStock) {
        throw new Error(`Insufficient stock. Total available: ${med.totalStock}`)
      }
      newCart = cart.map((item) =>
        item.medicine_id === med.id ? { ...item, quantity: newQty } : item
      )
    } else {
      if (qty > med.totalStock) {
        throw new Error(`Insufficient stock. Total available: ${med.totalStock}`)
      }
      newCart.push({
        medicine_id: med.id,
        brand_name: med.brand_name,
        generic_name: med.generic_name,
        quantity: qty,
        max_qty: med.totalStock
      })
    }

    set({ cart: newCart })
    await get().refreshCartSplits()
  },

  removeFromCart: async (medicineId: number) => {
    const { cart } = get()
    const newCart = cart.filter((item) => item.medicine_id !== medicineId)
    set({ cart: newCart })
    await get().refreshCartSplits()
  },

  updateCartQty: async (medicineId: number, qty: number) => {
    const { cart } = get()
    const item = cart.find((i) => i.medicine_id === medicineId)
    if (!item) return

    if (qty > item.max_qty) {
      throw new Error(`Insufficient stock. Total available: ${item.max_qty}`)
    }

    const newCart = cart.map((i) =>
      i.medicine_id === medicineId ? { ...i, quantity: qty } : i
    )
    set({ cart: newCart })
    await get().refreshCartSplits()
  },

  clearCart: () => {
    set({ cart: [], cartSplits: [] })
  },

  refreshCartSplits: async () => {
    const { cart } = get()
    if (cart.length === 0) {
      set({ cartSplits: [] })
      return
    }
    try {
      const items = cart.map((c) => ({ medicine_id: c.medicine_id, quantity: c.quantity }))
      const cartSplits = await window.api.simulateFifoSplit(items)
      set({ cartSplits })
    } catch (err) {
      console.error('Error refreshing cart FIFO splits:', err)
    }
  },

  checkoutCart: async (
    patientName: string,
    doctorName: string,
    discountType: 'flat' | 'percent' | 'none',
    discountValue: number
  ) => {
    const { cart, cartSplits } = get()
    if (cart.length === 0) {
      throw new Error('Cart is empty')
    }

    // Check if any split is insufficient
    const insufficient = cartSplits.find((s) => s.is_insufficient)
    if (insufficient) {
      throw new Error(`Insufficient stock for ${insufficient.brand_name}`)
    }

    // Calculate subtotal, discount, grand_total in cents
    let subtotal = 0
    cartSplits.forEach((item) => {
      item.splits.forEach((split) => {
        subtotal += split.quantity * split.selling_price
      })
    })

    let discountValueCents = 0
    if (discountType === 'flat') {
      discountValueCents = Math.round(discountValue * 100) // Input is in standard units
    } else if (discountType === 'percent') {
      discountValueCents = Math.round((subtotal * discountValue) / 100)
    }

    const grand_total = Math.max(0, subtotal - discountValueCents)

    const saleData = {
      subtotal,
      discount_type: discountType,
      discount_value: discountValueCents,
      grand_total,
      patient_name: patientName.trim() || null,
      doctor_name: doctorName.trim() || null,
      items: cart.map((c) => ({ medicine_id: c.medicine_id, quantity: c.quantity }))
    }

    set({ loading: true })
    try {
      const result = await window.api.checkout(saleData)
      set({ cart: [], cartSplits: [], loading: false })
      
      // Refresh inventory and dashboard statistics
      await get().fetchMedicines()
      await get().fetchDashboard()
      await get().fetchPurchaseLogs()

      return result
    } catch (err: any) {
      set({ error: err.message, loading: false })
      throw err
    }
  },

  setSettings: (backupPass: string) => {
    localStorage.setItem('arogya-backup-pass', backupPass)
    set({ backupPassword: backupPass })
  },

  toggleTheme: () => {
    const { theme } = get()
    const newTheme = theme === 'light' ? 'dark' : 'light'
    localStorage.setItem('arogya-theme', newTheme)
    
    const root = window.document.documentElement
    root.style.colorScheme = newTheme
    if (newTheme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    
    set({ theme: newTheme })
  },

  fetchPharmacyProfile: async () => {
    try {
      const profile = await window.api.getPharmacyProfile()
      set({ pharmacyProfile: profile })
    } catch (err: any) {
      console.error('Failed to load pharmacy profile:', err)
    }
  },

  updatePharmacyProfile: async (profileData: PharmacyProfile) => {
    set({ loading: true, error: null })
    try {
      await window.api.updatePharmacyProfile(profileData)
      set({ pharmacyProfile: profileData, loading: false })
      get().showToast('Pharmacy profile updated successfully.', 'success')
    } catch (err: any) {
      set({ error: err.message, loading: false })
      get().showToast(`Failed to update profile: ${err.message}`, 'error')
      throw err
    }
  }
}))
