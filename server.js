import express from "express";
import { connectDatabase } from "./config/dbConfig.js";
import "dotenv/config";
import cookieParser from "cookie-parser";
import helmet from "helmet";
//import mongoSanitize from "express-mongo-sanitize";

import postsRoutes from "./routes/postRoutes.js";
import usersRoutes from "./routes/userRoute.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { rateLimit } from "express-rate-limit";
import uploadImageRoute from './routes/uploadImageRoute.js'

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

// Use Helmet
app.use(helmet());
//app.use(mongoSanitize());


const limiter = rateLimit({
  windowMs: 1000 * 60 * 15, // 1 minute
  limit: 50, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
  message: {
  error: 'Too many requests',
  message: 'You have exceeded the rate limit. Please try again later.'
 }
});

app.use(limiter);

app.use("/api/posts", postsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/uploads", uploadImageRoute);

// const uploadMiddleware = upload.fields([
//    { name: 'profileImage', maxCount: 1 },
//    { name: 'postImages', maxCount: 6 },
//   ]);

// app.post("/api/uploads", upload.none(), function (req, res, next) {
//   console.log('Entered this function');
//   console.log('body', req.body);

//   res.send('response sent');
// })

// app.post("/api/uploads", uploadMiddleware,
//    function(req, res, next) {
  
//   console.log('image from formdata', req.files);
//   console.log('body', req.body);
//   // req.file is the `profileImage` file
//   // req.body will hold the text fields, if there were any
//   res.send("Image uploaded");
// })

app.get("/", (req, res) => {
  res.send("API is running...");
});

app.use(notFound);
app.use(errorHandler);

// Connect to database FIRST, then start server
const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();

