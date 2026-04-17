async function getPayPalAccessToken() {
  const {
    PAYPAL_CLIENT_ID,
    PAYPAL_CLIENT_SECRET,
    PAYPAL_BASE_URL = 'https://api-m.sandbox.paypal.com',
  } = process.env;

  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    const err = new Error('PayPal credentials missing: set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET');
    err.statusCode = 500;
    throw err;
  }

  const basicAuth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');

  const res = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`PayPal token request failed (${res.status}): ${text}`);
    err.statusCode = 502;
    throw err;
  }

  const data = await res.json();
  return data.access_token;
}

async function paypalCreateOrder({ amountHKD, referenceId }) {
  const {
    PAYPAL_BASE_URL = 'https://api-m.sandbox.paypal.com',
  } = process.env;

  const accessToken = await getPayPalAccessToken();

  // NOTE: PayPal supports limited currencies; HKD is supported.
  const payload = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: String(referenceId),
        amount: {
          currency_code: 'HKD',
          value: Number(amountHKD).toFixed(2),
        },
      },
    ],
  };

  const res = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`PayPal create order failed (${res.status})`);
    err.statusCode = 502;
    err.details = json;
    throw err;
  }

  return json;
}

async function paypalCaptureOrder(paypalOrderId) {
  const {
    PAYPAL_BASE_URL = 'https://api-m.sandbox.paypal.com',
  } = process.env;

  const accessToken = await getPayPalAccessToken();
  const res = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`PayPal capture failed (${res.status})`);
    err.statusCode = 502;
    err.details = json;
    throw err;
  }

  return json;
}

module.exports = { paypalCreateOrder, paypalCaptureOrder };

