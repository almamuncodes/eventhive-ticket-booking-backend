import { AppError } from "../../utils/appError";
import type {
  ICreateEventPayload,
  IUpdateEventPayload,
} from "./event.interface";
import { eventRepository } from "./event.repository";

const createEventIntoDB = async (
  payload: ICreateEventPayload,
  organizerId: number,
) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "All required fields must be provided", [
      "Request body must be a JSON object",
    ]);
  }

  const { total_seats, price, date, title, description, category, location } =
    payload;

  // 1. Required fields validation
  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof description !== "string" ||
    !description.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof location !== "string" ||
    !location.trim() ||
    typeof date !== "string" ||
    !date.trim()
  ) {
    throw new AppError(400, "All required fields must be provided", [
      "title, description, category, location and date are required",
    ]);
  }

  // 2. Validate total seats
  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new AppError(400, "Total seats must be a positive integer", [
      "total_seats must be a positive integer",
    ]);
  }

  // 3. Validate price
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new AppError(400, "Price must be a valid non-negative number", [
      "price must be 0 or greater",
    ]);
  }

  // 4. Validate date
  const eventDate = new Date(date);

  if (Number.isNaN(eventDate.getTime())) {
    throw new AppError(400, "Invalid event date", ["Invalid event date"]);
  }

  // 5. Check organizer exists
  const organizer = await eventRepository.findOrganizerById(organizerId);

  if (!organizer) {
    throw new AppError(403, "Only organizers can create events");
  }

  // 6. Prepare event data (always take organizer_id from JWT)
  const eventData = {
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    date: date.trim(),
    location: location.trim(),
    total_seats,
    price,
    organizer_id: organizerId,
    available_seats: total_seats,
  };

  // 7. Insert event into database
  const result = await eventRepository.createEventIntoDB(eventData);

  return result;
};

// Get all events with optional search
const getAllEventFromDB = async (search?: string) => {
  const result = await eventRepository.getAllEventFromDB(search);

  return result;
};

const getSingleEventFromDB = async (id: number) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid event ID", ["Invalid event ID"]);
  }

  const result = await eventRepository.getSingleEventFromDB(id);

  if (!result) {
    throw new AppError(404, "Event not found");
  }

  return result;
};

const updateEventIntoDB = async (
  id: number,
  organizerId: number,
  payload: IUpdateEventPayload,
) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid event ID", ["Invalid event ID"]);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "At least one field is required", [
      "At least one field is required",
    ]);
  }

  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const fields = Object.keys(payload);

  if (fields.length === 0) {
    throw new AppError(400, "At least one field is required", [
      "At least one field is required",
    ]);
  }

  const invalidField = fields.some((field) => !allowedFields.includes(field));

  if (invalidField) {
    throw new AppError(400, "Invalid update field", [
      "Invalid update field provided",
    ]);
  }

  const updateData: IUpdateEventPayload = {};

  const textFields = ["title", "description", "category", "location"] as const;
  for (const field of textFields) {
    const value = payload[field];
    if (value !== undefined) {
      if (typeof value !== "string" || !value.trim()) {
        throw new AppError(400, `${field} cannot be empty`, [
          `${field} must be a non-empty string`,
        ]);
      }
      updateData[field] = value.trim();
    }
  }

  if (payload.date !== undefined) {
    if (typeof payload.date !== "string" || !payload.date.trim()) {
      throw new AppError(400, "Invalid event date", ["Invalid event date"]);
    }
    const parsedDate = new Date(payload.date);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError(400, "Invalid event date", ["Invalid event date"]);
    }
    updateData.date = payload.date.trim();
  }

  if (payload.total_seats !== undefined) {
    if (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0) {
      throw new AppError(400, "Total seats must be a positive integer", [
        "total_seats must be a positive integer",
      ]);
    }
    updateData.total_seats = payload.total_seats;
  }

  if (payload.price !== undefined) {
    if (
      typeof payload.price !== "number" ||
      !Number.isFinite(payload.price) ||
      payload.price < 0
    ) {
      throw new AppError(400, "Price cannot be negative", [
        "price must be 0 or greater",
      ]);
    }
    updateData.price = payload.price;
  }

  if (Object.keys(updateData).length === 0) {
    throw new AppError(400, "At least one field is required", [
      "At least one field is required",
    ]);
  }

  const result = await eventRepository.updateEventIntoDB(
    id,
    organizerId,
    updateData,
  );

  return result;
};

const deleteEventIntoDB = async (id: number, organizerId: number) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid event ID", ["Invalid event ID"]);
  }

  if (!Number.isInteger(organizerId) || organizerId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const result = await eventRepository.deleteEventIntoDB(id, organizerId);

  return result;
};

export const eventService = {
  createEventIntoDB,
  getAllEventFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventIntoDB,
};
