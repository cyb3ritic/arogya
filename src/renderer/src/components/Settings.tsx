import React, { useState, useEffect } from 'react'
import { usePharmacyStore } from '../store/usePharmacyStore'
import {
  Settings as SettingsIcon,
  Shield,
  Download,
  Upload,
  AlertTriangle,
  Sun,
  Moon,
  RefreshCw,
  Store
} from 'lucide-react'

interface PromptModalProps {
  title: string
  message: string
  placeholder: string
  defaultValue: string
  allowSkip: boolean
  onConfirm: (value: string) => void
  onCancel: () => void
}

const PromptModal: React.FC<PromptModalProps> = ({
  title,
  message,
  placeholder,
  defaultValue,
  allowSkip,
  onConfirm,
  onCancel
}) => {
  const [inputValue, setInputValue] = useState(defaultValue)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onConfirm(inputValue)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
      <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-[#ffffff] p-6 shadow-xl dark:border-neutral-800 dark:bg-[#1e293b] animate-in fade-in zoom-in-95 duration-150">
        <h3 className="text-base font-bold text-neutral-900 dark:text-white">{title}</h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2">{message}</p>
        
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <input
            type="text"
            autoFocus
            placeholder={placeholder}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs shadow-sm outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
          />
          
          <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
            <button
              type="button"
              onClick={onCancel}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
            >
              {allowSkip && inputValue.trim() === '' ? 'Skip / Continue' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export const Settings: React.FC = () => {
  const {
    theme,
    toggleTheme,
    showToast,
    pharmacyProfile,
    updatePharmacyProfile
  } = usePharmacyStore()

  // Local state for backup
  const [actionLoading, setActionLoading] = useState(false)
  const [appVersion, setAppVersion] = useState('v1.0.0')
  const [promptConfig, setPromptConfig] = useState<{
    isOpen: boolean
    title: string
    message: string
    placeholder: string
    defaultValue: string
    allowSkip: boolean
    onConfirm: (value: string) => void
    onCancel: () => void
  } | null>(null)

  const showPrompt = (config: {
    title: string
    message: string
    placeholder: string
    defaultValue: string
    allowSkip: boolean
    onConfirm: (value: string) => void
    onCancel: () => void
  }) => {
    setPromptConfig({ ...config, isOpen: true })
  }

  // Load app version dynamically
  useEffect(() => {
    if (window.api && window.api.getAppVersion) {
      window.api.getAppVersion().then((v) => setAppVersion(`v${v}`))
    }
  }, [])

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

  const handleBackup = () => {
    showPrompt({
      title: 'Encrypt Database Backup',
      message: 'Enter a passphrase to encrypt the backup data. You can leave it empty to skip encryption.',
      placeholder: 'Enter passphrase...',
      defaultValue: '',
      allowSkip: true,
      onConfirm: async (passphrase) => {
        setPromptConfig(null)
        setActionLoading(true)
        try {
          const result = await window.api.backupDbDialog(passphrase)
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
      },
      onCancel: () => {
        setPromptConfig(null)
      }
    })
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
      const fileResult = await window.api.selectBackupFile()
      if (!fileResult.success) {
        if (fileResult.reason !== 'cancelled') {
          showToast(`Restore failed: ${fileResult.reason}`, 'error')
        }
        setActionLoading(false)
        return
      }

      const { filePath, isEncrypted } = fileResult
      if (!filePath) {
        setActionLoading(false)
        return
      }

      if (isEncrypted) {
        setActionLoading(false)
        showPrompt({
          title: 'Decrypt Database Backup',
          message: 'This backup is encrypted. Please enter the password to decrypt and restore it:',
          placeholder: 'Enter password...',
          defaultValue: '',
          allowSkip: false,
          onConfirm: async (passphrase) => {
            setPromptConfig(null)
            setActionLoading(true)
            try {
              const restoreResult = await window.api.restoreDb(filePath, passphrase)
              if (restoreResult.success) {
                alert(
                  'Database restored successfully. The application will now reload to rebuild the memory indices.'
                )
                window.location.reload()
              } else {
                showToast(`Restore failed: ${restoreResult.reason}. Check if the password is correct.`, 'error')
              }
            } catch (err: any) {
              showToast(`Restore failed: ${err.message}. Make sure your encryption password is matching.`, 'error')
            } finally {
              setActionLoading(false)
            }
          },
          onCancel: () => {
            setPromptConfig(null)
          }
        })
      } else {
        const restoreResult = await window.api.restoreDb(filePath, '')
        if (restoreResult.success) {
          alert(
            'Database restored successfully. The application will now reload to rebuild the memory indices.'
          )
          window.location.reload()
        } else {
          showToast(`Restore failed: ${restoreResult.reason}`, 'error')
        }
        setActionLoading(false)
      }
    } catch (err: any) {
      showToast(`Restore failed: ${err.message}`, 'error')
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
    <div className="space-y-6 max-w-3xl">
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
                className="btn-primary cursor-pointer"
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
            className="btn-secondary gap-1.5 cursor-pointer"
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
                Current Version: <span className="font-mono text-neutral-500 dark:text-neutral-400">{appVersion}</span>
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
                  className="btn-primary cursor-pointer bg-emerald-600 dark:bg-emerald-600 border-emerald-600 dark:border-emerald-600 animate-pulse"
                >
                  Restart & Update
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCheckForUpdates}
                  disabled={updateStatus === 'checking' || updateStatus === 'downloading'}
                  className="btn-secondary gap-1.5 cursor-pointer"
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

            <div className="rounded-lg border border-neutral-150 p-4 bg-neutral-50/50 dark:border-neutral-800 dark:bg-neutral-950/20">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleBackup}
                  disabled={actionLoading}
                  className="btn-secondary flex-1 gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-500" />
                  Export Encrypted Backup
                </button>
                <button
                  type="button"
                  onClick={handleRestore}
                  disabled={actionLoading}
                  className="btn-secondary flex-1 gap-1.5 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-blue-500" />
                  Import / Restore Backup
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {promptConfig && promptConfig.isOpen && (
        <PromptModal
          title={promptConfig.title}
          message={promptConfig.message}
          placeholder={promptConfig.placeholder}
          defaultValue={promptConfig.defaultValue}
          allowSkip={promptConfig.allowSkip}
          onConfirm={promptConfig.onConfirm}
          onCancel={promptConfig.onCancel}
        />
      )}
    </div>
  )
}
