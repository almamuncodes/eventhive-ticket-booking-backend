import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { authRouter } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { globalErrorHandler } from "./middleware/error.middleware";
import { bookingRoute } from "./modules/booking/booking.route";
const app: Application = express();
const port = 5000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/user/:id', (req, res, next) => {
  console.log('Method -> URL -> Time:', req.method, req.url, Date.now());
  next();
});


// Auth routes
app.use("/api/v1/auth", authRouter);

// events
app.use("/api/v1/events", eventRoute);

// bookings
app.use("/api/v1/bookings", bookingRoute)


app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "Eyasin",
  });
});


// Global Error Handler (Always keep it after all routes)
app.use(globalErrorHandler);

export default app;
