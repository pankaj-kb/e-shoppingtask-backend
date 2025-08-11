import mongoose from "mongoose";
import aggregatePaginate from "mongoose-aggregate-paginate-v2";

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    img: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    price: {
      type: Number,
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

itemSchema.plugin(aggregatePaginate);

export const Item = mongoose.model("Item", itemSchema);
