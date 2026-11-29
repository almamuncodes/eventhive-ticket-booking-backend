import type { Request, Response, NextFunction } from "express";
import { eventService } from "./event.service";
import { AppError } from "../../utils/appError";

const createEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const organizerId = req.user!.id;

    const result = await eventService.createEventIntoDB(req.body, organizerId);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;

    const result = await eventService.getAllEventFromDB(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
      throw new AppError(400, "Invalid event ID", ["Invalid event ID"]);
    }

    const result = await eventService.getSingleEventFromDB(Number(id));

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
      throw new AppError(400, "Invalid event ID", ["Invalid event ID"]);
    }

    const organizerId = req.user!.id;

    const result = await eventService.updateEventIntoDB(
      Number(id),
      organizerId,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
      throw new AppError(400, "Invalid event ID", ["Invalid event ID"]);
    }

    const organizerId = req.user!.id;

    const result = await eventService.deleteEventIntoDB(
      Number(id),
      organizerId,
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvents,
  updateEvent,
  deleteEvent,
};
