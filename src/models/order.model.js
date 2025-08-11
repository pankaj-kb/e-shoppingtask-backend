import mongoose, { Schema } from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      index: true,
    },

    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    sourceCart: {
      type: Schema.Types.ObjectId,
      ref: "Cart",
      required: true,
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
        },
        priceAtOrder: {
          type: Number,
          required: true,
        },
      },
    ],

    totalAmount: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "confirmed", "delivered", "cancelled"],
      default: "pending",
    },

    shippingAddress: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },

    paymentMethod: {
      type: String,
      enum: ["cash", "card", "upi", "wallet"],
    },

    deliveryDate: {
      type: Date,
    },

    notes: {
      type: String,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

orderSchema.pre("save", function (next) {
  if (!this.orderNumber) {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.orderNumber = `ORD${timestamp}${random}`;
  }
  next();
});

orderSchema.statics.createFromCart = async function (cart) {
  if (!cart.populated('items.item')) {
    await cart.populate("items.item");
  }

  const orderItems = cart.items.map((cartItem) => ({
    item: cartItem.item._id,
    quantity: cartItem.quantity,
    priceAtOrder: cartItem.priceAtTimeofAdding,
  }));

  const order = new this({
    customer: cart.owner,
    sourceCart: cart._id,
    items: orderItems,
    totalAmount: cart.totalAmount,
  });

  await order.save();

  cart.status = "converted";
  await cart.save();

  return order;
};

orderSchema.methods.calculateTotal = function () {
  if (this.items && this.items.length > 0) {
    this.totalAmount = this.items.reduce((total, orderItem) => {
      return total + (orderItem.priceAtOrder * orderItem.quantity);
    }, 0);
  } else {
    this.totalAmount = 0;
  }
  return this.totalAmount;
};

orderSchema.methods.canBeCancelled = function () {
  return this.status === "pending";
};

orderSchema.methods.canBeModified = function () {
  return this.status === "pending";
};

orderSchema.plugin(mongooseAggregatePaginate);

export const Order = mongoose.model("Order", orderSchema);