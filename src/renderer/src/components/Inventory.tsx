import React, { useEffect, useState } from 'react'
import { usePharmacyStore, Medicine, Batch } from '../store/usePharmacyStore'
import { DatePicker } from './ui/DatePicker'
import {
  Search,
  Plus,
  Trash2,
  Edit,
  ChevronDown,
  ChevronRight,
  MapPin,
  Truck,
  AlertTriangle,
  RefreshCw,
  X
} from 'lucide-react'

export const Inventory: React.FC = () => {
  const {
    medicines,
    loading,
    fetchMedicines,
    showToast
  } = usePharmacyStore()

  // State for search & filtering
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({})
  const [sortField, setSortField] = useState<keyof Medicine>('brand_name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  // Modals state
  const [isAddMedModalOpen, setIsAddMedModalOpen] = useState(false)
  const [isEditMedModalOpen, setIsEditMedModalOpen] = useState(false)
  const [isAddBatchModalOpen, setIsAddBatchModalOpen] = useState(false)
  const [isEditBatchModalOpen, setIsEditBatchModalOpen] = useState(false)

  // Current selected objects for modals
  const [selectedMed, setSelectedMed] = useState<Medicine | null>(null)
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null)

  // Forms state
  const [medForm, setMedForm] = useState({
    brand_name: '',
    generic_name: '',
    category: 'Tablet',
    rack_location: '',
    supplier_name: '',
    supplier_contact: '',
    low_stock_threshold: '20'
  })

  const [batchForm, setBatchForm] = useState({
    batch_number: '',
    manufacturing_date: '',
    expiry_date: '',
    quantity: '0',
    cost_price: '0.00',
    selling_price: '0.00'
  })

  useEffect(() => {
    fetchMedicines()
  }, [])

  // Format currency helpers
  const toDecimal = (cents: number) => (cents / 100).toFixed(2)
  const toCents = (decimal: string) => Math.round(parseFloat(decimal || '0') * 100)

  // Sorting logic
  const handleSort = (field: keyof Medicine) => {
    const order = sortField === field && sortOrder === 'asc' ? 'desc' : 'asc'
    setSortField(field)
    setSortOrder(order)
  }

  // Filter medicines
  const filteredMedicines = medicines.filter((m) => {
    const matchSearch =
      m.brand_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.generic_name.toLowerCase().includes(searchTerm.toLowerCase())
    return matchSearch
  })

  // Sorted medicines
  const sortedMedicines = [...filteredMedicines].sort((a, b) => {
    let aVal = a[sortField]
    let bVal = b[sortField]

    if (aVal === null || aVal === undefined) return sortOrder === 'asc' ? 1 : -1
    if (bVal === null || bVal === undefined) return sortOrder === 'asc' ? -1 : 1

    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortOrder === 'asc'
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal)
    }

    // Number comparisons (totalStock, etc.)
    return sortOrder === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number)
  })

  // Pagination logic
  const totalPages = Math.ceil(sortedMedicines.length / itemsPerPage)
  const paginatedMedicines = sortedMedicines.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const toggleRow = (id: number) => {
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // --- API TRIGGER HANDLERS ---

  // Add Medicine & Batch
  const handleAddMedicineSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!medForm.brand_name || !medForm.generic_name) {
      showToast('Brand Name and Generic Name are required.', 'error')
      return
    }

    const medicineData = {
      brand_name: medForm.brand_name.trim(),
      generic_name: medForm.generic_name.trim(),
      category: medForm.category,
      rack_location: medForm.rack_location.trim(),
      supplier_name: medForm.supplier_name.trim(),
      supplier_contact: medForm.supplier_contact.trim(),
      low_stock_threshold: parseInt(medForm.low_stock_threshold, 10) || 20
    }

    // Include batch data if number is supplied
    let firstBatch: any = null
    if (batchForm.batch_number) {
      if (!batchForm.expiry_date) {
        showToast('Expiry Date is required for the batch.', 'error')
        return
      }
      firstBatch = {
        batch_number: batchForm.batch_number.trim(),
        manufacturing_date: batchForm.manufacturing_date,
        expiry_date: batchForm.expiry_date,
        quantity: parseInt(batchForm.quantity, 10),
        cost_price: toCents(batchForm.cost_price),
        selling_price: toCents(batchForm.selling_price)
      }
    }

    try {
      await window.api.addMedicine(medicineData, firstBatch)
      showToast('Medicine created successfully.', 'success')
      setIsAddMedModalOpen(false)
      // Reset forms
      setMedForm({
        brand_name: '',
        generic_name: '',
        category: 'Tablet',
        rack_location: '',
        supplier_name: '',
        supplier_contact: '',
        low_stock_threshold: '20'
      })
      setBatchForm({
        batch_number: '',
        manufacturing_date: '',
        expiry_date: '',
        quantity: '0',
        cost_price: '0.00',
        selling_price: '0.00'
      })
      fetchMedicines()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // Edit Medicine Details
  const handleEditMedicineSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMed) return

    const medicineData = {
      brand_name: medForm.brand_name.trim(),
      generic_name: medForm.generic_name.trim(),
      category: medForm.category,
      rack_location: medForm.rack_location.trim(),
      supplier_name: medForm.supplier_name.trim(),
      supplier_contact: medForm.supplier_contact.trim(),
      low_stock_threshold: parseInt(medForm.low_stock_threshold, 10) || 20
    }

    try {
      await window.api.updateMedicine(selectedMed.id, medicineData)
      showToast('Medicine details updated.', 'success')
      setIsEditMedModalOpen(false)
      setSelectedMed(null)
      fetchMedicines()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // Delete Medicine
  const handleDeleteMedicine = async (id: number) => {
    if (!confirm('Are you sure you want to delete this medicine and all its batches?')) return
    try {
      await window.api.deleteMedicine(id)
      showToast('Medicine and linked batches deleted.', 'success')
      fetchMedicines()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // Add new Batch to Medicine
  const handleAddBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMed) return
    if (!batchForm.batch_number || !batchForm.expiry_date) {
      showToast('Batch Number and Expiry Date are required.', 'error')
      return
    }

    const batchData = {
      medicine_id: selectedMed.id,
      batch_number: batchForm.batch_number.trim(),
      manufacturing_date: batchForm.manufacturing_date,
      expiry_date: batchForm.expiry_date,
      quantity: parseInt(batchForm.quantity, 10),
      cost_price: toCents(batchForm.cost_price),
      selling_price: toCents(batchForm.selling_price)
    }

    try {
      await window.api.addBatch(batchData)
      showToast('New batch logged successfully.', 'success')
      setIsAddBatchModalOpen(false)
      setSelectedMed(null)
      setBatchForm({
        batch_number: '',
        manufacturing_date: '',
        expiry_date: '',
        quantity: '0',
        cost_price: '0.00',
        selling_price: '0.00'
      })
      fetchMedicines()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // Edit Batch Details
  const handleEditBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedBatch) return
    if (!batchForm.batch_number || !batchForm.expiry_date) {
      showToast('Batch Number and Expiry Date are required.', 'error')
      return
    }

    const batchData = {
      batch_number: batchForm.batch_number.trim(),
      manufacturing_date: batchForm.manufacturing_date,
      expiry_date: batchForm.expiry_date,
      quantity: parseInt(batchForm.quantity, 10),
      cost_price: toCents(batchForm.cost_price),
      selling_price: toCents(batchForm.selling_price)
    }

    try {
      await window.api.updateBatch(selectedBatch.id, batchData)
      showToast('Batch details updated.', 'success')
      setIsEditBatchModalOpen(false)
      setSelectedBatch(null)
      fetchMedicines()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // Delete Batch
  const handleDeleteBatch = async (id: number) => {
    if (!confirm('Are you sure you want to delete this batch?')) return
    try {
      await window.api.deleteBatch(id)
      showToast('Batch deleted.', 'success')
      fetchMedicines()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // Trigger Open Edit Med Modal
  const openEditMedModal = (med: Medicine) => {
    setSelectedMed(med)
    setMedForm({
      brand_name: med.brand_name,
      generic_name: med.generic_name,
      category: med.category || 'Tablet',
      rack_location: med.rack_location || '',
      supplier_name: med.supplier_name || '',
      supplier_contact: med.supplier_contact || '',
      low_stock_threshold: med.low_stock_threshold.toString()
    })
    setIsEditMedModalOpen(true)
  }

  // Trigger Open Add Batch Modal
  const openAddBatchModal = (med: Medicine) => {
    setSelectedMed(med)
    setBatchForm({
      batch_number: '',
      manufacturing_date: '',
      expiry_date: '',
      quantity: '0',
      cost_price: '0.00',
      selling_price: '0.00'
    })
    setIsAddBatchModalOpen(true)
  }

  // Trigger Open Edit Batch Modal
  const openEditBatchModal = (batch: Batch) => {
    setSelectedBatch(batch)
    setBatchForm({
      batch_number: batch.batch_number,
      manufacturing_date: batch.manufacturing_date || '',
      expiry_date: batch.expiry_date,
      quantity: batch.quantity.toString(),
      cost_price: toDecimal(batch.cost_price),
      selling_price: toDecimal(batch.selling_price)
    })
    setIsEditBatchModalOpen(true)
  }

  return (
    <div className="space-y-4">
      {/* Top Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">Inventory Management</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Search, sort, view shelf batches, and adjust stock listings.
          </p>
        </div>
        <button
          onClick={() => setIsAddMedModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow transition-all hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
        >
          <Plus className="h-4 w-4" />
          Add Medicine
        </button>
      </div>

      {/* Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center gap-4 bg-white p-4 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="relative flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search by Brand Name or Generic Formulation..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
            className="w-full rounded-lg border border-neutral-200 py-2 pl-9 pr-4 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white dark:focus:border-neutral-100"
          />
        </div>
        <button
          onClick={() => fetchMedicines()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <RefreshCw className={`h-4.5 w-4.5 ${loading ? 'animate-spin' : ''}`} />
          Reload
        </button>
      </div>

      {/* Main Table */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-700 dark:text-neutral-300">
            <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:bg-neutral-855 dark:text-neutral-400">
              <tr>
                <th className="w-10 px-4 py-3"></th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('brand_name')}>
                  Brand Name {sortField === 'brand_name' && (sortOrder === 'asc' ? '▲' : '▼')}
                </th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('generic_name')}>
                  Generic Name {sortField === 'generic_name' && (sortOrder === 'asc' ? '▲' : '▼')}
                </th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Supplier Name</th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('totalStock')}>
                  Total Stock {sortField === 'totalStock' && (sortOrder === 'asc' ? '▲' : '▼')}
                </th>
                <th className="px-4 py-3">Custom Threshold</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {paginatedMedicines.length > 0 ? (
                paginatedMedicines.map((med) => {
                  const isExpanded = !!expandedRows[med.id]
                  const hasLowStock =
                    med.low_stock_threshold !== null
                      ? med.totalStock < med.low_stock_threshold
                      : false // Global evaluation is done in dashboard, but per-medicine warning here

                  return (
                    <React.Fragment key={med.id}>
                      <tr
                        className={`hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors ${
                          hasLowStock ? 'bg-amber-50/30 dark:bg-amber-950/10' : ''
                        }`}
                      >
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleRow(med.id)}
                            className="rounded p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          >
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        </td>
                        <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-white">
                          <div className="flex items-center gap-1.5">
                            {med.brand_name}
                            {hasLowStock && (
                              <span className="rounded bg-amber-50 px-1 py-0.5 text-[9px] font-bold text-amber-700 dark:bg-amber-950/45 dark:text-amber-300 flex items-center gap-0.5">
                                <AlertTriangle className="h-2.5 w-2.5" />
                                Low
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">{med.generic_name}</td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-350">
                            {med.category || 'Tablet'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                            <MapPin className="h-3 w-3" />
                            {med.rack_location || 'N/A'}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                            <Truck className="h-3 w-3" />
                            {med.supplier_name || 'N/A'}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-bold ${med.totalStock === 0 ? 'text-red-500' : 'text-neutral-800 dark:text-neutral-200'}`}>
                            {med.totalStock} units
                          </span>
                        </td>
                        <td className="px-4 py-3 text-neutral-500 dark:text-neutral-400">
                          {med.low_stock_threshold !== null ? `${med.low_stock_threshold} units` : 'Default'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openAddBatchModal(med)}
                              className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-[10px] font-bold text-neutral-700 shadow-sm transition-all hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                            >
                              Add Batch
                            </button>
                            <button
                              onClick={() => openEditMedModal(med)}
                              className="rounded p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteMedicine(med.id)}
                              className="rounded p-1 text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Batches Row */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={9} className="bg-neutral-50/50 p-4 dark:bg-neutral-950/20">
                            <div className="rounded-lg border border-neutral-150 bg-white shadow-inner dark:border-neutral-800 dark:bg-neutral-900/50">
                              <div className="p-3 border-b border-neutral-100 dark:border-neutral-800">
                                <h4 className="text-xs font-bold text-neutral-800 dark:text-neutral-250">
                                  Shelf Batches for {med.brand_name}
                                </h4>
                              </div>
                              <div className="p-3">
                                {med.batches.length > 0 ? (
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-neutral-50 text-[10px] font-bold text-neutral-500 dark:bg-neutral-800">
                                      <tr>
                                        <th className="px-3 py-2">Batch Number</th>
                                        <th className="px-3 py-2">Mfg. Date</th>
                                        <th className="px-3 py-2">Expiry Date</th>
                                        <th className="px-3 py-2">Cost Price</th>
                                        <th className="px-3 py-2">MRP (Selling)</th>
                                        <th className="px-3 py-2">Quantity</th>
                                        <th className="px-3 py-2 text-right">Actions</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                      {med.batches.map((batch) => {
                                        // Calculate if this batch is expired
                                        const isExpired = new Date(batch.expiry_date) < new Date()
                                        return (
                                          <tr key={batch.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-850">
                                            <td className="px-3 py-2 font-mono text-neutral-900 dark:text-white">
                                              {batch.batch_number}
                                            </td>
                                            <td className="px-3 py-2 text-neutral-500">{batch.manufacturing_date || 'N/A'}</td>
                                            <td className={`px-3 py-2 font-semibold ${isExpired ? 'text-red-500' : 'text-neutral-700 dark:text-neutral-300'}`}>
                                              {batch.expiry_date} {isExpired && '(Expired)'}
                                            </td>
                                            <td className="px-3 py-2 text-neutral-600 dark:text-neutral-400">
                                              Rs. {toDecimal(batch.cost_price)}
                                            </td>
                                            <td className="px-3 py-2 font-bold text-neutral-800 dark:text-neutral-200">
                                              Rs. {toDecimal(batch.selling_price)}
                                            </td>
                                            <td className={`px-3 py-2 font-bold ${batch.quantity === 0 ? 'text-red-500' : ''}`}>
                                              {batch.quantity} units
                                            </td>
                                            <td className="px-3 py-2 text-right">
                                              <div className="flex items-center justify-end gap-1">
                                                <button
                                                  onClick={() => openEditBatchModal(batch)}
                                                  className="rounded p-0.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                                >
                                                  <Edit className="h-3 w-3" />
                                                </button>
                                                <button
                                                  onClick={() => handleDeleteBatch(batch.id)}
                                                  className="rounded p-0.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
                                                >
                                                  <Trash2 className="h-3 w-3" />
                                                </button>
                                              </div>
                                            </td>
                                          </tr>
                                        )
                                      })}
                                    </tbody>
                                  </table>
                                ) : (
                                  <p className="text-xs text-neutral-550 italic text-center py-2">
                                    No batches logged. Add a batch to stock this medicine.
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-neutral-500 font-medium">
                    No matching medicines found in inventory.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-neutral-100 bg-white px-4 py-3 dark:border-neutral-850 dark:bg-neutral-900">
            <div className="text-xs text-neutral-550">
              Showing page <span className="font-bold text-neutral-900 dark:text-white">{currentPage}</span> of{' '}
              <span className="font-bold text-neutral-900 dark:text-white">{totalPages}</span>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="rounded-md border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 shadow-sm transition-all hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="rounded-md border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 shadow-sm transition-all hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- ADD MEDICINE MODAL --- */}
      {isAddMedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-neutral-200 bg-[#ffffff] p-6 shadow-xl dark:border-neutral-800 dark:bg-[#1e293b] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">Add New Medicine Listing</h3>
              <button
                onClick={() => setIsAddMedModalOpen(false)}
                className="rounded-md p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddMedicineSubmit} className="mt-4 flex flex-col gap-4 w-full max-w-full overflow-y-auto max-h-[85vh]">
              {/* Medicine fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={medForm.brand_name}
                    onChange={(e) => setMedForm({ ...medForm, brand_name: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Generic Formulation *</label>
                  <input
                    type="text"
                    required
                    value={medForm.generic_name}
                    onChange={(e) => setMedForm({ ...medForm, generic_name: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Category / Form Factor *</label>
                  <select
                    required
                    value={medForm.category}
                    onChange={(e) => setMedForm({ ...medForm, category: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none bg-white dark:bg-neutral-950 dark:border-neutral-800 dark:text-white"
                  >
                    <option value="Tablet">Tablet</option>
                    <option value="Capsule">Capsule</option>
                    <option value="Syrup/Suspension">Syrup/Suspension</option>
                    <option value="Ointment/Cream">Ointment/Cream</option>
                    <option value="Injection">Injection</option>
                    <option value="Drops">Drops</option>
                    <option value="Inhaler">Inhaler</option>
                    <option value="Suppository">Suppository</option>
                    <option value="Powder">Powder</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Low Stock Warning Threshold *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 20"
                    value={medForm.low_stock_threshold}
                    onChange={(e) => setMedForm({ ...medForm, low_stock_threshold: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Rack / Shelf Location</label>
                  <input
                    type="text"
                    value={medForm.rack_location}
                    onChange={(e) => setMedForm({ ...medForm, rack_location: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Supplier Name</label>
                  <input
                    type="text"
                    value={medForm.supplier_name}
                    onChange={(e) => setMedForm({ ...medForm, supplier_name: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Supplier Contact</label>
                  <input
                    type="text"
                    value={medForm.supplier_contact}
                    onChange={(e) => setMedForm({ ...medForm, supplier_contact: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Initial Batch fields (Optional) */}
              <div className="mt-6 rounded-lg border border-dashed border-neutral-350 p-4 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20">
                <h4 className="text-xs font-bold text-neutral-800 dark:text-neutral-200 mb-3">
                  Initial Inventory Batch (Optional)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full">
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-550 dark:text-neutral-400 mb-1">Batch Number</label>
                    <input
                      type="text"
                      placeholder="e.g. B-9981"
                      value={batchForm.batch_number}
                      onChange={(e) => setBatchForm({ ...batchForm, batch_number: e.target.value })}
                      className="w-full rounded border border-neutral-200 px-2.5 py-1.5 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-550 dark:text-neutral-400 mb-1">Mfg. Date</label>
                    <DatePicker
                      value={batchForm.manufacturing_date}
                      onChange={(val) => setBatchForm({ ...batchForm, manufacturing_date: val })}
                      placeholder="Select Mfg. Date"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-550 dark:text-neutral-400 mb-1">Expiry Date</label>
                    <DatePicker
                      value={batchForm.expiry_date}
                      onChange={(val) => setBatchForm({ ...batchForm, expiry_date: val })}
                      placeholder="Select Expiry Date"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-550 dark:text-neutral-400 mb-1">Quantity (Units)</label>
                    <input
                      type="number"
                      value={batchForm.quantity}
                      onChange={(e) => setBatchForm({ ...batchForm, quantity: e.target.value })}
                      onFocus={(e) => e.target.select()}
                      className="w-full rounded border border-neutral-200 px-2.5 py-1.5 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-550 dark:text-neutral-400 mb-1">Cost Price (Rs.)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={batchForm.cost_price}
                      onChange={(e) => setBatchForm({ ...batchForm, cost_price: e.target.value })}
                      onFocus={(e) => e.target.select()}
                      className="w-full rounded border border-neutral-200 px-2.5 py-1.5 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-550 dark:text-neutral-400 mb-1">MRP Selling Price (Rs.)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={batchForm.selling_price}
                      onChange={(e) => setBatchForm({ ...batchForm, selling_price: e.target.value })}
                      onFocus={(e) => e.target.select()}
                      className="w-full rounded border border-neutral-200 px-2.5 py-1.5 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsAddMedModalOpen(false)}
                  className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
                >
                  Save Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT MEDICINE DETAILS MODAL --- */}
      {isEditMedModalOpen && selectedMed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="w-full max-w-lg rounded-xl border border-neutral-200 bg-[#ffffff] p-6 shadow-xl dark:border-neutral-800 dark:bg-[#1e293b] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">Edit Medicine Details</h3>
              <button
                onClick={() => setIsEditMedModalOpen(false)}
                className="rounded-md p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditMedicineSubmit} className="mt-4 flex flex-col gap-4 w-full max-w-full overflow-y-auto max-h-[85vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={medForm.brand_name}
                    onChange={(e) => setMedForm({ ...medForm, brand_name: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Generic Formulation *</label>
                  <input
                    type="text"
                    required
                    value={medForm.generic_name}
                    onChange={(e) => setMedForm({ ...medForm, generic_name: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Category / Form Factor *</label>
                  <select
                    required
                    value={medForm.category}
                    onChange={(e) => setMedForm({ ...medForm, category: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none bg-white dark:bg-neutral-950 dark:border-neutral-800 dark:text-white"
                  >
                    <option value="Tablet">Tablet</option>
                    <option value="Capsule">Capsule</option>
                    <option value="Syrup/Suspension">Syrup/Suspension</option>
                    <option value="Ointment/Cream">Ointment/Cream</option>
                    <option value="Injection">Injection</option>
                    <option value="Drops">Drops</option>
                    <option value="Inhaler">Inhaler</option>
                    <option value="Suppository">Suppository</option>
                    <option value="Powder">Powder</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Low Stock Warning Threshold *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 20"
                    value={medForm.low_stock_threshold}
                    onChange={(e) => setMedForm({ ...medForm, low_stock_threshold: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Rack / Shelf Location</label>
                  <input
                    type="text"
                    value={medForm.rack_location}
                    onChange={(e) => setMedForm({ ...medForm, rack_location: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Supplier Name</label>
                  <input
                    type="text"
                    value={medForm.supplier_name}
                    onChange={(e) => setMedForm({ ...medForm, supplier_name: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Supplier Contact</label>
                  <input
                    type="text"
                    value={medForm.supplier_contact}
                    onChange={(e) => setMedForm({ ...medForm, supplier_contact: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsEditMedModalOpen(false)}
                  className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD BATCH MODAL --- */}
      {isAddBatchModalOpen && selectedMed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="w-full max-w-lg rounded-xl border border-neutral-200 bg-[#ffffff] p-6 shadow-xl dark:border-neutral-800 dark:bg-[#1e293b] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
              <div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">Log Supply Batch</h3>
                <p className="text-[11px] text-neutral-500">Adding stock for: {selectedMed.brand_name}</p>
              </div>
              <button
                onClick={() => setIsAddBatchModalOpen(false)}
                className="rounded-md p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddBatchSubmit} className="mt-4 flex flex-col gap-4 w-full max-w-full overflow-y-auto max-h-[85vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Batch Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BAT-998"
                    value={batchForm.batch_number}
                    onChange={(e) => setBatchForm({ ...batchForm, batch_number: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Quantity (Units) *</label>
                  <input
                    type="number"
                    required
                    value={batchForm.quantity}
                    onChange={(e) => setBatchForm({ ...batchForm, quantity: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Manufacturing Date</label>
                  <DatePicker
                    value={batchForm.manufacturing_date}
                    onChange={(val) => setBatchForm({ ...batchForm, manufacturing_date: val })}
                    placeholder="Select Mfg. Date"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Expiry Date *</label>
                  <DatePicker
                    value={batchForm.expiry_date}
                    onChange={(val) => setBatchForm({ ...batchForm, expiry_date: val })}
                    placeholder="Select Expiry Date"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Cost Price (Rs.) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={batchForm.cost_price}
                    onChange={(e) => setBatchForm({ ...batchForm, cost_price: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">MRP Selling Price (Rs.) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={batchForm.selling_price}
                    onChange={(e) => setBatchForm({ ...batchForm, selling_price: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsAddBatchModalOpen(false)}
                  className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
                >
                  Log Batch Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT BATCH DETAILS MODAL --- */}
      {isEditBatchModalOpen && selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="w-full max-w-lg rounded-xl border border-neutral-200 bg-[#ffffff] p-6 shadow-xl dark:border-neutral-800 dark:bg-[#1e293b] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
              <div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">Modify Batch Details</h3>
                <p className="text-[11px] text-neutral-500">Batch Number: {selectedBatch.batch_number}</p>
              </div>
              <button
                onClick={() => setIsEditBatchModalOpen(false)}
                className="rounded-md p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditBatchSubmit} className="mt-4 flex flex-col gap-4 w-full max-w-full overflow-y-auto max-h-[85vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Batch Number *</label>
                  <input
                    type="text"
                    required
                    value={batchForm.batch_number}
                    onChange={(e) => setBatchForm({ ...batchForm, batch_number: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Quantity (Units) *</label>
                  <input
                    type="number"
                    required
                    value={batchForm.quantity}
                    onChange={(e) => setBatchForm({ ...batchForm, quantity: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Manufacturing Date</label>
                  <DatePicker
                    value={batchForm.manufacturing_date}
                    onChange={(val) => setBatchForm({ ...batchForm, manufacturing_date: val })}
                    placeholder="Select Mfg. Date"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Expiry Date *</label>
                  <DatePicker
                    value={batchForm.expiry_date}
                    onChange={(val) => setBatchForm({ ...batchForm, expiry_date: val })}
                    placeholder="Select Expiry Date"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Cost Price (Rs.) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={batchForm.cost_price}
                    onChange={(e) => setBatchForm({ ...batchForm, cost_price: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">MRP Selling Price (Rs.) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={batchForm.selling_price}
                    onChange={(e) => setBatchForm({ ...batchForm, selling_price: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsEditBatchModalOpen(false)}
                  className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
                >
                  Apply Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
