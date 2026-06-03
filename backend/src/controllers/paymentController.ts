import { Request, Response } from 'express'
import Stripe from 'stripe';
import { generateReceiptPDF } from '../utils/receiptGen';
import { addObject } from '../utils/s3';
import { OrderService } from '../services/OrderService';
import { RestaurantService } from '../services/RestaurantService';
import { UserService } from '../services/UserService';
import jwt from 'jsonwebtoken'
require("dotenv").config();

const stripe = require("stripe")(process.env.STRIPE_SK);

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'

const order_service = new OrderService();
const restaurant_service = new RestaurantService()
const user_service = new UserService()

export const createConnectionToken = async (req: Request, res: Response) => {
  try {
    const stripe_account_id = (req as any).user?.stripe_account_id
    console.log('Creating connection token for:', stripe_account_id)
    let conToken = await stripe.terminal.connectionTokens.create(
      {},
      { stripeAccount: stripe_account_id }
    );
    console.log('Connection token:', conToken.secret.substring(0, 20)) // first 20 chars
    return res.status(201).json({ secret: conToken.secret })
  } catch (err: unknown) {
    if (err instanceof Stripe.errors.StripeError) {
      return res.status(err.statusCode ?? 400).json({
        type: err.type,
        code: err.code,
        message: err.message,
        decline_code: err.decline_code,
        doc_url: err.doc_url,
      });
    }
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
}

export const createPaymentIntent = async (req: Request, res: Response) => {
  const tip = req.body.tip
  const amount = req.body.amount
  const stripe_account_id = (req as any).user?.stripe_account_id
  console.log('createPaymentIntent stripe_account_id:', stripe_account_id) // add this
  console.log('createPaymentIntent user:', (req as any).user) // add this
  console.log("Stripe amount:", amount + tip);
  try {
    const intent = await stripe.paymentIntents.create({
      amount: amount + tip,
      currency: 'usd',
      payment_method_types: ['card_present'],
      capture_method: 'automatic',
      payment_method_options: {
        card_present: {
          capture_method: 'manual_preferred'
        }
      },
      application_fee_amount: 0, // your platform's cut, 0 for now
      metadata: {
        base_amount: amount,
        tip_amount: tip,
      }
    }, {
      stripeAccount: stripe_account_id, // creates it directly on their account
    });

    return res.status(201).json(intent);
  } catch (err: unknown) {
    if (err instanceof Stripe.errors.StripeError) {
      return res.status(err.statusCode ?? 400).json({
        type: err.type,
        code: err.code,
        message: err.message,
        decline_code: err.decline_code,
        doc_url: err.doc_url,
      });
    }
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
}


export const capturePaymentIntent = async (req: Request, res: Response) => {
  try {
    const stripe_account_id = (req as any).user?.stripe_account_id
    const intent = await stripe.paymentIntents.capture(req.body.id, {}, {
      stripeAccount: stripe_account_id,
    });
    return res.status(201).json(intent)
  } catch (err: unknown) {
    if (err instanceof Stripe.errors.StripeError) {
      return res.status(err.statusCode ?? 400).json({
        type: err.type,
        code: err.code,
        message: err.message,
        decline_code: err.decline_code,
        doc_url: err.doc_url,
      });
    }
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
}

export const sendReceipt = async (req: Request, res: Response) => {
  try {
    const { paymentIntentId, email } = req.body
    const stripe_account_id = (req as any).user?.stripe_account_id
    const restaurantId = (req as any).user?.restaurantId ?? get_res_id(req)

    console.log(req.body.tip)

    if (!paymentIntentId || !email) {
      return res.status(400).json({ code: "BadParams", message: "Missing params" })
    }
    if (!restaurantId || Number.isNaN(Number(restaurantId))) {
      return res.status(400).json({ code: "BadParams", message: "Missing restaurant context" })
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(
      paymentIntentId,
      {},
      { stripeAccount: stripe_account_id }
    )

    if (!paymentIntent) {
      return res.status(400).json({ code: "BadPaymentIntent", message: "PaymentIntent does not exist" })
    }

    const chargeId = paymentIntent.latest_charge

    if (!chargeId) {
      return res.status(400).json({ code: "BadCharge", message: "No charge for this payment" })
    }

    const charge = await stripe.charges.retrieve(
      chargeId,
      {},
      { stripeAccount: stripe_account_id }
    )

    await stripe.charges.update(
      chargeId,
      {
        receipt_email: email,
        description: paymentIntent.description || 'Purchase',
      },
      { stripeAccount: stripe_account_id }
    );

    const receiptURL = charge.receipt_url

    const pdfBuffer = await generateReceiptPDF({
      customerEmail: email,
      date: new Date().toLocaleDateString(),
      total: req.body.total,
      currency: paymentIntent.currency,
      items: req.body.order.items,
      tax: req.body.tax,
      tip: req.body.tip
    })

    const key = `receipts/${crypto.randomUUID()}`
    const recUrl = await addObject(key, 'application/pdf', pdfBuffer)

    console.log(recUrl)

    const item = await order_service.updateOrder({
      id: req.body.order.id,
      recUrl: recUrl
    }, Number(restaurantId))

    console.log(item)

    return res.status(200).json({
      receipt_url: receiptURL,
      receipt_pdf: recUrl,
      message: "Since we are in testing mode, emails cannot be sent."
    })

  } catch (err: unknown) {
    if (err instanceof Stripe.errors.StripeError) {
      return res.status(err.statusCode ?? 400).json({
        type: err.type,
        code: err.code,
        message: err.message,
        decline_code: err.decline_code,
        doc_url: err.doc_url,
      });
    }
    console.log(err)
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
}

export const checkStripeAccount = async (req: Request, res: Response) => {
  try {
    const { id, username, role, name } = req.user!;
    const resId = get_res_id(req)

    const stripe_account_id = await restaurant_service.findById(resId).then((res) => {
      return res?.stripeId
    })

    if (!stripe_account_id || stripe_account_id?.length <= 0) {
      return res.status(400).json({ code: "BadParams", message: "Missing stripe_account_id" });
    }

    const account = await stripe.accounts.retrieve(stripe_account_id);

    if (account.charges_enabled && account.details_submitted) {
      await restaurant_service.update(resId, { stripeId: account.id })
      const token = jwt.sign({ id, username, name, role, stripe_account_id: account.id, restaurantId: resId }, JWT_SECRET, { expiresIn: '8h' })
      return res.status(200).json({
        valid: true,
        token
      });
    }

    return res.status(200).json({
      valid: false,
    });
  } catch (err: unknown) {
    if (err instanceof Stripe.errors.StripeError) {
      if (err.code === 'account_invalid' || err.statusCode === 404) {
        return res.status(404).json({ valid: false, message: "Stripe account not found" });
      }
      return res.status(err.statusCode ?? 400).json({
        type: err.type,
        code: err.code,
        message: err.message,
        decline_code: err.decline_code,
        doc_url: err.doc_url,
      });
    }
    console.log(err)
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
};

const createLocation = async () => {
  const location = await stripe.terminal.locations.create({
    display_name: 'HQ',
    address: {
      line1: '1272 Valencia Street',
      city: 'San Francisco',
      state: 'CA',
      country: 'US',
      postal_code: '94110',
    },
  });

  return location;
}


export const createStripeAccount = async (req: Request, res: Response) => {
  try {

    const resId = get_res_id(req)
    const country = 'US'

    const account = await stripe.accounts.create({
      type: 'express',
      country,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });

    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `http://localhost:3000/payment/reauth`,
      return_url: `http://localhost:3000/payment/return`,
      type: 'account_onboarding',
    });

    return res.status(201).json({
      onboarding_url: accountLink.url,
    });
  } catch (err: unknown) {
    if (err instanceof Stripe.errors.StripeError) {
      return res.status(err.statusCode ?? 400).json({
        type: err.type,
        code: err.code,
        message: err.message,
        decline_code: err.decline_code,
        doc_url: err.doc_url,
      });
    }
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
};

export const create_refund = async (req: Request, res: Response) => {
  try {
    console.log(req.body)
    const { payment_intent_id, amount } = req.body
    const stripe_account_id = (req as any).user?.stripe_account_id

    if (!payment_intent_id) {
      return res.status(400).json({ code: "BadParams", message: "Missing payment_intent_id" })
    }

    const refund = await stripe.refunds.create(
      {
        payment_intent: payment_intent_id,
        ...(amount && { amount }), // partial refund if amount provided, otherwise full
      },
      { stripeAccount: stripe_account_id }
    )

    return res.status(201).json(refund)
  } catch (err: unknown) {
    if (err instanceof Stripe.errors.StripeError) {
      return res.status(err.statusCode ?? 400).json({
        type: err.type,
        code: err.code,
        message: err.message,
        decline_code: err.decline_code,
        doc_url: err.doc_url,
      })
    }
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    })
  }
}

const get_res_id = (req: Request) => {
  return Number(req.headers['restaurantid'])
}
