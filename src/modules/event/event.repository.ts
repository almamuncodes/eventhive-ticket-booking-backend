import { pool } from "../../db";
import { AppError } from "../../utils/appError";
import type {
  ICreateEventDBPayload,
  IUpdateEventPayload,
} from "./event.interface";

// Check organizer exists
const findOrganizerById = async (organizer_id: number) => {
  const result = await pool.query(
    `SELECT id, role FROM users WHERE id = $1 AND role = $2`,
    [organizer_id, "organizer"],
  );

  return result.rows[0];
};

// Create Event
const createEventIntoDB = async (payload: ICreateEventDBPayload) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    available_seats,
    price,
    organizer_id,
  } = payload;

  const result = await pool.query(
    `
      INSERT INTO events (
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
    ],
  );

  return result.rows[0];
};

// Get all events
const getAllEventFromDB = async (search?: string) => {
  let query = `
    SELECT * FROM events
  `;

  const values: string[] = [];

  if (search?.trim()) {
    query += `
    WHERE title ILIKE $1
    OR description ILIKE $1
  `;

    values.push(`%${search.trim()}%`);
  }

  query += ` ORDER BY created_at DESC`;

  const result = await pool.query(query, values);

  return result;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*,
      json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
      ) AS organizer
    FROM events AS e
    JOIN users AS u
      ON e.organizer_id = u.id
    WHERE e.id = $1`,
    [id],
  );

  return result.rows[0] || null;
};

const updateEventIntoDB = async (
  id: number,
  organizerId: number,
  payload: IUpdateEventPayload,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Step 1: Find event and lock the row
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    // Step 2: Check event ownership
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You cannot update this event");
    }

    // Step 3: Check confirmed bookings
    let availableSeats = event.available_seats;

    if (payload.total_seats !== undefined) {
      const bookingResult = await client.query(
        `SELECT COUNT(*)::int AS confirmed_count
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id],
      );

      const confirmedBookings = bookingResult.rows[0].confirmed_count;

      if (payload.total_seats < confirmedBookings) {
        throw new AppError(
          400,
          "Total seats cannot be less than confirmed bookings",
        );
      }

      availableSeats = payload.total_seats - confirmedBookings;
    }

    // Step 4: Prepare update fields
    const updatePayload = { ...payload };

    if (payload.total_seats !== undefined) {
      Object.assign(updatePayload, {
        available_seats: availableSeats,
      });
    }

    const entries = Object.entries(updatePayload);

    const setQuery = entries
      .map(([key], index) => `${key} = $${index + 1}`)
      .join(", ");

    const values = entries.map(([, value]) => value);

    values.push(id);

    // Step 5: Update event
    const updateResult = await client.query(
      `UPDATE events
       SET ${setQuery}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values,
    );

    await client.query("COMMIT");

    return updateResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEventIntoDB = async (
  id: number,
  organizerId: number,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Step 1: Find event and lock the row
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    // Step 2: Check event ownership
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You cannot delete this event");
    }

    // Step 3: Check confirmed bookings
    const bookingResult = await client.query(
      `SELECT COUNT(*)::int AS confirmed_count
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [id],
    );

    const confirmedBookings = bookingResult.rows[0].confirmed_count;

    if (confirmedBookings > 0) {
      throw new AppError(
        400,
        "Cannot delete event with confirmed bookings",
      );
    }

    // Step 4: Delete event
    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [id],
    );

    await client.query("COMMIT");

    return null;
  } catch (error) {
    console.log("DELETE EVENT ERROR:", error);
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventRepository = {
  findOrganizerById,
  createEventIntoDB,
  getAllEventFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventIntoDB
};
