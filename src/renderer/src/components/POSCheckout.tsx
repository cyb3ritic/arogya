import React, { useEffect, useState, useRef } from 'react'
import { usePharmacyStore, Medicine } from '../store/usePharmacyStore'
import {
  Search,
  ShoppingCart,
  Trash2,
  AlertTriangle,
  UserCheck,
  Printer
} from 'lucide-react'
import { ReceiptModal } from './ReceiptModal'

export const POSCheckout: React.FC = () => {
  const {
    medicines,
    cart,
    cartSplits,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    checkoutCart,
    showToast
  } = usePharmacyStore()

  // POS local state
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Medicine[]>([])
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1)
  
  const [selectedMed, setSelectedMed] = useState<Medicine | null>(null)
  const [quantityInput, setQuantityInput] = useState('1')
  
  // Checkout details
  const [logPatientDetails, setLogPatientDetails] = useState(false)
  const [patientName, setPatientName] = useState('')
  const [doctorName, setDoctorName] = useState('')
  
  const [discountType, setDiscountType] = useState<'flat' | 'percent' | 'none'>('none')
  const [discountValue, setDiscountValue] = useState('0')

  // Receipt Modal state
  const [isReceiptOpen, setIsReceiptOpen] = useState(false)
  const [receiptData, setReceiptData] = useState<any>(null)

  // Refs for keyboard focus
  const searchInputRef = useRef<HTMLInputElement>(null)
  const qtyInputRef = useRef<HTMLInputElement>(null)
  const suggestionListRef = useRef<HTMLDivElement>(null)

  // Focus search input exactly once on component mount
  useEffect(() => {
    searchInputRef.current?.focus()
  }, [])

  // Global keyboard shortcuts listener
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement
      const isInputActive = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.getAttribute('contenteditable') === 'true'
      )

      // F1 / Alt+S: Always focus search
      if (e.key === 'F1' || (e.altKey && e.key.toLowerCase() === 's')) {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      // If typing in patient logging or other metadata inputs, skip other shortcuts
      if (isInputActive) {
        if (activeEl !== searchInputRef.current && activeEl !== qtyInputRef.current) {
          return
        }
      }

      // F9: Complete checkout
      if (e.key === 'F9') {
        e.preventDefault()
        handleCheckoutTrigger()
      }
      // Escape: clear selection
      if (e.key === 'Escape') {
        setSelectedMed(null)
        setSuggestions([])
        setSearchQuery('')
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [cart, cartSplits, patientName, doctorName, discountType, discountValue, logPatientDetails])

  // Search autocomplete suggestion handler
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setSuggestions([])
      setSelectedSuggestionIndex(-1)
      return
    }

    const filtered = medicines.filter((m) => {
      return (
        m.brand_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.generic_name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    })
    setSuggestions(filtered.slice(0, 10))
    setSelectedSuggestionIndex(0)
  }, [searchQuery, medicines])

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (suggestions.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedSuggestionIndex((prev) => (prev + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedSuggestionIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      selectMedicine(suggestions[selectedSuggestionIndex])
    }
  }

  const selectMedicine = (med: Medicine) => {
    if (med.totalStock === 0) {
      showToast(`${med.brand_name} is out of stock!`, 'error')
      return
    }
    setSelectedMed(med)
    setSearchQuery('')
    setSuggestions([])
    setSelectedSuggestionIndex(-1)
    
    // Auto-focus quantity input on next tick
    setTimeout(() => {
      qtyInputRef.current?.focus()
      qtyInputRef.current?.select()
    }, 10)
  }

  const handleAddQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addItemToCart()
    }
  }

  const addItemToCart = async () => {
    if (!selectedMed) return
    const qty = parseInt(quantityInput, 10)
    if (isNaN(qty) || qty <= 0) {
      showToast('Please enter a valid quantity.', 'error')
      return
    }

    try {
      await addToCart(selectedMed, qty)
      showToast(`Added ${selectedMed.brand_name} to cart.`, 'success')
      setSelectedMed(null)
      setQuantityInput('1')
      searchInputRef.current?.focus()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // Cost and summary calculations
  const getSubtotal = () => {
    let total = 0
    cartSplits.forEach((item) => {
      item.splits.forEach((split) => {
        total += split.quantity * split.selling_price
      })
    })
    return total
  }

  const getDiscountCents = (sub: number) => {
    const val = parseFloat(discountValue) || 0
    if (discountType === 'flat') {
      return Math.round(val * 100)
    } else if (discountType === 'percent') {
      return Math.round((sub * val) / 100)
    }
    return 0
  }

  const getGrandTotal = () => {
    const sub = getSubtotal()
    const disc = getDiscountCents(sub)
    return Math.max(0, sub - disc)
  }

  const handleCheckoutTrigger = async () => {
    if (cart.length === 0) {
      showToast('POS Cart is empty.', 'error')
      return
    }

    // Assemble receipt details before state clearance on checkout
    const sub = getSubtotal()
    const disc = getDiscountCents(sub)
    const grand = getGrandTotal()
    const mappedItemsForReceipt = cartSplits.map((item) => {
      return {
        brand_name: item.brand_name,
        quantity: item.requested_qty,
        splits: item.splits.map((s) => ({
          batch_number: s.batch_number,
          quantity: s.quantity,
          selling_price: s.selling_price
        }))
      }
    })

    try {
      const result = await checkoutCart(
        logPatientDetails ? patientName : '',
        logPatientDetails ? doctorName : '',
        discountType,
        parseFloat(discountValue) || 0
      )

      if (result.success && result.saleId) {
        showToast('Checkout complete.', 'success')
        
        // Prepare receipt data
        setReceiptData({
          saleId: result.saleId,
          sale_date: new Date().toLocaleString(),
          patient_name: logPatientDetails ? patientName : null,
          doctor_name: logPatientDetails ? doctorName : null,
          items: mappedItemsForReceipt,
          subtotal: sub,
          discount_type: discountType,
          discount_value: disc,
          grand_total: grand
        })
        
        setIsReceiptOpen(true)
        
        // Reset POS fields
        setPatientName('')
        setDoctorName('')
        setLogPatientDetails(false)
        setDiscountType('none')
        setDiscountValue('0')
      }
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  const formatCurrency = (cents: number) => {
    return `Rs. ${(cents / 100).toFixed(2)}`
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-full lg:overflow-hidden pb-4">
      {/* Checkout Left (Search & Cart Grid) */}
      <div className="lg:col-span-8 flex flex-col space-y-4 lg:h-full min-h-0">
        
        {/* Hotkey Guide */}
        <div className="flex items-center justify-between bg-neutral-900 text-white rounded-lg px-4 py-2 text-[10px] font-mono dark:bg-neutral-800">
          <span>Keyboard POS Workflow:</span>
          <div className="flex gap-4">
            <span><kbd className="bg-neutral-800 px-1 py-0.5 rounded text-neutral-300">[F1]</kbd> Search Focus</span>
            <span><kbd className="bg-neutral-800 px-1 py-0.5 rounded text-neutral-300">[Esc]</kbd> Clear</span>
            <span><kbd className="bg-neutral-800 px-1 py-0.5 rounded text-neutral-300">[Enter]</kbd> Add / Navigate</span>
            <span><kbd className="bg-neutral-800 px-1 py-0.5 rounded text-neutral-300">[F9]</kbd> Checkout</span>
          </div>
        </div>

        {/* Input Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          
          {/* Medicine Search input */}
          <div className="relative md:col-span-2">
            <Search className="absolute top-3 left-3 h-4 w-4 text-neutral-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search Brand/Generic (Press F1)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="w-full rounded-lg border border-neutral-200 py-2.5 pl-9 pr-4 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
            />
            {/* Suggestions Box */}
            {suggestions.length > 0 && (
              <div
                ref={suggestionListRef}
                className="absolute z-10 top-12 left-0 w-full rounded-lg border border-neutral-200 bg-white shadow-lg dark:border-neutral-850 dark:bg-neutral-950 overflow-hidden"
              >
                {suggestions.map((med, idx) => (
                  <div
                    key={med.id}
                    onClick={() => selectMedicine(med)}
                    className={`flex items-center justify-between px-4 py-2 text-xs cursor-pointer ${
                      selectedSuggestionIndex === idx
                        ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white font-semibold'
                        : 'text-neutral-700 dark:text-neutral-350 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                    }`}
                  >
                    <div>
                      <p className="font-semibold flex items-center gap-1.5">
                        {med.brand_name}
                        <span className="rounded bg-neutral-100 px-1 py-0.2 text-[8px] font-bold text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                          {med.category || 'Tablet'}
                        </span>
                      </p>
                      <p className="text-[10px] text-neutral-400">{med.generic_name}</p>
                    </div>
                    <span className="text-[10px] font-bold text-neutral-500">
                      {med.totalStock} units left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Selected Medicine Qty Add bar */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                ref={qtyInputRef}
                type="number"
                disabled={!selectedMed}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                onKeyDown={handleAddQtyKeyDown}
                onFocus={(e) => e.target.select()}
                placeholder="Qty"
                className="w-full text-center rounded-lg border border-neutral-200 py-2.5 text-xs shadow-sm outline-none focus:border-neutral-900 disabled:opacity-55 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
              />
              {selectedMed && (
                <div className="absolute -top-3 left-2 bg-neutral-900 px-1 text-[8px] font-bold uppercase tracking-wider text-white dark:bg-neutral-750">
                  {selectedMed.brand_name.slice(0, 10)}...
                </div>
              )}
            </div>
            <button
              onClick={addItemToCart}
              disabled={!selectedMed}
              className="rounded-lg bg-neutral-900 px-4 text-xs font-bold text-white shadow hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
            >
              Add
            </button>
          </div>
        </div>

        {/* POS Cart Items Grid */}
        <div className="flex-1 bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col dark:border-neutral-800 dark:bg-neutral-900 min-h-0">
          <div className="p-4 border-b border-neutral-150 flex items-center justify-between dark:border-neutral-850">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <ShoppingCart className="h-4 w-4" />
              Prescription Sales Cart
            </h3>
            <button
              onClick={() => clearCart()}
              className="text-[10px] font-bold text-red-500 hover:underline disabled:opacity-50"
              disabled={cart.length === 0}
            >
              Clear Cart
            </button>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs text-neutral-700 dark:text-neutral-300">
              <thead className="sticky top-0 bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:bg-neutral-850 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3">Medicine Info</th>
                  <th className="px-4 py-3">Allocated Batches (FIFO)</th>
                  <th className="px-4 py-3 w-28">Quantity</th>
                  <th className="px-4 py-3 w-32">Total MRP</th>
                  <th className="px-4 py-3 text-right w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {cartSplits.map((item) => {
                  const hasInsufficient = item.is_insufficient
                  
                  // Calculate item total in cents
                  const itemTotalCents = item.splits.reduce((sum, s) => sum + s.quantity * s.selling_price, 0)

                  return (
                    <tr
                      key={item.medicine_id}
                      className={`hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 ${
                        hasInsufficient ? 'bg-red-50/20 dark:bg-red-950/10' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-neutral-900 dark:text-white">{item.brand_name}</div>
                        <div className="text-[10px] text-neutral-500">{item.generic_name}</div>
                        {hasInsufficient && (
                          <div className="text-[10px] font-bold text-red-500 mt-0.5 flex items-center gap-0.5">
                            <AlertTriangle className="h-3 w-3" />
                            Insufficient inventory
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {item.splits.length > 0 ? (
                          <div className="space-y-1">
                            {item.splits.map((split, i) => (
                              <div key={i} className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                                <span className="rounded bg-neutral-100 px-1 py-0.5 font-mono dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                                  {split.batch_number}
                                </span>
                                <span>× {split.quantity}</span>
                                <span className="text-neutral-400">({formatCurrency(split.selling_price)} ea.)</span>
                              </div>
                            ))}
                            {item.is_split && (
                              <span className="inline-block rounded bg-amber-50 px-1 py-0.5 text-[9px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                FIFO split warning
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-neutral-450 italic">None</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={item.requested_qty}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10)
                            if (val > 0) updateCartQty(item.medicine_id, val)
                          }}
                          onFocus={(e) => e.target.select()}
                          className="w-16 rounded border border-neutral-200 py-1 text-center font-bold text-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                        />
                      </td>
                      <td className="px-4 py-3 font-bold text-neutral-900 dark:text-white">
                        {formatCurrency(itemTotalCents)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => removeFromCart(item.medicine_id)}
                          className="rounded p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })}

                {cart.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-neutral-500 font-medium italic">
                      POS cart is empty. Focus search bar [F1] and search for items.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* POS Right Panel (Total calculations and metadata logs) */}
      <div className="lg:col-span-4 flex flex-col space-y-4">
        
        {/* Patient Logger Settings */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3 mb-4 dark:border-neutral-850">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <UserCheck className="h-4 w-4" />
              Dispensing Logging
            </h3>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={logPatientDetails}
                onChange={(e) => setLogPatientDetails(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-7 h-4 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all dark:border-neutral-600 peer-checked:bg-neutral-900 dark:peer-checked:bg-neutral-100"></div>
            </label>
          </div>

          {logPatientDetails ? (
            <div className="space-y-3 animate-in slide-in-from-top-1.5 duration-100">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                  Patient Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ram Prasad"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                  Prescribing Physician
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dr. K.C. Sharma"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-neutral-500 leading-relaxed font-medium">
              Enable "Dispensing Logging" above to record required physician recommendations or narcotic dispensing trails.
            </p>
          )}
        </div>

        {/* Pricing Summary */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex-1 flex flex-col justify-between dark:border-neutral-800 dark:bg-neutral-900">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 border-b border-neutral-100 pb-3 mb-4 dark:border-neutral-850">
              Transaction Breakdown
            </h3>
            
            <div className="space-y-3 text-xs">
              <div className="flex justify-between font-semibold text-neutral-600 dark:text-neutral-400">
                <span>Subtotal (Sum of MRP)</span>
                <span>{formatCurrency(getSubtotal())}</span>
              </div>

              {/* Discount selection */}
              <div className="space-y-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  Deduction / Discount
                </label>
                <div className="flex gap-2">
                  <select
                    value={discountType}
                    onChange={(e: any) => {
                      setDiscountType(e.target.value)
                      setDiscountValue('0')
                    }}
                    className="rounded-lg border border-neutral-200 px-2 py-1.5 text-xs outline-none bg-white dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  >
                    <option value="none">No Discount</option>
                    <option value="flat">Flat Value (Rs.)</option>
                    <option value="percent">Percentage (%)</option>
                  </select>
                  {discountType !== 'none' && (
                    <input
                      type="number"
                      step="any"
                      placeholder="0"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      onFocus={(e) => e.target.select()}
                      className="flex-1 text-right rounded-lg border border-neutral-200 px-3 py-1 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-150 pt-4 mt-6 dark:border-neutral-850 space-y-4">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-bold text-neutral-600 dark:text-neutral-450 uppercase">Grand Total</span>
              <span className="text-3xl font-extrabold text-neutral-900 dark:text-white">
                {formatCurrency(getGrandTotal())}
              </span>
            </div>

            <button
              onClick={handleCheckoutTrigger}
              disabled={cart.length === 0}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-neutral-900 py-3 text-sm font-bold text-white shadow transition-all hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
            >
              <Printer className="h-4.5 w-4.5" />
              Complete Transaction [F9]
            </button>
          </div>
        </div>

      </div>

      {/* Printable Receipt Modal Overlay */}
      {isReceiptOpen && receiptData && (
        <ReceiptModal
          isOpen={isReceiptOpen}
          onClose={() => {
            setIsReceiptOpen(false)
            setReceiptData(null)
          }}
          data={receiptData}
        />
      )}
    </div>
  )
}
