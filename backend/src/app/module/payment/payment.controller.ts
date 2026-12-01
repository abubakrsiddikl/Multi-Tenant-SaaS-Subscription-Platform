import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { PaymentServices } from "./payment.service";

const listPlatformPayments = catchAsync(async (req: Request, res: Response) => {
  const data = await PaymentServices.listPlatformPayments(req.query as Record<string, unknown>);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Platform payments retrieved", data });
});

const listOrganizationPayments = catchAsync(async (req: Request, res: Response) => {
  const data = await PaymentServices.listOrganizationPayments(req.user, req.query as Record<string, unknown>);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Organization payments retrieved", data });
});

const getInvoice = catchAsync(async (req: Request, res: Response) => {
  const data = await PaymentServices.getInvoice(req.user, String(req.params.paymentId));
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Invoice retrieved", data });
});

const stripeWebhook = catchAsync(async (req: Request, res: Response) => {
  const data = await PaymentServices.stripeWebhook(req.body);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Webhook received", data });
});

export const PaymentControllers = {
  listPlatformPayments,
  listOrganizationPayments,
  getInvoice,
  stripeWebhook,
};