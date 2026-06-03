import express from 'express'
import { capturePaymentIntent, createConnectionToken, createPaymentIntent, sendReceipt, createStripeAccount, checkStripeAccount, create_refund } from '../controllers/paymentController';
import { authenticateToken, grabToken, requireRole, requireStripeAccount } from "../middlewares/auth"

const app = express.Router()

app.get("/check_onboarding", grabToken, checkStripeAccount)
app.post('/connection_token', authenticateToken, requireStripeAccount, createConnectionToken)
app.post("/create_payment_intent", authenticateToken, requireStripeAccount, createPaymentIntent);
app.post("/capture_payment_intent", authenticateToken, requireStripeAccount, capturePaymentIntent);
app.post("/send_receipt", authenticateToken, requireStripeAccount, sendReceipt);
app.post("/create_connect_account", authenticateToken, createStripeAccount)
app.post("/create_refund", authenticateToken, requireStripeAccount, create_refund)
app.get("/return", (req, res) => {
  res.redirect("posmart://(tabs)/settings/stripe/connect");
});

app.get("/reauth", (req, res) => {
  res.redirect("posmart://(tabs)/settings/stripe/connect");
});

export default app