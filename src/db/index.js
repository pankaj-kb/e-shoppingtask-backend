import mongoose from "mongoose";
const DB_NAME = process.env.DB_Name;

const connectDB = async () => {
  try {
    const connectionInstance = await mongoose.connect(
      `${process.env.MONGODB_URI}/${DB_NAME}`
    );
    console.log(
      `\n MongoDB Connected !! DB HOST: ${connectionInstance.connection.host}`
    );
  } catch (error) {
    console.error("MongoDB Connection Failed: ", error);
    process.exit(1);
  }
};

export default connectDB;
