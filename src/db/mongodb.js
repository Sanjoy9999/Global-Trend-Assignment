import mongoose from "mongoose";

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MONGODB_URI not set. Skipping MongoDB connection.");
    return null;
  }

  const connection = await mongoose.connect(uri);
  console.log("Mongodb Connection at:", connection.connection.host);
  return connection;
};

export default connectDB;
