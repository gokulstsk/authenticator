import { BrowserQRCodeReader } from '@zxing/browser'

const MAX_QR_BYTES = 12 * 1024 * 1024

export async function decodeQrFile(file: File): Promise<string> {
  if (file.size > MAX_QR_BYTES) throw new Error('That image is too large. Use one under 12 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const reader = new BrowserQRCodeReader()
    const result = await reader.decodeFromImageElement(image)
    return result.getText()
  } finally {
    URL.revokeObjectURL(url)
  }
}
