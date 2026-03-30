import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import inquiriesRouter from "./inquiries";
import couponsRouter from "./coupons";
import bookingsRouter from "./bookings";
import paymentSettingsRouter from "./paymentSettings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(listingsRouter);
router.use(inquiriesRouter);
router.use(couponsRouter);
router.use(bookingsRouter);
router.use(paymentSettingsRouter);

export default router;
