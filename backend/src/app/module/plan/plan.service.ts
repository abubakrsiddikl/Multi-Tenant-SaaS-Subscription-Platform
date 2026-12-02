import httpStatus from "http-status-codes";
import AppError from "../../errorHelper/AppError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { IPlan } from "./plan.interface";
import { Plan } from "./plan.model";

const list = async (query: Record<string, string>) => {
  const queryBuilder = new QueryBuilder(Plan.find(), query);

  await queryBuilder.filter();
  queryBuilder.search(["name", "code", "description"]).sort().paginate();

  const [data, meta] = await Promise.all([
    queryBuilder.build(),
    queryBuilder.getMeta(),
  ]);

  return { data, meta };
};

const create = async (payload: IPlan) => {
  const isPlanExist = await Plan.findOne({ code: payload.code });

  if (isPlanExist) {
    throw new AppError(httpStatus.BAD_REQUEST, "Plan already exists");
  }

  return Plan.create(payload);
};

const update = async (planId: string, payload: Partial<IPlan>) => {
  const isPlanExist = await Plan.findById(planId);

  if (!isPlanExist) {
    throw new AppError(httpStatus.NOT_FOUND, "Plan not found");
  }

  if (payload.code && payload.code !== isPlanExist.code) {
    const isPlanCodeExist = await Plan.findOne({ code: payload.code });
    if (isPlanCodeExist) {
      throw new AppError(httpStatus.BAD_REQUEST, "Plan code already exists");
    }
  }

  const updatedPlan = await Plan.findByIdAndUpdate(planId, payload, {
    new: true,
    runValidators: true,
  });

  if (!updatedPlan) {
    throw new AppError(httpStatus.NOT_FOUND, "Plan not found");
  }

  return updatedPlan;
};

const disable = async (planId: string) => {
  const plan = await Plan.findByIdAndUpdate(
    planId,
    { isActive: false },
    { new: true, runValidators: true },
  );

  if (!plan) {
    throw new AppError(httpStatus.NOT_FOUND, "Plan not found");
  }

  return plan;
};

export const PlanServices = { list, create, update, disable };
