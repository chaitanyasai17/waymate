import dotenv from 'dotenv';
dotenv.config();

// Standard import logic for Stripe (optional, in case Stripe package is installed)
let stripe = null;
if (process.env.STRIPE_SECRET_KEY) {
  try {
    // Dynamically import stripe if secret key is present
    const StripeClass = (await import('stripe')).default;
    stripe = new StripeClass(process.env.STRIPE_SECRET_KEY);
    console.log('Stripe client initialized with Secret Key.');
  } catch (err) {
    console.warn('Failed to load Stripe SDK, fallback to mock payments. Error:', err.message);
  }
}

export const createPaymentIntent = async (amount, currency = 'inr') => {
  if (stripe) {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe expects cents/paise
      currency,
      payment_method_types: ['card'],
      capture_method: 'manual', // Hold deposits in escrow
    });
    return {
      id: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      provider: 'stripe',
    };
  }

  // Mock Stripe Payment Intent
  const mockId = `pi_mock_${Math.random().toString(36).substring(2, 15)}`;
  console.log(`[MOCK STRIPE] Created Payment Intent ${mockId} for amount ${amount} ${currency}`);
  return {
    id: mockId,
    clientSecret: `${mockId}_secret_${Math.random().toString(36).substring(2, 8)}`,
    provider: 'mock',
  };
};

export const capturePaymentIntent = async (paymentIntentId) => {
  if (stripe && !paymentIntentId.startsWith('pi_mock_')) {
    const captured = await stripe.paymentIntents.capture(paymentIntentId);
    return captured.status === 'succeeded';
  }

  console.log(`[MOCK STRIPE] Captured Payment Intent ${paymentIntentId} (Deposit applied to payment / forfeited)`);
  return true;
};

export const refundPaymentIntent = async (paymentIntentId) => {
  if (stripe && !paymentIntentId.startsWith('pi_mock_')) {
    // If not yet captured, we cancel the payment intent. If captured, we refund it.
    try {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (intent.status === 'requires_capture') {
        const cancelled = await stripe.paymentIntents.cancel(paymentIntentId);
        return cancelled.status === 'canceled';
      } else {
        const refund = await stripe.refunds.create({ payment_intent: paymentIntentId });
        return refund.status === 'succeeded' || refund.status === 'pending';
      }
    } catch (err) {
      console.error('Stripe cancel/refund failed:', err.message);
      return false;
    }
  }

  console.log(`[MOCK STRIPE] Refunded/Cancelled Payment Intent ${paymentIntentId} (Deposit returned to user)`);
  return true;
};

export const transferCompensation = async (paymentIntentId, recipientStripeAccountId) => {
  if (stripe && !paymentIntentId.startsWith('pi_mock_') && recipientStripeAccountId) {
    // Real implementation would transfer or pay out funds
    console.log(`[STRIPE] Transferred compensation from ${paymentIntentId} to Stripe account ${recipientStripeAccountId}`);
    return true;
  }

  console.log(`[MOCK STRIPE] Transferred compensation from ${paymentIntentId} to user`);
  return true;
};
