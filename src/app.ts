import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import { authRouter } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { globalErrorHandler } from "./middleware/error.middleware";
import { bookingRoute } from "./modules/booking/booking.route";

const app: Application = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Auth routes
app.use("/api/v1/auth", authRouter);

// Events routes
app.use("/api/v1/events", eventRoute);

// Bookings routes
app.use("/api/v1/bookings", bookingRoute);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "Almamun",
  });
});

// Handle unknown routes
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global Error Handler (Always keep it after all routes)
app.use(globalErrorHandler);

export default app;
