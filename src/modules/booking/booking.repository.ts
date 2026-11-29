import { pool } from "../../db";
import { AppError } from "../../utils/appError";

const createBookingIntoDB = async (
  eventId: number,
  attendeeId: number,
  ticketsBooked: number,
) => {
  const client = await pool.connect();

  try {
    // Start transaction
    await client.query("BEGIN");

    const eventResult = await client.query(
      `
        SELECT id, organizer_id, date, price, available_seats
        FROM events
        WHERE id = $1
        FOR UPDATE
      `,
      [eventId],
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    if (event.organizer_id === attendeeId) {
      throw new AppError(403, "You cannot book tickets for your own event");
    }

    // Check event date
    const eventDate = new Date(event.date);

    if (eventDate.getTime() <= Date.now()) {
      throw new AppError(400, "This event has already passed");
    }

    // Check available seats
    if (event.available_seats < ticketsBooked) {
      throw new AppError(400, "Not enough available seats");
    }

    // Update available seats
    await client.query(
      `
    UPDATE events
    SET
      available_seats = available_seats - $1,
      updated_at = NOW()
    WHERE id = $2
  `,
      [ticketsBooked, eventId],
    );

    // Calculate total price
    const totalPrice = Number(event.price) * ticketsBooked;

    // Insert booking
    const bookingResult = await client.query(
      `
    INSERT INTO bookings (
      event_id,
      attendee_id,
      tickets_booked,
      total_price,
      status
    )
    VALUES ($1, $2, $3, $4, 'confirmed')
    RETURNING *
  `,
      [eventId, attendeeId, ticketsBooked, totalPrice],
    );

    // Commit transaction
    await client.query("COMMIT");

    return bookingResult.rows[0];
  } catch (error) {
    // If anything fails, undo all database changes
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // Always release database connection
    client.release();
  }
};

const getMyBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `SELECT
      b.id,
      b.event_id,
      b.attendee_id,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at,
      b.updated_at,
      e.id AS event_id,
      e.title AS event_title,
      e.date AS event_date,
      e.location AS event_location
    FROM bookings AS b
    INNER JOIN events AS e
      ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows.map((booking) => ({
    id: booking.id,
    event_id: booking.event_id,
    attendee_id: booking.attendee_id,
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at,
    updated_at: booking.updated_at,
    event: {
      id: booking.event_id,
      title: booking.event_title,
      date: booking.event_date,
      location: booking.event_location,
    },
  }));
};

const cancelBookingFromDB = async (bookingId: number, attendeeId: number) => {
  const client = await pool.connect();

  try {
    // Start transaction
    await client.query("BEGIN");

    // Step 1: Find booking and lock booking + event rows
    const bookingResult = await client.query(
      `
        SELECT
          b.id,
          b.event_id,
          b.attendee_id,
          b.tickets_booked,
          b.total_price,
          b.status,
          b.created_at,
          b.updated_at,
          e.date AS event_date
        FROM bookings AS b
        INNER JOIN events AS e
          ON b.event_id = e.id
        WHERE b.id = $1
        FOR UPDATE 
      `,
      [bookingId],
    );

    // Step 2: Check booking exists
    if (bookingResult.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }

    const booking = bookingResult.rows[0];

    // Step 3: Check booking ownership
    if (booking.attendee_id !== attendeeId) {
      throw new AppError(403, "You cannot cancel this booking");
    }

    // Step 4: Check booking status
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    // Step 5: Check event date
    const eventDate = new Date(booking.event_date);

    if (eventDate.getTime() <= Date.now()) {
      throw new AppError(
        400,
        "You cannot cancel booking after the event has started",
      );
    }

    // Step 6: Update booking status
    const updatedBookingResult = await client.query(
      `
        UPDATE bookings
        SET
          status = 'cancelled',
          updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `,
      [bookingId],
    );

    // Step 7: Return booked tickets to available seats
    await client.query(
      `
        UPDATE events
        SET
          available_seats = available_seats + $1,
          updated_at = NOW()
        WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );

    // Step 8: Commit transaction
    await client.query("COMMIT");

    return updatedBookingResult.rows[0];
  } catch (error) {
     console.error("Error message:", error);
  if (error && typeof error === "object" && "position" in error) {
    console.error("SQL error position:", error.position);
  }
    // Rollback all changes if something fails
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // Release database connection
    client.release();
  }
};

export const bookingRepository = {
  createBookingIntoDB,
  getMyBookingsFromDB,
  cancelBookingFromDB,
};
