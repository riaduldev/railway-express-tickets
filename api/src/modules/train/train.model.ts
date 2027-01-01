import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";



export interface Train {
  _id?: ObjectId;
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: Date;
  arrivalTime: Date;
  timezone: "Asia/Dhaka";

  fare: {
    amountMinor: number;
    currency: "BDT";
  };

  capacity: number;
  confirmedCount: number;

  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection = db.collection<Train>('trains');
