import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { OrganizationServices } from "./organization.service";
import { JwtPayload } from "jsonwebtoken";

const createForPaidOnboarding = catchAsync(
  async (req: Request, res: Response) => {


  
    const data = await OrganizationServices.createForPaidOnboarding(req.body);
    sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: "Onboarding started",
      data,
    });
  },
);

const listOrganizations = catchAsync(async (req: Request, res: Response) => {
  const result = await OrganizationServices.listOrganizations(req.query);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Organizations retrieved",
    meta: result.meta,
    data: result.data,
  });
});

const getOrganization = catchAsync(async (req: Request, res: Response) => {
  const data = await OrganizationServices.getOrganization(
    String(req.params.id),
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Organization retrieved",
    data,
  });
});

const updateOrganizationStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await OrganizationServices.updateOrganizationStatus(
      String(req.params.id),
      req.body.status,
    );
    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Organization status updated",
      data,
    });
  },
);

const getMine = catchAsync(async (req: Request, res: Response) => {
  const data = await OrganizationServices.getMine(req.user);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Organization retrieved",
    data,
  });
});

const updateMine = catchAsync(async (req: Request, res: Response) => {
  const data = await OrganizationServices.updateMine(req.user, req.body);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Organization updated",
    data,
  });
});

const listMembers = catchAsync(async (req: Request, res: Response) => {
  const data = await OrganizationServices.listMembers(req.user);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Organization members retrieved",
    data,
  });
});

const updateMemberRole = catchAsync(async (req: Request, res: Response) => {
  const data = await OrganizationServices.updateMemberRole(
    req.user,
    String(req.params.userId),
    req.body.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Member role updated",
    data,
  });
});

const removeMember = catchAsync(async (req: Request, res: Response) => {
  const data = await OrganizationServices.removeMember(
    req.user,
    String(req.params.userId),
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Member removed",
    data,
  });
});

export const OrganizationControllers = {
  createForPaidOnboarding,
  listOrganizations,
  getOrganization,
  updateOrganizationStatus,
  getMine,
  updateMine,
  listMembers,
  updateMemberRole,
  removeMember,
};
