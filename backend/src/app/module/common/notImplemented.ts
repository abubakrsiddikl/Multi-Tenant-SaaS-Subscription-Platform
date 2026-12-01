import AppError from "../../errorHelper/AppError";

export const notImplementedService = async (operation: string): Promise<never> => {
  throw new AppError(501, `${operation} is scaffolded but not implemented yet`);
};
