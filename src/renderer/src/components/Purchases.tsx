import React, { useEffect, useState } from 'react'
import { usePharmacyStore } from '../store/usePharmacyStore'
import { Truck, Search, Calendar, DollarSign, RefreshCw } from 'lucide-react'

export const Purchases: React.FC = () => {
  const { purchaseLogs, loading, fetchPurchaseLogs } = usePharmacyStore()
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchPurchaseLogs()
  }, [])

  const toDecimal = (cents: number) => (cents / 100).toFixed(2)

  // Filter logs by supplier or brand name
  const filteredLogs = purchaseLogs.filter((log) => {
    return (
      log.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.brand_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  // Calculate sum of values
  const totalValueCents = filteredLogs.reduce((sum, log) => sum + log.quantity * log.cost_price, 0)

  return (
    <div className="space-y-4 overflow-y-auto h-full pr-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">Supplier Purchase History</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Track historical stock replenishment shipments, cost price valuations, and supplier contacts.
          </p>
        </div>
        <button
          onClick={() => fetchPurchaseLogs()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 shadow-sm transition-all hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats Summary & Search bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Stock Cost Received */}
        <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 md:col-span-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
            <DollarSign className="h-4 w-4 text-emerald-500" />
            Replenishment Value
          </div>
          <h3 className="text-xl font-extrabold text-neutral-900 dark:text-white">
            Rs. {toDecimal(totalValueCents)}
          </h3>
          <p className="text-[10px] text-neutral-400 mt-1">Total valuation cost of filtered shipments</p>
        </div>

        {/* Search */}
        <div className="md:col-span-2 flex items-center bg-white p-4 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="relative flex-1">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search supply entries by Supplier Name or Brand Name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-neutral-200 py-2 pl-9 pr-4 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Supply logs table */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-700 dark:text-neutral-300">
            <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:bg-neutral-850 dark:text-neutral-400">
              <tr>
                <th className="px-4 py-3">Replenished Date</th>
                <th className="px-4 py-3">Supplier Name</th>
                <th className="px-4 py-3">Brand Name</th>
                <th className="px-4 py-3">Generic Name</th>
                <th className="px-4 py-3 font-mono">Batch Number</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3 text-right">Cost Price</th>
                <th className="px-4 py-3 text-right">MRP (Selling)</th>
                <th className="px-4 py-3 text-right">Qty Received</th>
                <th className="px-4 py-3 text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => {
                  const logTotalCost = log.quantity * log.cost_price
                  return (
                    <tr key={log.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30">
                      <td className="px-4 py-3 text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(log.purchase_date).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                      <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-white">
                        <span className="flex items-center gap-1">
                          <Truck className="h-3.5 w-3.5 text-neutral-400" />
                          {log.supplier_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">{log.brand_name}</td>
                      <td className="px-4 py-3 text-neutral-500">{log.generic_name || 'N/A'}</td>
                      <td className="px-4 py-3 font-mono text-neutral-600 dark:text-neutral-400">{log.batch_number}</td>
                      <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">{log.expiry_date}</td>
                      <td className="px-4 py-3 text-right">Rs. {toDecimal(log.cost_price)}</td>
                      <td className="px-4 py-3 text-right font-semibold">Rs. {toDecimal(log.selling_price)}</td>
                      <td className="px-4 py-3 text-right font-bold text-neutral-800 dark:text-white">
                        {log.quantity} units
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        Rs. {toDecimal(logTotalCost)}
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-neutral-500 font-medium italic">
                    No supplier supply logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
