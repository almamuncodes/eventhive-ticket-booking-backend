import type { Request, Response, NextFunction } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../utils/appError";

const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const attendeeId = req.user!.id;

    const result = await bookingService.createBookingIntoDB(
      req.body,
      attendeeId,
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getMyBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user || typeof req.user.id !== "number") {
      throw new AppError(401, "Unauthorized access");
    }

    const userId = req.user.id;

    const result = await bookingService.getMyBookings(userId);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
      throw new AppError(400, "Invalid booking ID", ["Invalid booking ID"]);
    }

    const bookingId = Number(id);

    if (!req.user || typeof req.user.id !== "number") {
      throw new AppError(401, "Unauthorized access");
    }

    const attendeeId = req.user.id;

    const result = await bookingService.cancelBooking(bookingId, attendeeId);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
