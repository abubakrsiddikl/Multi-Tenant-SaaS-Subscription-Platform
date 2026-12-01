import { envVars } from "../config/env";
import { IUser } from "../module/user/user.interface";
import { generateToken } from "./jwt";

export const createUserToken = (
  user: Pick<IUser, "_id" | "email" | "role">,
) => {
  const jwtPayLoad = {
    userId: user._id,
    email: user.email,
    role: user.role,
  };
  // console.log("creteToken user",user)
  const accessToken = generateToken(
    jwtPayLoad,
    envVars.JWT_ACCESS_SECRET,
    envVars.JWT_ACCESS_EXPIRES
  );
  // console.log("creteToken accessToken",accessToken)
  return {
    accessToken,
  };
};
