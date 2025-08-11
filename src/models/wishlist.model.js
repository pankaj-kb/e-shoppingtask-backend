import mongoose, { Schema } from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const wishlistSchema = new mongoose.Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: [
      {
        item: {
          type: Schema.Types.ObjectId,
          ref: "Item",
          required: true,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

wishlistSchema.index({ owner: 1, "items.item": 1 });

wishlistSchema.methods.addItem = function (itemId) {
  const existingItemIndex = this.items.findIndex(
    (wishlistItem) => wishlistItem.item.toString() === itemId.toString()
  );

  if (existingItemIndex >= 0) {
    return this;
  } else {
    this.items.push({
      item: itemId,
      addedAt: new Date(),
    });
  }
  return this.save();
};

wishlistSchema.methods.removeItem = function (itemId) {
  this.items = this.items.filter(
    (wishlistItem) => wishlistItem.item.toString() !== itemId.toString()
  );
  return this.save();
};

wishlistSchema.methods.clearWishlist = function () {
  this.items = [];
  return this.save();
};

wishlistSchema.methods.hasItem = function (itemId) {
  return this.items.some(
    (wishlistItem) => wishlistItem.item.toString() === itemId.toString()
  );
};

wishlistSchema.methods.getItemCount = function () {
  return this.items.length;
};

wishlistSchema.methods.getRecentItems = function (limit = 5) {
  return this.items
    .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt))
    .slice(0, limit);
};

wishlistSchema.plugin(mongooseAggregatePaginate);

export const Wishlist = mongoose.model("Wishlist", wishlistSchema);
