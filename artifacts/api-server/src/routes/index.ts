import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import inquiriesRouter from "./inquiries";
import couponsRouter from "./coupons";
import bookingsRouter from "./bookings";
import paymentSettingsRouter from "./paymentSettings";
import seoSettingsRouter from "./seoSettings";
import authRouter from "./auth";
import userBookingsRouter from "./userBookings";
import chatbotRouter from "./chatbot";
import imageProxyRouter from "./imageProxy";
import backupRouter from "./backup";

const router: IRouter = Router();

router.use(healthRouter);
router.use(listingsRouter);
router.use(inquiriesRouter);
router.use(couponsRouter);
router.use(bookingsRouter);
router.use(paymentSettingsRouter);
router.use(seoSettingsRouter);
router.use(authRouter);
router.use(userBookingsRouter);
router.use(chatbotRouter);
router.use(imageProxyRouter);
router.use(backupRouter);

export default router;
