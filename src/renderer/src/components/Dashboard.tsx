import React, { useEffect, useState } from 'react'
import { usePharmacyStore } from '../store/usePharmacyStore'
import { DatePicker } from './ui/DatePicker'
import {
  TrendingUp,
  AlertTriangle,
  Calendar,
  RefreshCw,
  Receipt,
  Filter
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

export const Dashboard: React.FC = () => {
  const { dashboard, loading, fetchDashboard } = usePharmacyStore()
  const [activeTab, setActiveTab] = useState<'lowStock' | 'expired' | 'nearExpiry'>('lowStock')

  // Timeframe filters state
  const [timeframe, setTimeframe] = useState<string>('1month')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  const getFilterDates = (filter: string) => {
    const end = new Date()
    const start = new Date()

    switch (filter) {
      case '1day':
        break
      case '1week':
        start.setDate(end.getDate() - 6)
        break
      case '1month':
        start.setMonth(end.getMonth() - 1)
        break
      case '3months':
        start.setMonth(end.getMonth() - 3)
        break
      case '6months':
        start.setMonth(end.getMonth() - 6)
        break
      case '1year':
        start.setFullYear(end.getFullYear() - 1)
        break
      case '5years':
        start.setFullYear(end.getFullYear() - 5)
        break
    }

    return {
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10)
    }
  }

  const triggerFetch = () => {
    if (timeframe === 'custom') {
      if (customStart && customEnd) {
        fetchDashboard(customStart, customEnd)
      }
    } else {
      const { start, end } = getFilterDates(timeframe)
      fetchDashboard(start, end)
    }
  }

  useEffect(() => {
    triggerFetch()
  }, [timeframe, customStart, customEnd])

  const formatCurrency = (cents: number) => {
    return `Rs. ${(cents / 100).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`
  }

  const getTimeframeLabel = () => {
    switch (timeframe) {
      case '1day': return 'Today'
      case '1week': return 'Last 7 Days'
      case '1month': return 'Last 30 Days'
      case '3months': return 'Last 90 Days'
      case '6months': return 'Last 6 Months'
      case '1year': return 'Last Year'
      case '5years': return 'Last 5 Years'
      case 'custom': return `${customStart || 'Start'} to ${customEnd || 'End'}`
      default: return 'Selected Period'
    }
  }

  const metrics = dashboard?.metrics || {
    totalSales: 0,
    totalTransactions: 0,
    lowStockCount: 0,
    expiredCount: 0
  }

  const chartData = (dashboard?.salesHistory || []).map((h) => ({
    date: new Date(h.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    sales: h.amount / 100 // Convert cents to standard currency
  }))

  const alerts = dashboard?.alerts || {
    lowStock: [],
    expired: [],
    nearExpiry: []
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Analytics Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white p-4 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">Pharmacy Dashboard</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Dispensing metrics, sales transaction history, and inventory warnings.
          </p>
        </div>

        {/* Filters Panel */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 dark:border-neutral-800 dark:bg-neutral-950">
            <Filter className="h-3.5 w-3.5 text-neutral-500" />
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="text-xs font-bold text-neutral-700 outline-none bg-neutral-50 dark:bg-neutral-950 dark:text-neutral-300 cursor-pointer border-none"
            >
              <option value="1day" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">1 Day (Today)</option>
              <option value="1week" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">1 Week</option>
              <option value="1month" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">1 Month</option>
              <option value="3months" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">3 Months</option>
              <option value="6months" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">6 Months</option>
              <option value="1year" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">1 Year</option>
              <option value="5years" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">5 Years</option>
              <option value="custom" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-300">Custom Range</option>
            </select>
          </div>

          {timeframe === 'custom' && (
            <div className="flex items-center gap-1.5 animate-in slide-in-from-right-1 duration-150">
              <DatePicker
                value={customStart}
                onChange={(val) => setCustomStart(val)}
                placeholder="Start Date"
                className="w-32 py-1 px-2"
              />
              <span className="text-xs text-neutral-500">to</span>
              <DatePicker
                value={customEnd}
                onChange={(val) => setCustomEnd(val)}
                placeholder="End Date"
                className="w-32 py-1 px-2"
              />
            </div>
          )}

          <button
            onClick={() => triggerFetch()}
            disabled={loading}
            className="btn-secondary gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Grid Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Total Sales */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 relative overflow-hidden">
          {loading && (
            <div className="absolute inset-0 bg-white/60 dark:bg-neutral-900/60 flex items-center justify-center">
              <RefreshCw className="h-5 w-5 animate-spin text-neutral-450" />
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Total Sales</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">
              {formatCurrency(metrics.totalSales)}
            </h3>
            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">Period: {getTimeframeLabel()}</p>
          </div>
        </div>

        {/* Metric 2: Total Transactions */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 relative overflow-hidden">
          {loading && (
            <div className="absolute inset-0 bg-white/60 dark:bg-neutral-900/60 flex items-center justify-center">
              <RefreshCw className="h-5 w-5 animate-spin text-neutral-450" />
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Transactions</span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400">
              <Receipt className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">
              {metrics.totalTransactions} bills
            </h3>
            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">Invoices generated in interval</p>
          </div>
        </div>

        {/* Metric 3: Low Stock */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Low Stock Items</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">
              {metrics.lowStockCount}
            </h3>
            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">
              Stock under warning thresholds
            </p>
          </div>
        </div>

        {/* Metric 4: Expired Count */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Expired Batches</span>
            <div className="rounded-lg bg-red-50 p-2 text-red-600 dark:bg-red-950/30 dark:text-red-400">
              <Calendar className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">
              {metrics.expiredCount}
            </h3>
            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">Non-saleable expired batches</p>
          </div>
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 relative">
        {loading && (
          <div className="absolute inset-0 bg-white/40 dark:bg-neutral-900/40 backdrop-blur-[1px] flex items-center justify-center z-10">
            <RefreshCw className="h-8 w-8 animate-spin text-neutral-550" />
          </div>
        )}
        <h3 className="text-base font-bold text-neutral-900 dark:text-white mb-4">
          Revenue History Trends ({getTimeframeLabel()})
        </h3>
        <div className="h-[260px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="date" 
                  stroke="#888888" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false}
                />
                <YAxis 
                  stroke="#888888" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(val) => `Rs.${val}`}
                />
                <Tooltip 
                  contentStyle={{ 
                    background: '#1f2937', 
                    border: 'none', 
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px' 
                  }}
                  formatter={(val: any) => [`Rs. ${val.toFixed(2)}`, 'Sales']}
                />
                <Area 
                  type="monotone" 
                  dataKey="sales" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorSales)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-neutral-500 font-medium">
              No sales logged inside this selected period.
            </div>
          )}
        </div>
      </div>

      {/* Sales Transaction History & Analytics */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 relative">
        {loading && (
          <div className="absolute inset-0 bg-white/40 dark:bg-neutral-900/40 backdrop-blur-[1px] flex items-center justify-center z-10"></div>
        )}
        <h3 className="text-base font-bold text-neutral-900 dark:text-white mb-1">Sales Transaction History</h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
          Detailed sales invoices generated during the selected period.
        </p>

        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-left text-xs text-neutral-700 dark:text-neutral-300">
            <thead className="sticky top-0 bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:bg-neutral-850 dark:text-neutral-400">
              <tr>
                <th className="px-4 py-3">Tx ID</th>
                <th className="px-4 py-3">Date/Time</th>
                <th className="px-4 py-3">Patient / Doctor Details</th>
                <th className="px-4 py-3">Medicines Sold Summary</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
                <th className="px-4 py-3 text-right">Discount</th>
                <th className="px-4 py-3 text-right">Grand Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {dashboard?.transactions && dashboard.transactions.length > 0 ? (
                dashboard.transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30">
                    <td className="px-4 py-3 font-bold text-neutral-900 dark:text-white">#{tx.id}</td>
                    <td className="px-4 py-3 text-neutral-550 dark:text-neutral-400 font-mono">
                      {new Date(tx.sale_date).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {tx.patient_name || tx.doctor_name ? (
                        <div>
                          {tx.patient_name && <div className="font-semibold text-neutral-855 dark:text-white">Pat: {tx.patient_name}</div>}
                          {tx.doctor_name && <div className="text-[10px] text-neutral-400">Doc: {tx.doctor_name}</div>}
                        </div>
                      ) : (
                        <span className="text-neutral-450 italic">Anonymous</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300 font-medium">
                      {tx.items_summary}
                    </td>
                    <td className="px-4 py-3 text-right">{formatCurrency(tx.subtotal)}</td>
                    <td className="px-4 py-3 text-right text-red-500 font-medium">
                      {tx.discount_value > 0 ? `-${formatCurrency(tx.discount_value)}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-neutral-900 dark:text-white">
                      {formatCurrency(tx.grand_total)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500 font-medium italic">
                    No sales invoices logged within this selected interval.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Lists */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-neutral-100 pb-4 mb-4 dark:border-neutral-800">
          <h3 className="text-base font-bold text-neutral-900 dark:text-white mb-2 sm:mb-0">Critical Inventory Warnings</h3>
          <div className="flex space-x-1.5 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800">
            <button
              onClick={() => setActiveTab('lowStock')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-all border ${
                activeTab === 'lowStock'
                  ? 'bg-white text-neutral-900 shadow-sm border-neutral-300 dark:bg-neutral-950 dark:text-white dark:border-neutral-800'
                  : 'bg-neutral-200/50 text-neutral-600 border-neutral-200 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-400 dark:border-neutral-800'
              }`}
            >
              Low Stock ({alerts.lowStock.length})
            </button>
            <button
              onClick={() => setActiveTab('expired')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-all border ${
                activeTab === 'expired'
                  ? 'bg-white text-neutral-900 shadow-sm border-neutral-300 dark:bg-neutral-950 dark:text-white dark:border-neutral-800'
                  : 'bg-neutral-200/50 text-neutral-600 border-neutral-200 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800'
              }`}
            >
              Expired ({alerts.expired.length})
            </button>
            <button
              onClick={() => setActiveTab('nearExpiry')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-all border ${
                activeTab === 'nearExpiry'
                  ? 'bg-white text-neutral-900 shadow-sm border-neutral-300 dark:bg-neutral-950 dark:text-white dark:border-neutral-800'
                  : 'bg-neutral-200/50 text-neutral-600 border-neutral-200 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800'
              }`}
            >
              Near Expiry ({alerts.nearExpiry.length})
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="overflow-x-auto min-h-[200px]">
          {activeTab === 'lowStock' && (
            <table className="w-full text-left text-xs text-neutral-700 dark:text-neutral-300">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:bg-neutral-850 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3">Brand Name</th>
                  <th className="px-4 py-3">Generic Name</th>
                  <th className="px-4 py-3">Rack Location</th>
                  <th className="px-4 py-3">Current Qty</th>
                  <th className="px-4 py-3">Threshold Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {alerts.lowStock.length > 0 ? (
                  alerts.lowStock.map((med) => (
                    <tr key={med.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30">
                      <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-white">{med.brand_name}</td>
                      <td className="px-4 py-3">{med.generic_name}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-medium dark:bg-neutral-800">
                          {med.rack_location || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-amber-600 dark:text-amber-400">{med.total_qty} units</td>
                      <td className="px-4 py-3 text-neutral-550 dark:text-neutral-400">Alert at &lt; {med.threshold} units</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-neutral-500 font-medium">
                      No low stock alerts. All inventories are above their warning thresholds.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'expired' && (
            <table className="w-full text-left text-xs text-neutral-700 dark:text-neutral-300">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:bg-neutral-850 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3">Brand Name</th>
                  <th className="px-4 py-3">Generic Name</th>
                  <th className="px-4 py-3">Batch Number</th>
                  <th className="px-4 py-3">Rack Location</th>
                  <th className="px-4 py-3">Qty Expired</th>
                  <th className="px-4 py-3">Expiry Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {alerts.expired.length > 0 ? (
                  alerts.expired.map((batch) => (
                    <tr key={batch.batch_id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30">
                      <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-white">{batch.brand_name}</td>
                      <td className="px-4 py-3">{batch.generic_name}</td>
                      <td className="px-4 py-3 font-mono">{batch.batch_number}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-medium dark:bg-neutral-800">
                          {batch.rack_location || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-red-600 dark:text-red-400">{batch.quantity} units</td>
                      <td className="px-4 py-3 font-semibold text-red-600 dark:text-red-400">{batch.expiry_date}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-neutral-500 font-medium">
                      No expired batches in inventory.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'nearExpiry' && (
            <table className="w-full text-left text-xs text-neutral-700 dark:text-neutral-300">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:bg-neutral-850 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3">Brand Name</th>
                  <th className="px-4 py-3">Generic Name</th>
                  <th className="px-4 py-3">Batch Number</th>
                  <th className="px-4 py-3">Rack Location</th>
                  <th className="px-4 py-3">Qty Remaining</th>
                  <th className="px-4 py-3">Expiry Date</th>
                  <th className="px-4 py-3">Days Left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {alerts.nearExpiry.length > 0 ? (
                  alerts.nearExpiry.map((batch) => {
                    const daysLeft = Math.round(batch.days_remaining)
                    let textClass = 'text-amber-600 dark:text-amber-400'
                    if (daysLeft <= 30) textClass = 'text-red-600 font-bold dark:text-red-400'

                    return (
                      <tr key={batch.batch_id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30">
                        <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-white">{batch.brand_name}</td>
                        <td className="px-4 py-3">{batch.generic_name}</td>
                        <td className="px-4 py-3 font-mono">{batch.batch_number}</td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-medium dark:bg-neutral-800">
                            {batch.rack_location || 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold">{batch.quantity} units</td>
                        <td className="px-4 py-3 font-semibold">{batch.expiry_date}</td>
                        <td className={`px-4 py-3 font-bold ${textClass}`}>
                          {daysLeft <= 0 ? 'Expires today' : `${daysLeft} days`}
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-neutral-500 font-medium">
                      No batches expiring within 90 days.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
