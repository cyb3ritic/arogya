import React, { useState, useEffect } from 'react'
import { usePharmacyStore } from '../store/usePharmacyStore'
import {
  Settings as SettingsIcon,
  Shield,
  Download,
  Upload,
  AlertTriangle,
  Eye,
  EyeOff,
  Sun,
  Moon,
  RefreshCw,
  Store
} from 'lucide-react'

export const Settings: React.FC = () => {
  const {
    backupPassword,
    theme,
    setSettings,
    toggleTheme,
    showToast,
    pharmacyProfile,
    updatePharmacyProfile
  } = usePharmacyStore()

  // Local state for backup
  const [passwordInput, setPasswordInput] = useState(backupPassword)
  const [showPassword, setShowPassword] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Local state for profile settings
  const [profileForm, setProfileForm] = useState({
    pharmacy_name: '',
    address: '',
    phone_number: '',
    pan_number: '',
    receipt_footer_message: ''
  })

  // Update State
  const [updateStatus, setUpdateStatus] = useState<string>('idle')
  const [updateProgress, setUpdateProgress] = useState<number | null>(null)
  const [updateError, setUpdateError] = useState<string | null>(null)

  // Initialize and synchronize profile values
  useEffect(() => {
    if (pharmacyProfile) {
      setProfileForm({
        pharmacy_name: pharmacyProfile.pharmacy_name || '',
        address: pharmacyProfile.address || '',
        phone_number: pharmacyProfile.phone_number || '',
        pan_number: pharmacyProfile.pan_number || '',
        receipt_footer_message: pharmacyProfile.receipt_footer_message || ''
      })
    }
  }, [pharmacyProfile])

  useEffect(() => {
    if (window.api && window.api.onUpdateStatus) {
      const unsubscribe = window.api.onUpdateStatus((status: string, info?: any) => {
        console.log(`[AutoUpdate Status] ${status}`, info)
        setUpdateStatus(status)
        if (status === 'download-progress' && info) {
          setUpdateProgress(info.percent)
        } else if (status === 'error' && info) {
          setUpdateError(info.message || String(info))
        } else if (status === 'downloaded') {
          setUpdateProgress(null)
        }
      })
      return () => {
        unsubscribe()
      }
    }
    return
  }, [])

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setPasswordInput(val)
    setSettings(val)
  }

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profileForm.pharmacy_name || !profileForm.address || !profileForm.phone_number) {
      showToast('Pharmacy Name, Address, and Phone Number are required fields.', 'error')
      return
    }

    try {
      await updatePharmacyProfile({
        pharmacy_name: profileForm.pharmacy_name.trim(),
        address: profileForm.address.trim(),
        phone_number: profileForm.phone_number.trim(),
        pan_number: profileForm.pan_number.trim(),
        receipt_footer_message: profileForm.receipt_footer_message.trim()
      })
    } catch (err: any) {
      // Error handled by store actions
    }
  }

  const handleBackup = async () => {
    setActionLoading(true)
    try {
      setSettings(passwordInput)
      const result = await window.api.backupDbDialog(passwordInput)
      if (result.success) {
        showToast(`Backup exported successfully to ${result.path}`, 'success')
      } else if (result.reason !== 'cancelled') {
        showToast(`Backup failed: ${result.reason}`, 'error')
      }
    } catch (err: any) {
      showToast(`Backup failed: ${err.message}`, 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleRestore = async () => {
    if (
      !confirm(
        'Warning: Restoring a backup will overwrite your current active database! This action cannot be undone. Do you wish to proceed?'
      )
    ) {
      return
    }

    setActionLoading(true)
    try {
      setSettings(passwordInput)
      const result = await window.api.restoreDbDialog(passwordInput)
      if (result.success) {
        alert(
          'Database restored successfully. The application will now reload to rebuild the memory indices.'
        )
        window.location.reload()
      } else if (result.reason !== 'cancelled') {
        showToast(`Restore failed: ${result.reason}. Check if backup password is correct.`, 'error')
      }
    } catch (err: any) {
      showToast(`Restore failed: ${err.message}. Make sure your encryption password is matching.`, 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCheckForUpdates = () => {
    setUpdateError(null)
    setUpdateStatus('checking')
    if (window.api && window.api.checkForUpdates) {
      window.api.checkForUpdates()
    } else {
      setTimeout(() => {
        setUpdateStatus('error')
        setUpdateError('Auto-update is only supported in production builds.')
      }, 800)
    }
  }

  const handleRestartToInstall = () => {
    if (window.api && window.api.quitAndInstall) {
      window.api.quitAndInstall()
    }
  }

  return (
    <div className="space-y-6 overflow-y-auto h-full pr-2 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2">
          <SettingsIcon className="h-6 w-6 text-neutral-500" />
          Settings Panel
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Configure application details, pharmacy profiles, data recovery mechanisms, and update pipelines.
        </p>
      </div>

      <div className="space-y-5">
        {/* Card 1: Pharmacy Profile Configuration */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="border-b border-neutral-100 pb-3 mb-4 dark:border-neutral-850 flex items-center gap-1.5">
            <Store className="h-4 w-4 text-neutral-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Pharmacy Profile Settings
            </h3>
          </div>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Pharmacy Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Arogya Local Pharmacy"
                  value={profileForm.pharmacy_name}
                  onChange={(e) => setProfileForm({ ...profileForm, pharmacy_name: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Contact Phone Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 01-445566"
                  value={profileForm.phone_number}
                  onChange={(e) => setProfileForm({ ...profileForm, phone_number: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Business Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chabahil, Kathmandu"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  PAN / VAT Number (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 600988771"
                  value={profileForm.pan_number}
                  onChange={(e) => setProfileForm({ ...profileForm, pan_number: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Custom Receipt Footer Message
                </label>
                <input
                  type="text"
                  placeholder="e.g. Thank you for your visit!"
                  value={profileForm.receipt_footer_message}
                  onChange={(e) => setProfileForm({ ...profileForm, receipt_footer_message: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 cursor-pointer"
              >
                Save Profile Changes
              </button>
            </div>
          </form>
        </div>

        {/* Card 2: Theme Preferences */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
              Application Theme Configuration
            </h3>
            <p className="text-[10px] text-neutral-500 mt-1">
              Switch UI frames between Light mode contrast and Dark mode minimal luminance.
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-255 bg-white px-4 py-2 text-xs font-bold text-neutral-800 shadow-sm hover:bg-neutral-50 dark:border-neutral-850 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:bg-neutral-900 cursor-pointer"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-4 w-4 text-neutral-600" />
                Dark Theme
              </>
            ) : (
              <>
                <Sun className="h-4 w-4 text-amber-500" />
                Light Theme
              </>
            )}
          </button>
        </div>

        {/* Card 3: Application Updates */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="border-b border-neutral-100 pb-3 mb-4 dark:border-neutral-850">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Application Updates
            </h3>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-neutral-900 dark:text-white">
                Current Version: <span className="font-mono text-neutral-500 dark:text-neutral-400">v1.0.0</span>
              </p>
              <p className="text-[10px] text-neutral-400 mt-1">
                Verify updates with the public GitHub repository releases. Updates download in the background.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {updateStatus === 'downloaded' ? (
                <button
                  type="button"
                  onClick={handleRestartToInstall}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 animate-pulse cursor-pointer"
                >
                  Restart & Update
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCheckForUpdates}
                  disabled={updateStatus === 'checking' || updateStatus === 'downloading'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-bold text-neutral-700 shadow-sm hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-900 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${updateStatus === 'checking' ? 'animate-spin' : ''}`} />
                  {updateStatus === 'checking' && 'Checking...'}
                  {updateStatus === 'downloading' && 'Downloading...'}
                  {updateStatus !== 'checking' && updateStatus !== 'downloading' && 'Check for Updates'}
                </button>
              )}
            </div>
          </div>

          {updateStatus !== 'idle' && (
            <div className="mt-4 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950/40 border border-neutral-150 dark:border-neutral-800 text-xs">
              {updateStatus === 'checking' && (
                <p className="text-neutral-500 flex items-center gap-1.5 animate-pulse">
                  Checking GitHub releases for newer version logs...
                </p>
              )}
              {updateStatus === 'update-not-available' && (
                <p className="text-emerald-500 font-semibold">
                  ✓ Your system is up to date. You are running the latest version!
                </p>
              )}
              {updateStatus === 'update-available' && (
                <p className="text-blue-500 font-semibold animate-pulse">
                  Update found! Starting background download...
                </p>
              )}
              {updateStatus === 'download-progress' && (
                <div className="space-y-1">
                  <p className="text-blue-500 font-semibold">
                    Downloading update package... {updateProgress !== null ? `${updateProgress.toFixed(1)}%` : ''}
                  </p>
                  <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-neutral-900 dark:bg-white h-1.5 rounded-full transition-all duration-300" style={{ width: `${updateProgress || 0}%` }}></div>
                  </div>
                </div>
              )}
              {updateStatus === 'downloaded' && (
                <p className="text-emerald-600 dark:text-emerald-400 font-bold animate-pulse">
                  ✓ Update successfully downloaded! Click the restart button to apply the setup.
                </p>
              )}
              {updateStatus === 'error' && (
                <p className="text-red-500 font-semibold">
                  ⚠️ Update check failed: {updateError || 'Connection timed out.'}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Card 4: Unified Data Management Card */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="border-b border-neutral-100 pb-3 mb-4 dark:border-neutral-850">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-neutral-400" />
              Local Database Storage Backup & Restore
            </h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg bg-amber-50/40 p-4 border border-amber-250 dark:bg-amber-950/15 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5 flex-shrink-0" />
              <div>
                <span className="font-bold">Important Data Safety Guidance:</span>
                <p className="mt-1 leading-relaxed text-neutral-550 dark:text-neutral-400">
                  All databases are stored strictly on this system's disk partition. We recommend saving encrypted backup
                  ZIP files periodically to external media, such as a secure USB flash drive, to mitigate potential hardware failure data losses.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-neutral-150 p-4 bg-neutral-50/50 dark:border-neutral-800 dark:bg-neutral-950/20 space-y-4">
              <div className="max-w-md">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Backup Archive Password (Required for Encrypted Archives)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Provide a password to encrypt/decrypt ZIP exports"
                    value={passwordInput}
                    onChange={handlePasswordChange}
                    className="w-full rounded-lg border border-neutral-200 py-2 pl-3 pr-10 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-2.5 right-3 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-neutral-400 mt-1 leading-relaxed">
                  Used to generate AES-256 encrypted archives. Password must match exactly when restoring.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleBackup}
                  disabled={actionLoading}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 shadow-sm cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-500" />
                  Export Encrypted Backup
                </button>
                <button
                  type="button"
                  onClick={handleRestore}
                  disabled={actionLoading}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 shadow-sm cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-blue-500" />
                  Import / Restore Backup
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
