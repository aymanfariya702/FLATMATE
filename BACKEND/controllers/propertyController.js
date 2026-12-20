import mongoose from 'mongoose';
import { Property, SavedProperty } from '../models/index.js';
import { FURNISHING_STATUSES, PROPERTY_TYPES } from '../utils/constants.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/properties
 * Public accommodation discovery endpoint with search, filters, sorting, and pagination.
 * Unavailable or deleted properties are never returned.
 */
export const getProperties = async (req, res, next) => {
  try {
    const {
      q,
      location,
      minRent,
      maxRent,
      propertyType,
      furnishingStatus,
      bedrooms,
      amenities,
      sort = 'newest',
      page = 1,
      limit = 9,
    } = req.query;

    const filter = {
      isDeleted: false,
      availabilityStatus: 'available',
    };

    if (typeof q === 'string' && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { location: regex },
        { address: regex },
      ];
    }

    if (
      typeof location === 'string' &&
      location.trim() &&
      !['all', 'all bengaluru', 'bengaluru'].includes(location.trim().toLowerCase())
    ) {
      filter.location = new RegExp(escapeRegex(location.trim()), 'i');
    }

    if (minRent !== undefined && minRent !== '') {
      const min = Number(minRent);
      if (!Number.isNaN(min) && min >= 0) {
        filter.monthlyRent = { ...filter.monthlyRent, $gte: min };
      }
    }

    if (maxRent !== undefined && maxRent !== '') {
      const max = Number(maxRent);
      if (!Number.isNaN(max) && max >= 0) {
        filter.monthlyRent = { ...filter.monthlyRent, $lte: max };
      }
    }

    if (
      typeof propertyType === 'string' &&
      PROPERTY_TYPES.includes(propertyType)
    ) {
      filter.propertyType = propertyType;
    }

    if (
      typeof furnishingStatus === 'string' &&
      FURNISHING_STATUSES.includes(furnishingStatus)
    ) {
      filter.furnishingStatus = furnishingStatus;
    }

    if (bedrooms !== undefined && bedrooms !== '' && bedrooms !== 'all') {
      if (bedrooms === '4+') {
        filter.bedrooms = { $gte: 4 };
      } else {
        const beds = Number(bedrooms);
        if (!Number.isNaN(beds) && beds >= 0) {
          filter.bedrooms = beds;
        }
      }
    }

    if (typeof amenities === 'string' && amenities.trim()) {
      const amenityList = amenities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      if (amenityList.length > 0) {
        filter.amenities = {
          $all: amenityList.map((item) => new RegExp(`^${escapeRegex(item)}$`, 'i')),
        };
      }
    }

    let sortStage = { createdAt: -1 };
    if (sort === 'rent_asc') sortStage = { monthlyRent: 1, createdAt: -1 };
    if (sort === 'rent_desc') sortStage = { monthlyRent: -1, createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [properties, totalCount] = await Promise.all([
      Property.find(filter)
        .populate('owner', 'fullName profilePhoto role')
        .sort(sortStage)
        .skip(skip)
        .limit(limitNum),
      Property.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      properties,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/properties/saved
 * Returns the authenticated user's saved/wishlisted properties (excluding unavailable or deleted).
 */
export const getSavedProperties = async (req, res, next) => {
  try {
    const savedDocs = await SavedProperty.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: 'property',
        match: { isDeleted: false, availabilityStatus: 'available' },
        populate: { path: 'owner', select: 'fullName profilePhoto role' },
      });

    const properties = savedDocs
      .filter((doc) => Boolean(doc.property))
      .map((doc) => doc.property);

    return res.status(200).json({
      success: true,
      properties,
      savedIds: properties.map((prop) => prop._id.toString()),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/properties/:id/save
 * Adds an available property to the user's wishlist.
 */
export const savePropertyToWishlist = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    const property = await Property.findOne({
      _id: id,
      isDeleted: false,
      availabilityStatus: 'available',
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property is unavailable or no longer listed.',
      });
    }

    await SavedProperty.findOneAndUpdate(
      { user: req.user._id, property: property._id },
      { user: req.user._id, property: property._id },
      { upsert: true, new: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Property saved to your wishlist.',
      propertyId: property._id,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/properties/:id/save
 * Removes a property from the user's wishlist.
 */
export const removePropertyFromWishlist = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    await SavedProperty.deleteOne({ user: req.user._id, property: id });

    return res.status(200).json({
      success: true,
      message: 'Property removed from your wishlist.',
      propertyId: id,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/properties/:id
 * Public property detail endpoint. Never returns unavailable or deleted properties,
 * and exposes only public owner profile fields.
 */
export const getPropertyById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    const property = await Property.findOne({
      _id: id,
      isDeleted: false,
      availabilityStatus: 'available',
    }).populate('owner', 'fullName profilePhoto role createdAt');

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found or no longer available.',
      });
    }

    return res.status(200).json({
      success: true,
      property,
    });
  } catch (error) {
    return next(error);
  }
};
