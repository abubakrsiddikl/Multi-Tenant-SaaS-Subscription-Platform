/* eslint-disable @typescript-eslint/no-explicit-any */
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { User } from "../module/user/user.model";
import { IsActive, Role } from "../module/user/user.interface";
import bcrypt from "bcryptjs";
import { Strategy as GoogleStrategy, Profile } from "passport-google-oauth20";
import { envVars } from "./env";

passport.use(
  new LocalStrategy(
    {
      usernameField: "email",
      passwordField: "password",
    },
    async (email: string, password: string, done) => {
      try {
       
        const isUserExist = await User.findOne({ email }).select("+password");
        if (!isUserExist) {
          return done("User does not exist !");
        }
        if (
          isUserExist.status === IsActive.BLOCKED ||
          isUserExist.status === IsActive.INACTIVE
        ) {
          return done(`User is ${isUserExist.status}`);
        }
        if (isUserExist.isDeleted) {
          return done("User is deleted");
        }
        const isGoogleAuthenticated = isUserExist.auths.some(
          (authProviderObj) => authProviderObj.provider === "google"
        );
        if (isGoogleAuthenticated && !isUserExist.password) {
          return done(null, false, {
            message:
              "You have authenticated through Google. So if you want to login with credentials, then at first login with google and set a password for your Gmail and then you can login with email and password.",
          });
        }
        
        const isPasswordMatched = await bcrypt.compare(
          password,
          isUserExist.password as string
        );
        // console.log("Local Strategy", email, password);
         
        if (!isPasswordMatched) {
          return done(null, false, { message: "Password does not match" });
        }
        //  console.log("Local Strategy", isUserExist);
        return done(null, isUserExist);
      } catch (error: any) {
        console.log(error);
        done(error);
      }
    }
  )
);

passport.use(
  new GoogleStrategy(
    {
      clientID: envVars.GOOGLE_CLIENT_ID,
      clientSecret: envVars.GOOGLE_CLIENT_SECRET,
      callbackURL: envVars.GOOGLE_CALLBACK_URL,
    },
    async (
      accessToken: string,
      refreshToken: string,
      profile: Profile,
      done
    ) => {
      try {
        const email = profile.emails?.[0].value;

        if (!email) {
          return done(null, false, { mesaage: "No email found" });
        }

        let isUserExist = await User.findOne({ email });

        if (
          isUserExist &&
          (isUserExist.status === IsActive.BLOCKED ||
            isUserExist.status === IsActive.INACTIVE)
        ) {
          done(`User is ${isUserExist.status}`);
        }

        if (isUserExist && isUserExist.isDeleted) {
          return done(null, false, { message: "User is deleted" });
        }
        // user is new save to db
        if (!isUserExist) {
          isUserExist = await User.create({
            email,
            name: profile.displayName,
            picture: profile.photos?.[0].value,
            role: Role.CUSTOMER,
            auths: [
              {
                provider: "google",
                providerId: profile.id,
              },
            ],
          });
        }
        

        return done(null, isUserExist);
      } catch (error) {
        console.log("Google Strategy Error", error);
        return done(error);
      }
    }
  )
);

// serialized and deserialized
passport.serializeUser((user: any, done: (err: any, id?: unknown) => void) => {
  done(null, user._id);
});

passport.deserializeUser(async (id: string, done: any) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    console.log(error);
    done(error);
  }
});
