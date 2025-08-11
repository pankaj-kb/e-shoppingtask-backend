import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { Wishlist } from "../models/wishlist.model.js";
import { Item } from "../models/item.model.js";

const addToWishlist = asyncHandler(async (req, res) => {
  const { itemId } = req.body;
  const userId = req.user?._id;

  if (!itemId) {
    throw new APIError(400, "Item ID is required");
  }

  if (!userId) {
    throw new APIError(401, "User authentication required");
  }

  const item = await Item.findById(itemId);
  if (!item) {
    throw new APIError(404, "Item not found");
  }

  let wishlist = await Wishlist.findOne({ owner: userId });

  if (!wishlist) {
    wishlist = new Wishlist({
      owner: userId,
      items: [],
    });
  }

  const isItemInWishlist = wishlist.hasItem(itemId);

  if (isItemInWishlist) {
    throw new APIError(400, "Item is already in your wishlist");
  }

  await wishlist.addItem(itemId);

  res
    .status(200)
    .json(
      new APIResponse(200, { wishlist }, "Item added to wishlist successfully")
    );
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const { itemId } = req.body;
  const userId = req.user?._id;

  if (!itemId) {
    throw new APIError(400, "Item ID is required");
  }

  if (!userId) {
    throw new APIError(401, "User authentication required");
  }

  const wishlist = await Wishlist.findOne({ owner: userId });

  if (!wishlist) {
    throw new APIError(404, "Wishlist not found");
  }

  const isItemInWishlist = wishlist.hasItem(itemId);

  if (!isItemInWishlist) {
    throw new APIError(400, "Item is not in your wishlist");
  }

  await wishlist.removeItem(itemId);

  res
    .status(200)
    .json(
      new APIResponse(
        200,
        { wishlist },
        "Item removed from wishlist successfully"
      )
    );
});

const getWishlist = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const { page = 1, limit = 12 } = req.query;

  if (!userId) {
    throw new APIError(401, "User authentication required");
  }

  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit)));

  const pipeline = [
    {
      $match: { owner: new mongoose.Types.ObjectId(userId) },
    },
    {
      $unwind: "$items",
    },
    {
      $lookup: {
        from: "items",
        localField: "items.item",
        foreignField: "_id",
        as: "itemDetails",
      },
    },
    {
      $unwind: "$itemDetails",
    },
    {
      $project: {
        _id: "$itemDetails._id",
        name: "$itemDetails.name",
        price: "$itemDetails.price",
        originalPrice: "$itemDetails.originalPrice",
        image: "$itemDetails.image",
        rating: "$itemDetails.rating",
        reviewCount: "$itemDetails.reviewCount",
        addedAt: "$items.addedAt",
        isInWishlist: { $literal: true },
      },
    },
    {
      $sort: { addedAt: -1 },
    },
  ];

  const options = {
    page: pageNum,
    limit: limitNum,
  };

  const aggregate = Wishlist.aggregate(pipeline);
  const result = await Wishlist.aggregatePaginate(aggregate, options);

  const responseData = {
    items: result.docs,
    pagination: {
      currentPage: result.page,
      totalPages: result.totalPages,
      totalItems: result.totalDocs,
      hasNextPage: result.hasNextPage,
      hasPrevPage: result.hasPrevPage,
      nextPage: result.nextPage,
      prevPage: result.prevPage,
      limit: result.limit,
    },
  };

  res
    .status(200)
    .json(new APIResponse(200, responseData, "Wishlist fetched successfully"));
});

export { addToWishlist, removeFromWishlist, getWishlist };
