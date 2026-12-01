import { notImplementedService } from "../common/notImplemented";

const create = async (_actor: unknown, _payload: unknown) =>
  notImplementedService("Organization invitation creation");
const accept = async (_token: string) =>
  notImplementedService("Organization invitation acceptance");
const revoke = async (_actor: unknown, _invitationId: string) =>
  notImplementedService("Organization invitation revocation");

export const InvitationServices = { create, accept, revoke };