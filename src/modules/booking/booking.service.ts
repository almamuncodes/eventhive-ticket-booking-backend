import { AppError } from "../../utils/appError";
import type { ICreateBookingPayload } from "./booking.interface";
import { bookingRepository } from "./booking.repository";

const createBookingIntoDB = async (
  payload: ICreateBookingPayload,
  attendeeId: number,
) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "event_id and tickets_booked are required", [
      "Request body must be a JSON object",
    ]);
  }

  const { event_id, tickets_booked } = payload;

  if (!Number.isInteger(event_id) || event_id <= 0) {
    throw new AppError(400, "Invalid event ID", ["Invalid event ID"]);
  }

  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    throw new AppError(400, "Tickets booked must be a positive integer", [
      "tickets_booked must be a positive integer",
    ]);
  }

  if (!Number.isInteger(attendeeId) || attendeeId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const result = await bookingRepository.createBookingIntoDB(
    event_id,
    attendeeId,
    tickets_booked,
  );
  return result;
};

const getMyBookings = async (userId: number) => {
  const result = await bookingRepository.getMyBookingsFromDB(userId);

  return result;
};

const cancelBooking = async (bookingId: number, attendeeId: number) => {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, "Invalid booking ID", ["Invalid booking ID"]);
  }

  const result = await bookingRepository.cancelBookingFromDB(
    bookingId,
    attendeeId,
  );

  return result;
};

export const bookingService = {
  createBookingIntoDB,
  getMyBookings,
  cancelBooking,
};
