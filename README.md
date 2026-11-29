# EventHive - Event Ticket Booking Platform Backend

EventHive is a RESTful backend API for an event ticket booking platform built with Node.js, Express, TypeScript, and PostgreSQL. Organizers can create and manage events, while attendees (and organizers) can browse events, book tickets, and cancel bookings.

## Live Deployment

- **Live API URL:** `https://your-live-deployment-url.com` *(Add after deployment)*
- **Interview Video Link:** `https://your-video-link.com` *(Add Google Drive / Unlisted YouTube link)*

## Tech Stack

- **Runtime:** Node.js (v24.x)
- **Framework:** Express 5.x
- **Language:** TypeScript (`strict: true`)
- **Database:** PostgreSQL (`pg` Pool with raw parameterized SQL)
- **Authentication:** JWT (`jsonwebtoken`) & `bcrypt`

## Local Setup Instructions

1. Clone the repository:
   ```bash
   git clone https://github.com/almamuncodes/eventhive-ticket-booking-backend.git
   cd eventhive-ticket-booking-backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```env
   DATABASE_URL=postgresql://username:password@host:5432/eventhive
   JWT_SECRET=your_jwt_secret_key
   JWT_EXPIRES_IN=7d
   PORT=5000
   ```

4. Run the server in development mode:
   ```bash
   npm run dev
   ```

5. Build and run for production:
   ```bash
   npm run build
   npm start
   ```

## API Documentation

Base URL: `/api/v1`

### 1. Authentication

#### Register User
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Body:**
  ```json
  {
    "name": "Almamun",
    "email": "almamun@example.com",
    "password": "password123",
    "role": "attendee"
  }
  ```
  *(Role is optional and defaults to `attendee`. Allowed values: `attendee`, `organizer`.)*

#### Login User
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "almamun@example.com",
    "password": "password123"
  }
  ```

---

### 2. Events

#### Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` only)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "title": "Tech Conference 2026",
    "description": "Annual developer meetup",
    "category": "Technology",
    "date": "2026-12-20T10:00:00Z",
    "location": "Dhaka",
    "total_seats": 100,
    "price": 500
  }
  ```

#### Get All Events
- **Endpoint:** `GET /api/v1/events`
- **Access:** Public
- **Query Params:** `?search=tech` *(optional, case-insensitive search in title and description)*

#### Get Single Event
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public

#### Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` - event owner only)
- **Headers:** `Authorization: Bearer <token>`
- **Body:** Any updatable field(s) (`title`, `description`, `category`, `date`, `location`, `total_seats`, `price`).

#### Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` - event owner only)
- **Headers:** `Authorization: Bearer <token>`
- **Note:** Cannot delete an event if it has any confirmed bookings.

---

### 3. Bookings

#### Book Event Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```

#### Get My Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <token>`

#### Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only)
- **Headers:** `Authorization: Bearer <token>`
