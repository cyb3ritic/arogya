import React, { useEffect, useState } from 'react'
import { usePharmacyStore } from './store/usePharmacyStore'
import { Dashboard } from './components/Dashboard'
import { POSCheckout } from './components/POSCheckout'
import { Inventory } from './components/Inventory'
import { Purchases } from './components/Purchases'
import { Settings } from './components/Settings'
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  History,
  Settings as SettingsIcon,
  CheckCircle,
  AlertCircle,
  Activity
} from 'lucide-react'

function App(): React.JSX.Element {
  const { init, toast } = usePharmacyStore()
  const [activeTab, setActiveTab] = useState<'dashboard' | 'pos' | 'inventory' | 'purchases' | 'settings'>('dashboard')
  const [appVersion, setAppVersion] = useState('v1.0.0')

  // Run store initialization
  useEffect(() => {
    init()
    if (window.api && window.api.getAppVersion) {
      window.api.getAppVersion().then(v => setAppVersion(`v${v}`))
    }
  }, [])

  // Map tabs to rendering components
  const renderActivePage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />
      case 'pos':
        return <POSCheckout />
      case 'inventory':
        return <Inventory />
      case 'purchases':
        return <Purchases />
      case 'settings':
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-100 dark:bg-neutral-950 font-sans text-neutral-900 dark:text-neutral-100">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-neutral-200 bg-white dark:border-neutral-850 dark:bg-neutral-900 flex flex-col justify-between flex-shrink-0">
        <div>
          {/* Sidebar Logo */}
          <div className="h-16 px-6 border-b border-neutral-100 dark:border-neutral-850 flex items-center gap-2">
            <div className="rounded-lg bg-neutral-900 p-1.5 text-white dark:bg-white dark:text-neutral-950">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-neutral-900 dark:text-white text-sm">AROGYA</span>
              <span className="block text-[9px] uppercase tracking-wider font-bold text-neutral-400">Pharmacy System</span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none focus:outline-none focus:ring-0 ${
                activeTab === 'dashboard'
                  ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-slate-900 hover:bg-slate-200/50 focus:bg-slate-200 focus:text-slate-900 active:bg-slate-200 active:text-slate-900 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-slate-800/40 dark:focus:bg-slate-800 dark:focus:text-white dark:active:bg-slate-800 dark:active:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>

            <button
              onClick={() => setActiveTab('pos')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none focus:outline-none focus:ring-0 ${
                activeTab === 'pos'
                  ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-slate-900 hover:bg-slate-200/50 focus:bg-slate-200 focus:text-slate-900 active:bg-slate-200 active:text-slate-900 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-slate-800/40 dark:focus:bg-slate-800 dark:focus:text-white dark:active:bg-slate-800 dark:active:text-white'
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              POS Billing
            </button>

            <button
              onClick={() => setActiveTab('inventory')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none focus:outline-none focus:ring-0 ${
                activeTab === 'inventory'
                  ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-slate-900 hover:bg-slate-200/50 focus:bg-slate-200 focus:text-slate-900 active:bg-slate-200 active:text-slate-900 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-slate-800/40 dark:focus:bg-slate-800 dark:focus:text-white dark:active:bg-slate-800 dark:active:text-white'
              }`}
            >
              <Package className="h-4 w-4" />
              Inventory
            </button>

            <button
              onClick={() => setActiveTab('purchases')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none focus:outline-none focus:ring-0 ${
                activeTab === 'purchases'
                  ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-slate-900 hover:bg-slate-200/50 focus:bg-slate-200 focus:text-slate-900 active:bg-slate-200 active:text-slate-900 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-slate-800/40 dark:focus:bg-slate-800 dark:focus:text-white dark:active:bg-slate-800 dark:active:text-white'
              }`}
            >
              <History className="h-4 w-4" />
              Purchase History
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none focus:outline-none focus:ring-0 ${
                activeTab === 'settings'
                  ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-slate-900 hover:bg-slate-200/50 focus:bg-slate-200 focus:text-slate-900 active:bg-slate-200 active:text-slate-900 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-slate-800/40 dark:focus:bg-slate-800 dark:focus:text-white dark:active:bg-slate-800 dark:active:text-white'
              }`}
            >
              <SettingsIcon className="h-4 w-4" />
              Settings
            </button>
          </nav>
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-neutral-100 dark:border-neutral-850 text-[10px] text-neutral-400 font-mono flex items-center justify-between">
          <span>{appVersion} (Local)</span>
          <span className="rounded bg-emerald-50 text-emerald-600 px-1 py-0.5 dark:bg-emerald-950/30 dark:text-emerald-400 font-bold uppercase tracking-wider">
            Online
          </span>
        </div>
      </aside>

      {/* Main Panel Content Container */}
      <main className="flex-1 flex flex-col h-full min-w-0">
        <header className="h-16 border-b border-neutral-250 bg-white dark:border-neutral-850 dark:bg-neutral-900 flex items-center justify-between px-8 flex-shrink-0">
          <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            Pharmacy Station ID: <span className="font-mono font-bold text-neutral-800 dark:text-white">AR-STATION-01</span>
          </div>
          <div className="text-xs text-neutral-400 font-mono">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>

        <section className="flex-1 p-6 overflow-y-auto bg-neutral-50 dark:bg-neutral-950">
          {renderActivePage()}
        </section>
      </main>

      {/* Unobtrusive Global Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 w-80 max-w-sm rounded-xl p-4 global-toast-container animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-start gap-3">
            {toast.type === 'success' ? (
              <CheckCircle className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <h4 className="text-xs font-bold text-neutral-900 dark:text-white">
                {toast.type === 'success' ? 'Action Completed' : 'System Alert'}
              </h4>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                {toast.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
