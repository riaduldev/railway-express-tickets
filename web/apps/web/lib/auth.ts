import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { sendPasswordResetEmail } from "@/lib/email";

const client = new MongoClient(process.env.DATABASE_URL as string);
export const db = client.db("railwayDB");

export const auth = betterAuth({
  // Secret is required for signing sessions/tokens. Read from env; never hardcode.
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    // Reset links expire in 30 minutes (seconds).
    resetPasswordTokenExpiresIn: 60 * 30,
    // Revoke existing sessions after a successful password reset.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl: url,
      });
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "passenger",
        // input: false prevents clients from setting role during sign-up/update.
        input: false,
      },
    },
  },
  database: mongodbAdapter(db, {
    client,
  }),
});
