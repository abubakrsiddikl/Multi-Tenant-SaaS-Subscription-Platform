import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { PlanServices } from "./plan.service";

const list = catchAsync(async (req: Request, res: Response) => {
  const result = await PlanServices.list(req.query as Record<string, string>);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Plans retrieved",
    meta: result.meta,
    data: result.data,
  });
});

const create = catchAsync(async (req: Request, res: Response) => {
  const data = await PlanServices.create(req.body);
  sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Plan created", data });
});

const update = catchAsync(async (req: Request, res: Response) => {
  const data = await PlanServices.update(String(req.params.id), req.body);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Plan updated", data });
});

const disable = catchAsync(async (req: Request, res: Response) => {
  const data = await PlanServices.disable(String(req.params.id));
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Plan disabled", data });
});

export const PlanControllers = { list, create, update, disable };