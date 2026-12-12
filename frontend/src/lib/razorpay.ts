import type { VerifyPaymentPayload } from '../api/donations'
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown> & { handler: (response: VerifyPaymentPayload) => void }) => {
      open(): void
      on(event: string, handler: () => void): void
    }
  }
}
let loading: Promise<void> | undefined
export function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  if (loading) return loading
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = window.setTimeout(() => fail(), 15000)
    const fail = () => { window.clearTimeout(timeout); script.remove(); loading = undefined; reject(new Error('Checkout failed to load')) }
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => { window.clearTimeout(timeout); if (window.Razorpay) resolve(); else fail() }
    script.onerror = fail
    document.head.appendChild(script)
  })
  return loading
}
