# Razorpay setup

On Render's scnswf backend, add these private environment variables:

```env
PAYMENT_MODE=test
RAZORPAY_KEY_ID=rzp_test_REPLACE_WITH_YOUR_KEY_ID
RAZORPAY_KEY_SECRET=REPLACE_WITH_YOUR_SECRET
RAZORPAY_WEBHOOK_SECRET=REPLACE_WITH_A_SEPARATE_RANDOM_SECRET
DATA_STORE=firebase
```

Retain the existing Firebase credentials. Never commit credentials or put secrets in VITE variables. Local development may use local storage; hosted payments require Firebase. Missing/mismatched keys fail closed.

In Razorpay Test Mode enable automatic payment capture. Add a webhook URL:
`https://scnswf.onrender.com/api/v1/donations/webhook/razorpay`
Subscribe to `payment.captured` and `order.paid`. Use the same webhook secret as Render. Deploy the backend and frontend. Vercel's `VITE_API_BASE_URL` should be `https://scnswf.onrender.com/api/v1`.

Use Razorpay's official test payment details to exercise success, failure, cancellation and delayed confirmation. Confirm captured payment status in Razorpay and a TEST acknowledgement in the website. Test donations appear in the admin list, but are excluded from fundraising summary totals. No test payment is a tax receipt. Monthly recurring donations are not implemented.

For Live Mode later: complete Razorpay activation, replace both API keys with live credentials, set PAYMENT_MODE=live, configure a live webhook with its separate secret and automatic capture, then redeploy. Keep historical test records marked as test. Reconcile payments and refunds in the Razorpay Dashboard; refund processing/reconciliation in this app is not implemented. The app blocks simulated refunds and manual status overrides for gateway orders.

Provider references are saved before checkout is returned. The backend checks the signature against its saved order, then checks captured status, amount, currency and order through Razorpay's API. Webhook signatures use the original request bytes. Repeated confirmations update one donation rather than adding totals.
