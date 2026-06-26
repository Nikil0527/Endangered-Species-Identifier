import mongoose from "mongoose";

export async function connectDB() {
  // fails fast on startup if the URI is bad, instead of silently retrying later
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");
}
