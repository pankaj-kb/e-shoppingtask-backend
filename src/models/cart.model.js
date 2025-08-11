import mongoose, { Schema } from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const cartSchema = new mongoose.Schema(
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
        quantity: {
          type: Number,
          required: true,
          min: 1,
          default: 1,
        },
        priceAtTimeofAdding: {
          type: Number,
          required: true,
        },
      },
    ],
    totalAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    status: {
      type: String,
      enum: ["active", "abandoned", "converted"],
      default: "active",
    },
  },
  { timestamps: true }
);

cartSchema.index({ owner: 1 });

cartSchema.pre("save", function (next) {
  if (this.items && this.items.length > 0) {
    this.totalAmount = this.items.reduce((total, cartItem) => {
      return total + cartItem.priceAtTimeofAdding * cartItem.quantity;
    }, 0);
  } else {
    this.totalAmount = 0;
  }
  next();
});

cartSchema.methods.addItem = function (itemId, quantity, currentPrice) {
  const existingItemIndex = this.items.findIndex(
    (cartItem) => cartItem.item.toString() === itemId.toString()
  );

  if (existingItemIndex >= 0) {
    this.items[existingItemIndex].quantity += quantity;
  } else {
    this.items.push({
      item: itemId,
      quantity: quantity,
      priceAtTimeofAdding: currentPrice,
    });
  }
  return this.save();
};

cartSchema.methods.removeItem = function (itemId) {
  this.items = this.items.filter(
    (cartItem) => cartItem.item.toString() !== itemId.toString()
  );
  return this.save();
};

cartSchema.methods.updateItemQuantity = function (itemId, quantity) {
  const itemIndex = this.items.findIndex(
    (cartItem) => cartItem.item.toString() === itemId.toString()
  );

  if (itemIndex >= 0) {
    if (quantity <= 0) {
      this.items.splice(itemIndex, 1);
    } else {
      this.items[itemIndex].quantity = quantity;
    }
  }

  return this.save();
};

cartSchema.methods.clearCart = function () {
  this.items = [];
  this.totalAmount = 0;
  return this.save();
};

cartSchema.plugin(mongooseAggregatePaginate);

export const Cart = mongoose.model("Cart", cartSchema);
