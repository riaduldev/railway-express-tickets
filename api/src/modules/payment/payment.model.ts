

import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";



export interface Payment {
  _id?: ObjectId;

  bookingId: ObjectId;

  provider: "sslcommerz" | "stripe" | "bkash";

  providerTransactionId: string;
  providerValidationId: string;

  status: "pending" | "success" | "failed" | "refunded";

  amount: {
    amountMinor: number;
    currency: "BDT";
  };

  receivedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}


export const paymentCollection = db.collection<Payment>('payments');



 