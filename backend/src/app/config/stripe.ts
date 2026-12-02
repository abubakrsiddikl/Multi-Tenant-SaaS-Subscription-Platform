import Stripe from "stripe";
import { envVars } from "./env";
import AppError from "../errorHelper/AppError";

let stripe: Stripe | undefined;

export const getStripe = () => {
  if (!envVars.STRIPE_SECRET_KEY) {
    throw new AppError(503, "Stripe is not configured");
  }

  if (!stripe) {
    stripe = new Stripe(envVars.STRIPE_SECRET_KEY);
  }

  return stripe;
};

export const getStripeWebhookSecret = () => {
  if (!envVars.STRIPE_WEBHOOK_SECRET) {
    throw new AppError(503, "Stripe webhook is not configured");
  }

  return envVars.STRIPE_WEBHOOK_SECRET;
};
