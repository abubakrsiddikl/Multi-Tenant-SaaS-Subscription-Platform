import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { TransactionServices } from "./transaction.service";

const listPlatformTransactions = catchAsync(async (req: Request, res: Response) => {
  const data = await TransactionServices.listPlatformTransactions(req.query as Record<string, unknown>);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Platform transactions retrieved", data });
});

const listOrganizationTransactions = catchAsync(async (req: Request, res: Response) => {
  const data = await TransactionServices.listOrganizationTransactions(req.user, req.query as Record<string, unknown>);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Organization transactions retrieved", data });
});

export const TransactionControllers = {
  listPlatformTransactions,
  listOrganizationTransactions,
};