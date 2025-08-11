import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { Order } from "../models/order.model.js";
import { Cart } from "../models/cart.model.js";
import { Item } from "../models/item.model.js";

const createOrder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { shippingAddress, paymentMethod, notes } = req.body;

  const cart = await Cart.findOne({ owner: userId, status: "active" }).populate(
    "items.item"
  );

  if (!cart) {
    throw new APIError(404, "No active cart found");
  }

  if (!cart.items || cart.items.length === 0) {
    throw new APIError(400, "Cannot create order from empty cart");
  }

  for (const cartItem of cart.items) {
    const item = await Item.findById(cartItem.item._id);
    if (!item) {
      throw new APIError(
        400,
        `Item ${cartItem.item.name || cartItem.item._id} is no longer available`
      );
    }
  }

  const order = await Order.createFromCart(cart);

  if (shippingAddress) {
    order.shippingAddress = shippingAddress;
  }
  if (paymentMethod) {
    order.paymentMethod = paymentMethod;
  }
  if (notes) {
    order.notes = notes;
  }

  await order.save();

  await order.populate("items.item");
  await order.populate("customer", "name email");

  res
    .status(201)
    .json(new APIResponse(201, order, "Order created successfully"));
});

const getUserOrders = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { page = 1, limit = 10 } = req.query;

  const query = { customer: userId };

  const pipeline = [
    { $match: query },
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: "items",
        localField: "items.item",
        foreignField: "_id",
        as: "itemDetails",
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "customer",
        foreignField: "_id",
        as: "customerDetails",
        pipeline: [{ $project: { name: 1, email: 1 } }],
      },
    },
  ];

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
  };

  const orders = await Order.aggregatePaginate(
    Order.aggregate(pipeline),
    options
  );

  res
    .status(200)
    .json(new APIResponse(200, orders, "Orders retrieved successfully"));
});

const getOrderById = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const userId = req.user._id;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new APIError(400, "Invalid order ID");
  }

  const order = await Order.findOne({ _id: orderId, customer: userId })
    .populate("items.item")
    .populate("customer", "name email")
    .populate("sourceCart");

  if (!order) {
    throw new APIError(404, "Order not found");
  }

  res
    .status(200)
    .json(new APIResponse(200, order, "Order retrieved successfully"));
});


const getAllOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const pipeline = [
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: "users",
        localField: "customer",
        foreignField: "_id",
        as: "customer",
        pipeline: [{ $project: { name: 1, email: 1 } }],
      },
    },
    { $unwind: "$customer" },
    {
      $lookup: {
        from: "items",
        localField: "items.item",
        foreignField: "_id",
        as: "itemDetails",
      },
    },
  ];

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
  };

  const orders = await Order.aggregatePaginate(Order.aggregate(pipeline), options);

  res.status(200).json(new APIResponse(200, orders, "All orders retrieved successfully"));
});

export {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
};
