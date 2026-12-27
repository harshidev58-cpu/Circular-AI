'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Camera, AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck, RefreshCw, Zap, Upload } from 'lucide-react'
import Navbar from '@/components/Navbar'
import { simulatedBatteries } from '@/src/data/batteries'

export default function ScanPage() {
  const router = useRouter()
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)
  const [scannedResult, setScannedResult] = useState<string | null>(null)
  const [scanStatus, setScanStatus] = useState<string>('Initializing optical camera...')
  const scannerRef = useRef<any>(null)
  const isScanningRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function extractBatteryId(text: string): string {
    const trimmed = text.trim()
    try {
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        const url = new URL(trimmed)
        const id = url.searchParams.get('id')
        if (id) return id
      }
    } catch {
      // Fall through to regex
    }
    const paramMatch = trimmed.match(/[?&]id=([^&#]+)/)
    if (paramMatch && paramMatch[1]) {
      return decodeURIComponent(paramMatch[1])
    }
    const batteryCodeMatch = trimmed.match(/(IND-EVB-\d+)/i)
    if (batteryCodeMatch && batteryCodeMatch[1]) {
      return batteryCodeMatch[1].toUpperCase()
    }
    return trimmed
  }

  const handleSuccessfulScan = useCallback(async (decodedText: string) => {
    if (!isScanningRef.current) return
    isScanningRef.current = false
    setScannedResult(decodedText)
    setScanStatus('CircularTag recognized! Redirecting to Passport...')

    try {
      if (scannerRef.current) {
        await scannerRef.current.stop()
      }
    } catch (e) {
      // Ignore stop errors on unmount
    }

    const batteryId = extractBatteryId(decodedText)
    setTimeout(() => {
      router.push(`/passport?id=${encodeURIComponent(batteryId)}`)
    }, 700)
  }, [router])

  useEffect(() => {
    let mounted = true

    async function startScanner() {
      try {
        const { Html5Qrcode } = await import('html5-qrcode')
        if (!mounted) return

        const html5QrCode = new Html5Qrcode('circular-qr-reader')
        scannerRef.current = html5QrCode

        const scanConfig = {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        }
        const onSuccess = (decodedText: string) => {
          if (mounted) {
            handleSuccessfulScan(decodedText)
          }
        }
        const onMiss = () => {
          // Ignore standard frame miss errors
        }

        try {
          let statusLabel = 'Point camera at CircularTag QR code'
          try {
            await html5QrCode.start(
              { facingMode: 'environment' },
              scanConfig,
              onSuccess,
              onMiss
            )
          } catch (envErr: any) {
            const envMsg = (envErr?.message || String(envErr)).toLowerCase()
            if (
              envMsg.includes('permission') ||
              envMsg.includes('denied') ||
              envMsg.includes('notallowederror')
            ) {
              throw envErr
            }
            // Fall back to front ('user') webcam or first available camera
            try {
              await html5QrCode.start(
                { facingMode: 'user' },
                scanConfig,
                onSuccess,
                onMiss
              )
              statusLabel = 'Point camera at CircularTag QR code (fallback camera active)'
            } catch {
              const cameras = await Html5Qrcode.getCameras()
              if (!cameras || cameras.length === 0) {
                throw envErr
              }
              await html5QrCode.start(cameras[0].id, scanConfig, onSuccess, onMiss)
              statusLabel = 'Point camera at CircularTag QR code (fallback camera active)'
            }
          }
          if (mounted) {
            isScanningRef.current = true
            setIsInitializing(false)
            setScanStatus(statusLabel)
          }
        } catch (cameraErr: any) {
          if (!mounted) return
          setIsInitializing(false)
          const errorMsg = cameraErr?.message || String(cameraErr)
          if (
            errorMsg.toLowerCase().includes('permission') ||
            errorMsg.toLowerCase().includes('denied') ||
            errorMsg.toLowerCase().includes('notallowederror')
          ) {
            setCameraError(
              'Camera permission was denied. Please allow camera access in your browser or device settings.'
            )
          } else if (
            errorMsg.toLowerCase().includes('notfounderror') ||
            errorMsg.toLowerCase().includes('no device') ||
            errorMsg.toLowerCase().includes('devicesnotfound')
          ) {
            setCameraError(
              'No physical camera was detected on this device. You can simulate an instant scan below.'
            )
          } else {
            setCameraError(
              'Unable to access camera. You can simulate an instant CircularTag scan below.'
            )
          }
        }
      } catch (err: any) {
        if (!mounted) return
        setIsInitializing(false)
        setCameraError('Unable to load optical scanner engine. Please use the simulated scan buttons below.')
      }
    }

    startScanner()

    return () => {
      mounted = false
      if (scannerRef.current && isScanningRef.current) {
        isScanningRef.current = false
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear())
          .catch(() => {})
      }
    }
  }, [handleSuccessfulScan])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const { Html5Qrcode } = await import('html5-qrcode')
      const html5QrCode = new Html5Qrcode('circular-file-scanner-temp')
      const result = await html5QrCode.scanFile(file, true)
      handleSuccessfulScan(result)
    } catch (err) {
      alert('Could not decode a QR code from this image. Please try another image or use simulated scan.')
    }
  }

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-neutral-100">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/passport"
            className="inline-flex items-center space-x-2 text-xs font-semibold text-neutral-300 hover:text-[#F28C1E] transition-smooth"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Battery Passport</span>
          </Link>
          <span className="text-xs font-medium text-neutral-400">CircularTag Optical Scanner</span>
        </div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#2B2B2B] border border-white/10 text-[#F28C1E] text-xs font-bold uppercase tracking-wider mb-3">
            <Camera className="w-3.5 h-3.5" />
            <span>Optical Identity Verification</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-2">
            Scan <span className="text-[#F28C1E]">CircularTag</span>
          </h1>
          <p className="text-neutral-300 text-sm max-w-xl mx-auto">
            Scan physical battery QR tags in recycling depots or charging facilities to retrieve real-time state of health, rule triage, and lifecycle history.
          </p>
        </motion.div>

        {/* Main Scanner Box */}
        <div className="bg-[#2B2B2B] rounded-2xl p-6 md:p-8 shadow-card border border-white/10 mb-8">
          <div className="max-w-md mx-auto">
            {/* Viewport Frame */}
            <div className="relative rounded-2xl overflow-hidden bg-[#141414] aspect-square flex flex-col items-center justify-center border border-white/15 shadow-inner">
              {/* html5-qrcode reader element */}
              <div
                id="circular-qr-reader"
                className={`w-full h-full ${cameraError ? 'hidden' : 'block'}`}
              />

              {/* Temp container for file scanning */}
              <div id="circular-file-scanner-temp" className="hidden" />

              {/* Overlay guides if scanning */}
              {!cameraError && !scannedResult && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-60 h-60 border-2 border-white/25 rounded-2xl relative animate-pulse">
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-[#F28C1E] rounded-tl"></div>
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-[#F28C1E] rounded-tr"></div>
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-[#F28C1E] rounded-bl"></div>
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-[#F28C1E] rounded-br"></div>
                  </div>
                </div>
              )}

              {/* Initializing indicator */}
              {isInitializing && !cameraError && (
                <div className="absolute inset-0 bg-[#1B1B1B]/85 flex flex-col items-center justify-center text-white p-6 text-center">
                  <RefreshCw className="w-8 h-8 animate-spin text-[#F28C1E] mb-3" />
                  <p className="text-sm font-medium">Requesting camera telemetry...</p>
                </div>
              )}

              {/* Camera Error Message */}
              {cameraError && (
                <div className="absolute inset-0 bg-[#1B1B1B]/95 flex flex-col items-center justify-center text-white p-6 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#F28C1E]/15 text-[#F28C1E] border border-[#F28C1E]/30 flex items-center justify-center mb-4">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-extrabold mb-2">Camera Access Unavailable</h3>
                  <p className="text-xs text-neutral-300 leading-relaxed mb-5 max-w-xs">
                    {cameraError}
                  </p>
                  <p className="text-[11px] text-[#F28C1E] font-medium">
                    Use QR image upload or simulated tag selection below to test the full passport flow.
                  </p>
                </div>
              )}

              {/* Successful Scan Overlay */}
              {scannedResult && (
                <div className="absolute inset-0 bg-emerald-950/90 flex flex-col items-center justify-center text-white p-6 text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-3" />
                  <h3 className="text-lg font-extrabold">Tag Verified</h3>
                  <p className="font-mono text-sm text-emerald-200 mt-1">{extractBatteryId(scannedResult)}</p>
                  <p className="text-xs text-emerald-300/80 mt-3 animate-pulse">
                    Routing to Digital Battery Passport...
                  </p>
                </div>
              )}
            </div>

            {/* Status indicator + Upload QR Image button */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-300">
              <span className="flex items-center space-x-1.5">
                <span className={`w-2 h-2 rounded-full ${cameraError ? 'bg-rose-500' : 'bg-[#F28C1E] animate-pulse'}`}></span>
                <span>{scanStatus}</span>
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#1B1B1B] hover:bg-neutral-800 border border-[#F28C1E]/50 text-[#F28C1E] font-semibold transition-smooth"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload QR Image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>
          </div>
        </div>

        {/* Quick Simulated Scan Section */}
        <div className="bg-[#2B2B2B] rounded-2xl p-6 md:p-8 shadow-card border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-white">Simulate Tag Scan</h2>
              <p className="text-xs text-neutral-400">
                Click any simulated battery pack below to emulate an instant physical tag scan:
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#F28C1E]/15 text-[#F28C1E] border border-[#F28C1E]/30 text-xs font-bold">
              Instant Demo
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {simulatedBatteries.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  setScannedResult(b.id)
                  setTimeout(() => {
                    router.push(`/passport?id=${b.id}`)
                  }, 300)
                }}
                className="p-3.5 rounded-2xl border border-white/10 hover:border-[#F28C1E] bg-[#1B1B1B] hover:bg-[#1B1B1B]/80 text-left transition-smooth group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-white group-hover:text-[#F28C1E]">
                      {b.id}
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/10 text-neutral-300">
                      {b.chemistry}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400">SoH: {b.soh}% • {b.cycles} cycles</p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-[#F28C1E]">
                  <span className="font-semibold">Simulate Scan</span>
                  <span className="group-hover:translate-x-1 transition-transform">&rarr;</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
