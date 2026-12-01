import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { InvitationServices } from "./invitation.service";

const create = catchAsync(async (req: Request, res: Response) => {
  const data = await InvitationServices.create(req.user, req.body);
  sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Invitation created", data });
});

const accept = catchAsync(async (req: Request, res: Response) => {
  const data = await InvitationServices.accept(req.body.token);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Invitation accepted", data });
});

const revoke = catchAsync(async (req: Request, res: Response) => {
  const data = await InvitationServices.revoke(req.user, String(req.params.id));
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Invitation revoked", data });
});

export const InvitationControllers = { create, accept, revoke };