import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../utils/appError";

const createBooking = async (req: Request, res: Response) => {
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
  } catch (error: any) {
     console.log("Booking Error:", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Internal Server Error",
    });
  }
};

const getMyBookings = async (req: Request, res: Response) => {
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
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const cancelBooking = async (req: Request, res: Response) => {
  try {
    // Step 1: Get booking ID from URL
    const bookingId = Number(req.params.id);

    // Step 2: Check authenticated user
    if (!req.user || typeof req.user.id !== "number") {
      throw new AppError(401, "Unauthorized access");
    }

    const attendeeId = req.user.id;

    // Step 3: Call service
    const result = await bookingService.cancelBooking(
      bookingId,
      attendeeId,
    );

    // Step 4: Send success response
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
     console.error("Cancel Booking Error:", error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const bookingController = {
  createBooking, getMyBookings, cancelBooking
};
