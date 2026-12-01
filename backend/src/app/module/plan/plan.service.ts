import { notImplementedService } from "../common/notImplemented";

const list = async (_query: Record<string, unknown>) =>
  notImplementedService("Plan list");
const create = async (_payload: unknown) =>
  notImplementedService("Plan creation");
const update = async (_planId: string, _payload: unknown) =>
  notImplementedService("Plan update");
const disable = async (_planId: string) =>
  notImplementedService("Plan disable");

export const PlanServices = { list, create, update, disable };