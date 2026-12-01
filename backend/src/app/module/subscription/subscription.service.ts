import { notImplementedService } from "../common/notImplemented";

const getCurrent = async (_actor: unknown) =>
  notImplementedService("Current subscription retrieval");
const startCheckout = async (_actor: unknown, _planId: string) =>
  notImplementedService("Subscription checkout");
const changePlan = async (_actor: unknown, _planId: string) =>
  notImplementedService("Subscription plan change");
const cancel = async (_actor: unknown) =>
  notImplementedService("Subscription cancellation");

export const SubscriptionServices = {
  getCurrent,
  startCheckout,
  changePlan,
  cancel,
};