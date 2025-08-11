import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { Cart } from "../models/cart.model.js";
import { Item } from "../models/item.model.js";

const addToCart = asyncHandler(async (req, res) => {
  const { itemId, quantity = 1 } = req.body;
  const userId = req.user._id;

  if (!itemId) {
    throw new APIError(400, "Item ID is required");
  }

  if (!quantity || typeof quantity !== "number") {
    throw new APIError(400, "Quantity must be a number");
  }

  const item = await Item.findById(itemId);
  if (!item) {
    throw new APIError(404, "Item not found");
  }

  let cart = await Cart.findOne({ owner: userId, status: "active" });

  if (cart) {
    const existingItem = cart.items.find(
      (cartItem) => cartItem.item.toString() === itemId.toString()
    );
    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (newQuantity <= 0) {
        await cart.removeItem(itemId);
      } else {
        existingItem.quantity = newQuantity;
        await cart.save();
      }
    } else if (quantity > 0) {
      cart.items.push({
        item: itemId,
        quantity: quantity,
        priceAtTimeofAdding: item.price,
      });
      await cart.save();
    }
  } else if (quantity > 0) {
    cart = new Cart({
      owner: userId,
      items: [
        {
          item: itemId,
          quantity: quantity,
          priceAtTimeofAdding: item.price,
        },
      ],
    });
    await cart.save();
  }

  await cart?.populate("items.item");

  res
    .status(200)
    .json(new APIResponse(200, cart, "Cart updated successfully"));
});

const removeFromCart = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const userId = req.user._id;

  if (!itemId) {
    throw new APIError(400, "Item ID is required");
  }

  const cart = await Cart.findOne({ owner: userId, status: "active" });

  if (!cart) {
    throw new APIError(404, "No active cart found");
  }

  const itemExists = cart.items.some(
    (cartItem) => cartItem.item.toString() === itemId.toString()
  );

  if (!itemExists) {
    throw new APIError(404, "Item not found in cart");
  }

  await cart.removeItem(itemId);

  await cart.populate("items.item");

  res
    .status(200)
    .json(new APIResponse(200, cart, "Item removed from cart successfully"));
});

const getCart = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const cart = await Cart.findOne({ owner: userId, status: "active" }).populate(
    "items.item"
  );

  if (!cart) {
    return res
      .status(200)
      .json(new APIResponse(200, null, "No active cart found"));
  }

  res
    .status(200)
    .json(new APIResponse(200, cart, "Cart retrieved successfully"));
});


export { addToCart, removeFromCart, getCart };
