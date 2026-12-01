import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { DashboardServices } from "./dashboard.service";

const getPlatformOverview = catchAsync(async (_req: Request, res: Response) => {
  const data = await DashboardServices.getPlatformOverview();
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Platform overview retrieved", data });
});

const getOrganizationOverview = catchAsync(async (req: Request, res: Response) => {
  const data = await DashboardServices.getOrganizationOverview(req.user);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Organization overview retrieved", data });
});

export const DashboardControllers = {
  getPlatformOverview,
  getOrganizationOverview,
};