import React from 'react'
import { Printer, X } from 'lucide-react'
import { usePharmacyStore } from '../store/usePharmacyStore'

interface ReceiptItem {
  brand_name: string
  quantity: number
  splits: Array<{
    batch_number: string
    quantity: number
    selling_price: number // cents
  }>
}

interface ReceiptData {
  saleId: number
  sale_date: string
  patient_name: string | null
  doctor_name: string | null
  items: ReceiptItem[]
  subtotal: number // cents
  discount_type: 'flat' | 'percent' | 'none'
  discount_value: number // cents
  grand_total: number // cents
}

interface ReceiptModalProps {
  isOpen: boolean
  onClose: () => void
  data: ReceiptData
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, data }) => {
  const { pharmacyProfile } = usePharmacyStore()

  if (!isOpen) return null

  // Sensible default values if state is not resolved
  const profile = pharmacyProfile || {
    pharmacy_name: 'Arogya Local Pharmacy',
    address: 'Chabahil, Kathmandu',
    phone_number: '01-445566',
    pan_number: '',
    receipt_footer_message: 'Thank you for choosing Arogya! Get well soon.'
  }

  const formatCurrency = (cents: number) => {
    return `Rs. ${(cents / 100).toFixed(2)}`
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <>
      {/* On-Screen Modal Preview Overlay */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
        <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 animate-in fade-in zoom-in-95 duration-150">
          
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3 mb-4 dark:border-neutral-800">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
              <Printer className="h-4 w-4 text-neutral-500" />
              Thermal Print Preview
            </h3>
            <button
              onClick={onClose}
              className="rounded-md p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* On-screen Preview Box */}
          <div className="max-h-[360px] overflow-y-auto bg-neutral-50 p-4 rounded-lg border border-neutral-200 shadow-inner dark:bg-neutral-950 dark:border-neutral-850 font-mono text-[11px] text-neutral-850 dark:text-neutral-350 leading-relaxed">
            <div className="text-center font-bold text-neutral-950 dark:text-white text-xs mb-1">
              {profile.pharmacy_name.toUpperCase()}
            </div>
            <div className="text-center mb-3 text-neutral-500">
              <div>{profile.address} | Tel: {profile.phone_number}</div>
              {profile.pan_number && <div className="text-[10px] mt-0.5 font-bold">PAN No: {profile.pan_number}</div>}
            </div>
            
            <div className="border-b border-dashed border-neutral-300 pb-2 mb-2 dark:border-neutral-800">
              <div>Invoice No: #{data.saleId}</div>
              <div>Date: {data.sale_date}</div>
              {data.patient_name && <div>Patient: {data.patient_name}</div>}
              {data.doctor_name && <div>Doctor: {data.doctor_name}</div>}
            </div>

            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-dashed border-neutral-300 dark:border-neutral-800 text-neutral-950 dark:text-white font-bold">
                  <th className="py-1">Item</th>
                  <th className="py-1 text-center">Qty</th>
                  <th className="py-1 text-right">MRP</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item, idx) => (
                  <React.Fragment key={idx}>
                    <tr className="font-semibold text-neutral-900 dark:text-white">
                      <td className="py-1">{item.brand_name}</td>
                      <td className="py-1 text-center">{item.quantity}</td>
                      <td className="py-1 text-right">
                        {formatCurrency(
                          item.splits.reduce((sum, s) => sum + s.quantity * s.selling_price, 0)
                        )}
                      </td>
                    </tr>
                    {/* Render split batches underneath */}
                    {item.splits.map((s, sIdx) => (
                      <tr key={sIdx} className="text-[10px] text-neutral-500">
                        <td className="pl-2 pb-1" colSpan={3}>
                          └ Batch: {s.batch_number} ({s.quantity} units @ {formatCurrency(s.selling_price)} ea.)
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>

            <div className="border-t border-dashed border-neutral-300 pt-2 mt-2 dark:border-neutral-800 space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(data.subtotal)}</span>
              </div>
              {data.discount_value > 0 && (
                <div className="flex justify-between text-red-500 font-semibold">
                  <span>Discount</span>
                  <span>-{formatCurrency(data.discount_value)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-neutral-950 dark:text-white text-xs border-t border-dashed border-neutral-300 pt-1 mt-1 dark:border-neutral-800">
                <span>Grand Total</span>
                <span>{formatCurrency(data.grand_total)}</span>
              </div>
            </div>

            {profile.receipt_footer_message && (
              <div className="text-center mt-4 pt-2 border-t border-dashed border-neutral-300 dark:border-neutral-800 text-[10px] text-neutral-500 whitespace-pre-line leading-relaxed">
                {profile.receipt_footer_message}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300 cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print Receipt
            </button>
          </div>
        </div>
      </div>

      {/* Hidden Print-Only Container (Rendered on document root) */}
      <div id="print-receipt-root" className="hidden">
        <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', marginBottom: '4px' }}>
          {profile.pharmacy_name.toUpperCase()}
        </div>
        <div style={{ textAlign: 'center', fontSize: '11px', marginBottom: '10px' }}>
          <div>{profile.address} | Tel: {profile.phone_number}</div>
          {profile.pan_number && <div style={{ fontSize: '10px', marginTop: '2px', fontWeight: 'bold' }}>PAN No: {profile.pan_number}</div>}
        </div>

        <div style={{ borderBottom: '1px dashed black', paddingBottom: '6px', marginBottom: '6px', fontSize: '11px' }}>
          <div>Invoice No: #{data.saleId}</div>
          <div>Date: {data.sale_date}</div>
          {data.patient_name && <div>Patient: {data.patient_name}</div>}
          {data.doctor_name && <div>Doctor: {data.doctor_name}</div>}
        </div>

        <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px dashed black', fontWeight: 'bold' }}>
              <th style={{ padding: '4px 0' }}>Item</th>
              <th style={{ padding: '4px 0', textAlign: 'center' }}>Qty</th>
              <th style={{ padding: '4px 0', textAlign: 'right' }}>MRP</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, idx) => (
              <React.Fragment key={idx}>
                <tr style={{ fontWeight: 'bold' }}>
                  <td style={{ padding: '4px 0' }}>{item.brand_name}</td>
                  <td style={{ padding: '4px 0', textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ padding: '4px 0', textAlign: 'right' }}>
                    {formatCurrency(
                      item.splits.reduce((sum, s) => sum + s.quantity * s.selling_price, 0)
                    )}
                  </td>
                </tr>
                {item.splits.map((s, sIdx) => (
                  <tr key={sIdx} style={{ fontSize: '10px', color: '#555' }}>
                    <td style={{ padding: '2px 0 2px 10px' }} colSpan={3}>
                      - Batch: {s.batch_number} ({s.quantity} units @ {formatCurrency(s.selling_price)})
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>

        <div style={{ borderTop: '1px dashed black', paddingTop: '6px', marginTop: '10px', fontSize: '11px' }}>
          <div style={{ display: 'flex', justifyContent: 'between', marginBottom: '2px' }}>
            <span>Subtotal:</span>
            <span style={{ float: 'right' }}>{formatCurrency(data.subtotal)}</span>
          </div>
          {data.discount_value > 0 && (
            <div style={{ display: 'flex', justifyContent: 'between', marginBottom: '2px', fontWeight: 'bold' }}>
              <span>Discount:</span>
              <span style={{ float: 'right' }}>-{formatCurrency(data.discount_value)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'between', borderTop: '1px dashed black', paddingTop: '4px', marginTop: '4px', fontWeight: 'bold', fontSize: '13px' }}>
            <span>Grand Total:</span>
            <span style={{ float: 'right' }}>{formatCurrency(data.grand_total)}</span>
          </div>
        </div>

        {profile.receipt_footer_message && (
          <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '10px', borderTop: '1px dashed black', paddingTop: '10px', whiteSpace: 'pre-line', lineHeight: '1.4' }}>
            {profile.receipt_footer_message}
          </div>
        )}
      </div>
    </>
  )
}
