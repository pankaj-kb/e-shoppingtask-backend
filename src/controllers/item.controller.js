import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { Item } from "../models/item.model.js";

const getHomepageItems = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 12,
    sortBy = "createdAt",
    sortOrder = "desc",
    search,
  } = req.query;

  const userId = req.user?._id;

  if (!userId) {
    throw new APIError(401, "Invalid Access");
  }

  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(12, Math.max(1, parseInt(limit)));

  const filters = {};

  if (search && search.trim()) {
    const searchTerm = search.trim();
    filters.$or = [
      { name: { $regex: searchTerm, $options: "i" } },
    ];
  }

  const sortOptions = {};
  const validSortFields = ["name", "price", "createdAt"];
  const validSortOrders = ["asc", "desc"];

  if (validSortFields.includes(sortBy) && validSortOrders.includes(sortOrder)) {
    sortOptions[sortBy] = sortOrder === "asc" ? 1 : -1;
  } else {
    sortOptions.createdAt = -1;
  }

  const options = {
    page: pageNum,
    limit: limitNum,
    sort: sortOptions,
  };

  const pipeline = [
    { $match: filters },
    { $sort: sortOptions },

    {
      $lookup: {
        from: "wishlists",
        let: { itemId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$owner", new mongoose.Types.ObjectId(userId)] },
                  { $in: ["$$itemId", "$items.item"] },
                ],
              },
            },
          },
        ],
        as: "wishlistMatch",
      },
    },
    {
      $addFields: {
        isInWishlist: { $gt: [{ $size: "$wishlistMatch" }, 0] },
      },
    },
    {
      $project: {
        wishlistMatch: 0,
      },
    },
  ];

  const aggregate = Item.aggregate(pipeline);
  const result = await Item.aggregatePaginate(aggregate, options);

  const priceRange = await Item.aggregate([
    {
      $group: {
        _id: null,
        minPrice: { $min: "$price" },
        maxPrice: { $max: "$price" },
      },
    },
  ]);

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
    filters: {
      priceRange: priceRange[0] || { minPrice: 0, maxPrice: 0 },
      appliedFilters: {
        search: search || null,
        sortBy,
        sortOrder,
      },
    },
  };

  res
    .status(200)
    .json(new APIResponse(200, responseData, "Items fetched successfully"));
});

export { getHomepageItems };
