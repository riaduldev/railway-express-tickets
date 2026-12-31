import { Router } from "express";
import { trainRouter } from "../modules/train/train.routes";
import { availabilityRouter } from "../modules/availability/availability.routes";
import { paymentRouter } from "../modules/payment/payment.routes";



const router = Router();

router.use('/trains', trainRouter);
router.use('/payment', paymentRouter);
router.use('/availability', availabilityRouter);

export default router;