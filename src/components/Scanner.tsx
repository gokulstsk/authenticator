import { useEffect, useRef, useState } from 'react'
import { BrowserCodeReader, BrowserQRCodeReader } from '@zxing/browser'
import type { IScannerControls } from '@zxing/browser'
import { decodeQrFile } from '../lib/qrfile.ts'
import { Icon } from './Icons.tsx'

type ScannerProps = {
  onClose: () => void
  onText: (text: string) => boolean
  onManual: () => void
  onReject: (message: string) => void
}

export function Scanner({ onClose, onText, onManual, onReject }: ScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const onTextRef = useRef(onText)
  const onRejectRef = useRef(onReject)
  const [error, setError] = useState<string | null>(null)
  const [torchOn, setTorchOn] = useState(false)
  const [torchOk, setTorchOk] = useState(false)
  const [canFlip, setCanFlip] = useState(false)
  const [deviceId, setDeviceId] = useState<string | undefined>(undefined)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    onTextRef.current = onText
    onRejectRef.current = onReject
  })

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let stopped = false
    let controls: IScannerControls | undefined
    const reader = new BrowserQRCodeReader()
    const last = { text: '', at: 0 }

    reader
      .decodeFromVideoDevice(deviceId, video, (result, _error, ctrl) => {
        if (stopped || !result) return
        const text = result.getText().trim()
        if (!text) return
        if (text === last.text && Date.now() - last.at < 1800) return
        last.text = text
        last.at = Date.now()
        if (!text.startsWith('otpauth://') && !text.startsWith('otpauth-migration://')) {
          onRejectRef.current('That QR code is not an authenticator setup key.')
          return
        }
        if (!onTextRef.current(text)) return
        stopped = true
        ctrl.stop()
      })
      .then((ctrl) => {
        if (stopped) {
          ctrl.stop()
          return
        }
        controls = ctrl
        const stream = video.srcObject
        if (stream instanceof MediaStream) {
          const track = stream.getVideoTracks()[0] ?? null
          trackRef.current = track
          setTorchOk(!!track && BrowserCodeReader.mediaStreamIsTorchCompatibleTrack(track))
        }
        return BrowserCodeReader.listVideoInputDevices()
      })
      .then((devices) => {
        if (!stopped && devices) setCanFlip(devices.length > 1)
      })
      .catch((caught: unknown) => {
        if (!stopped) setError(cameraMessage(caught))
      })

    return () => {
      stopped = true
      controls?.stop()
      BrowserCodeReader.releaseAllStreams()
    }
  }, [deviceId])

  async function toggleTorch() {
    const track = trackRef.current
    if (!track) return
    const next = !torchOn
    try {
      await BrowserCodeReader.mediaStreamSetTorch(track, next)
      setTorchOn(next)
    } catch {
      setTorchOk(false)
    }
  }

  async function flip() {
    const devices = await BrowserCodeReader.listVideoInputDevices()
    if (devices.length < 2) return
    const current = trackRef.current?.getSettings().deviceId
    const index = devices.findIndex((device) => device.deviceId === current)
    const next = devices[(index + 1) % devices.length]
    if (next) setDeviceId(next.deviceId)
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    try {
      const text = (await decodeQrFile(file)).trim()
      if (!text.startsWith('otpauth://') && !text.startsWith('otpauth-migration://')) {
        onReject('No authenticator setup code was found in that image.')
        return
      }
      onText(text)
    } catch (caught) {
      setError(caught instanceof Error && caught.message.startsWith('That image') ? caught.message : 'No QR code was found in that image.')
    }
  }

  return (
    <div className="scanner">
      <header>
        <button type="button" className="icon-btn" aria-label="Close scanner" onClick={onClose}>
          <Icon name="close" />
        </button>
        <h1>Scan a QR code</h1>
        {canFlip ? (
          <button type="button" className="icon-btn" aria-label="Switch camera" onClick={() => void flip()}>
            <Icon name="flip" />
          </button>
        ) : null}
        <button
          type="button"
          className="icon-btn"
          aria-label={torchOn ? 'Turn flash off' : 'Turn flash on'}
          aria-pressed={torchOn}
          disabled={!torchOk}
          onClick={() => void toggleTorch()}
        >
          <Icon name="flash" />
        </button>
      </header>
      <div className="stage-cam">
        <video ref={videoRef} muted autoPlay playsInline />
        <div className="finder-wrap">
          <div className="finder">
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
      <footer>
        <p>Scanning stays on this device. Camera images are not saved or uploaded.</p>
        {error ? <p className="scan-error">{error}</p> : null}
        <div className="scan-actions">
          <button type="button" className="btn tonal" onClick={() => fileRef.current?.click()}>
            Upload QR image
          </button>
          <button type="button" className="btn ghost light" onClick={onManual}>
            Enter a setup key
          </button>
        </div>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept="image/*"
          onChange={(event) => {
            void onFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </footer>
    </div>
  )
}

function cameraMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'Camera permission is blocked. Allow it in the browser, upload a QR image, or enter a setup key.'
    }
    if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') {
      return 'No camera was found. Upload a QR image or enter a setup key.'
    }
    if (error.name === 'NotReadableError') return 'The camera is being used by another app.'
  }
  return 'The camera could not be started.'
}
