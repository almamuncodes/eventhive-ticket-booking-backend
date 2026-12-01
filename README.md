# EventHive - Event Ticket Booking Platform Backend

EventHive is a RESTful backend API for an event ticket booking platform built with Node.js, Express, TypeScript, and PostgreSQL. Organizers can create and manage events, while attendees (and organizers) can browse events, book tickets, and cancel bookings.

## Live Deployment

- **Live API URL:** https://eventhive-ticket-booking-backend.onrender.com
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

- **Live Base URL:** `https://eventhive-ticket-booking-backend.onrender.com/api/v1`
- **Local Base URL:** `http://localhost:5000/api/v1`
- **Health / Root Route:** `GET /` (Returns server status `200 OK`)

### Endpoints Overview (10 Routes)

| # | Method | Endpoint | Access | Required Input |
| --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/v1/auth/signup` | Public | JSON Body (`name`, `email`, `password`, optional `role`) |
| 2 | `POST` | `/api/v1/auth/login` | Public | JSON Body (`email`, `password`) |
| 3 | `POST` | `/api/v1/events` | Protected (`organizer`) | `Authorization` header + JSON Body |
| 4 | `GET` | `/api/v1/events` | Public | Optional `?search=` query param |
| 5 | `GET` | `/api/v1/events/:id` | Public | `:id` path param (positive integer) |
| 6 | `PATCH` | `/api/v1/events/:id` | Protected (`organizer`, owner) | `Authorization` header + `:id` param + JSON Body (min 1 field) |
| 7 | `DELETE` | `/api/v1/events/:id` | Protected (`organizer`, owner) | `Authorization` header + `:id` param |
| 8 | `POST` | `/api/v1/bookings` | Protected (`attendee` / `organizer`) | `Authorization` header + JSON Body (`event_id`, `tickets_booked`) |
| 9 | `GET` | `/api/v1/bookings` | Protected (`attendee` / `organizer`) | `Authorization` header (no body) |
| 10 | `PATCH` | `/api/v1/bookings/:id/cancel` | Protected (booking owner) | `Authorization` header + `:id` param (no body) |

> **Authentication Header Note:** Protected routes require `Authorization: Bearer <jwt_token>` (raw `<jwt_token>` in the `Authorization` header is also supported).

---

### 1. Authentication

#### 1) Register User
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Headers:** `Content-Type: application/json`
- **Request Body Fields:**

| Field | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Non-empty string |
| `email` | `string` | Yes | Valid unique email address (stored in lowercase) |
| `password` | `string` | Yes | Non-empty string (hashed with `bcrypt`) |
| `role` | `string` | No | `"attendee"` (default) or `"organizer"` |

- **Example Body:**
  ```json
  {
    "name": "Almamun",
    "email": "almamun@example.com",
    "password": "password123",
    "role": "attendee"
  }
  ```

#### 2) Login User
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Headers:** `Content-Type: application/json`
- **Request Body Fields:**

| Field | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `email` | `string` | Yes | Valid registered email |
| `password` | `string` | Yes | Non-empty string |

- **Example Body:**
  ```json
  {
    "email": "almamun@example.com",
    "password": "password123"
  }
  ```
- **Note:** Returns a JWT `token` and `user` object (`id`, `name`, `email`, `role`). Use this `token` for protected routes.

---

### 2. Events

#### 3) Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` role only)
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>`
- **Request Body Fields:**

| Field | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `title` | `string` | Yes | Non-empty string |
| `description` | `string` | Yes | Non-empty string |
| `category` | `string` | Yes | Non-empty string |
| `date` | `string` | Yes | Valid ISO-8601 date string (e.g. `"2026-12-20T10:00:00Z"`) |
| `location` | `string` | Yes | Non-empty string |
| `total_seats` | `number` | Yes | Positive integer (`> 0`); `available_seats` is initialized to this value |
| `price` | `number` | Yes | Finite number `>= 0` |

- **Example Body:**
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

#### 4) Get All Events
- **Endpoint:** `GET /api/v1/events`
- **Access:** Public
- **Query Params:**

| Param | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `search` | `string` | No | Case-insensitive partial match against `title` and `description` |

- **Request Body:** None
- **Example URLs:**
  - `GET /api/v1/events`
  - `GET /api/v1/events?search=tech`

#### 5) Get Single Event
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Path Params:**

| Param | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `id` | `number` | Yes | Positive integer event ID |

- **Request Body:** None
- **Example URL:** `GET /api/v1/events/1`

#### 6) Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` - event owner only)
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>`
- **Path Params:**

| Param | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `id` | `number` | Yes | Positive integer event ID |

- **Request Body Fields (At least 1 allowed field required; unknown fields are rejected):**

| Field | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `title` | `string` | No | Non-empty string |
| `description` | `string` | No | Non-empty string |
| `category` | `string` | No | Non-empty string |
| `date` | `string` | No | Valid date string |
| `location` | `string` | No | Non-empty string |
| `total_seats` | `number` | No | Positive integer `>=` confirmed sold tickets (`available_seats` adjusts automatically) |
| `price` | `number` | No | Finite number `>= 0` |

- **Example Body:**
  ```json
  {
    "location": "Chattogram",
    "total_seats": 150,
    "price": 650
  }
  ```

#### 7) Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` - event owner only)
- **Headers:** `Authorization: Bearer <token>`
- **Path Params:**

| Param | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `id` | `number` | Yes | Positive integer event ID |

- **Request Body:** None
- **Example URL:** `DELETE /api/v1/events/1`
- **Note:** Cannot delete an event if it has any `confirmed` bookings.

---

### 3. Bookings

#### 8) Book Event Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>`
- **Request Body Fields:**

| Field | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `event_id` | `number` | Yes | Positive integer ID of an existing upcoming event |
| `tickets_booked` | `number` | Yes | Positive integer (`> 0`), must not exceed `available_seats` |

- **Example Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Business Rules:** Organizers cannot book tickets for their own event (`403`), past events cannot be booked (`400`), and seat updates run atomically inside a PostgreSQL transaction (`BEGIN` / `FOR UPDATE` / `COMMIT`).

#### 9) Get My Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <token>`
- **Request Body / Params:** None (automatically fetches bookings for the authenticated user from JWT)

#### 10) Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only)
- **Headers:** `Authorization: Bearer <token>`
- **Path Params:**

| Param | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `id` | `number` | Yes | Positive integer booking ID |

- **Request Body:** None
- **Example URL:** `PATCH /api/v1/bookings/1/cancel`
- **Business Rules:** Cannot cancel an already cancelled booking (`409`) or a booking whose event has already started (`400`). Cancelling atomically restores `available_seats` on the event.
