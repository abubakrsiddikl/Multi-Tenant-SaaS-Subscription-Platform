import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { SubscriptionServices } from "./subscription.service";

const getCurrent = catchAsync(async (req: Request, res: Response) => {
  const data = await SubscriptionServices.getCurrent(req.user);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Subscription retrieved", data });
});

const startCheckout = catchAsync(async (req: Request, res: Response) => {
  const data = await SubscriptionServices.startCheckout(req.user, req.body.planId);
  sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Checkout started", data });
});

const changePlan = catchAsync(async (req: Request, res: Response) => {
  const data = await SubscriptionServices.changePlan(req.user, req.body.planId);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Subscription plan change requested",
    data,
  });
});

const cancel = catchAsync(async (req: Request, res: Response) => {
  const data = await SubscriptionServices.cancel(req.user);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Subscription cancellation requested", data });
});

export const SubscriptionControllers = { getCurrent, startCheckout, changePlan, cancel };