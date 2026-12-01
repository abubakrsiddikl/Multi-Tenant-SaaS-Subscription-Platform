import { z } from "zod";
import { TransactionStatus } from "../common/common.interface";

export const transactionListQueryZodSchema = z
  .object({
    status: z.nativeEnum(TransactionStatus).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .strict()
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "from must be earlier than or equal to to",
    path: ["from"],
  });