import mongoose from 'mongoose';
import { ContactRequest, Property } from '../models/index.js';
import {
  FURNISHING_STATUSES,
  PROPERTY_AVAILABILITY_STATUSES,
  PROPERTY_TYPES,
} from '../utils/constants.js';

const parseStringList = (input) => {
  if (Array.isArray(input)) {
    return [...new Set(input.map((item) => String(item).trim()).filter(Boolean))];
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return [...new Set(parsed.map((item) => String(item).trim()).filter(Boolean))];
        }
      } catch {
        return [];
      }
    }
    return [...new Set(trimmed.split(',').map((item) => item.trim()).filter(Boolean))];
  }
  return [];
};

const validatePropertyFields = (body) => {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const propertyType = body.propertyType;
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const monthlyRent = Number(body.monthlyRent);
  const deposit = Number(body.deposit);
  const bedrooms = Number(body.bedrooms);
  const furnishingStatus = body.furnishingStatus || 'semi_furnished';
  const availabilityStatus = body.availabilityStatus || 'available';

  if (title.length < 5 || title.length > 150) {
    return { error: 'Property title must be between 5 and 150 characters.' };
  }
  if (description.length < 20 || description.length > 3000) {
    return { error: 'Description must be between 20 and 3000 characters.' };
  }
  if (!PROPERTY_TYPES.includes(propertyType)) {
    return { error: 'Property type must be room, flat, or pg.' };
  }
  if (!location || location.length > 100) {
    return { error: 'Please provide a valid Bengaluru location.' };
  }
  if (!address || address.length > 300) {
    return { error: 'Please provide a valid property address.' };
  }
  if (Number.isNaN(monthlyRent) || monthlyRent < 500) {
    return { error: 'Monthly rent must be at least ₹500.' };
  }
  if (Number.isNaN(deposit) || deposit < 0) {
    return { error: 'Security deposit cannot be negative.' };
  }
  if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 20) {
    return { error: 'Number of bedrooms must be an integer between 0 and 20.' };
  }
  if (!FURNISHING_STATUSES.includes(furnishingStatus)) {
    return { error: 'Invalid furnishing status.' };
  }
  if (!PROPERTY_AVAILABILITY_STATUSES.includes(availabilityStatus)) {
    return { error: 'Invalid availability status.' };
  }

  return {
    data: {
      title,
      description,
      propertyType,
      location,
      address,
      monthlyRent,
      deposit,
      bedrooms,
      furnishingStatus,
      amenities: parseStringList(body.amenities),
      availabilityStatus,
    },
  };
};

/**
 * GET /api/owner/properties
 * Lists all non-deleted properties belonging to the authenticated owner plus summary metrics.
 */
export const getOwnerProperties = async (req, res, next) => {
  try {
    const [properties, pendingRequestsCount] = await Promise.all([
      Property.find({ owner: req.user._id, isDeleted: false }).sort({
        createdAt: -1,
      }),
      ContactRequest.countDocuments({
        receiver: req.user._id,
        status: 'pending',
      }),
    ]);

    const summary = properties.reduce(
      (acc, item) => {
        acc.total += 1;
        if (item.availabilityStatus === 'available') acc.available += 1;
        else if (item.availabilityStatus === 'occupied') acc.occupied += 1;
        else acc.inactive += 1;
        return acc;
      },
      {
        total: 0,
        available: 0,
        occupied: 0,
        inactive: 0,
        pendingRequests: pendingRequestsCount,
      }
    );

    return res.status(200).json({
      success: true,
      summary,
      properties,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/owner/properties
 * Creates a new property listing owned by the authenticated owner.
 */
export const createOwnerProperty = async (req, res, next) => {
  try {
    const { error, data } = validatePropertyFields(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const uploadedImages = Array.isArray(req.files)
      ? req.files.map((file) => `/uploads/properties/${file.filename}`)
      : [];

    const property = await Property.create({
      ...data,
      owner: req.user._id,
      images: uploadedImages,
    });

    return res.status(201).json({
      success: true,
      message: 'Property listing published successfully.',
      property,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMessage =
        Object.values(error.errors)[0]?.message || 'Invalid property details.';
      return res.status(400).json({ success: false, message: firstMessage });
    }
    return next(error);
  }
};

/**
 * PUT /api/owner/properties/:id
 * Updates an existing property belonging to the authenticated owner.
 */
export const updateOwnerProperty = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    const property = await Property.findOne({ _id: id, isDeleted: false });
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    if (property.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit another owner’s property.',
      });
    }

    const { error, data } = validatePropertyFields(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const retainedImages =
      req.body.existingImages !== undefined
        ? parseStringList(req.body.existingImages).filter((img) =>
            property.images.includes(img)
          )
        : property.images;

    const newImages = Array.isArray(req.files)
      ? req.files.map((file) => `/uploads/properties/${file.filename}`)
      : [];

    const combinedImages = [...retainedImages, ...newImages];
    if (combinedImages.length > 15) {
      return res.status(400).json({
        success: false,
        message: 'You can keep up to 15 images per property.',
      });
    }

    Object.assign(property, data, { images: combinedImages });
    await property.save();

    return res.status(200).json({
      success: true,
      message: 'Property listing updated successfully.',
      property,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMessage =
        Object.values(error.errors)[0]?.message || 'Invalid property details.';
      return res.status(400).json({ success: false, message: firstMessage });
    }
    return next(error);
  }
};

/**
 * DELETE /api/owner/properties/:id
 * Soft-deletes a property owned by the authenticated owner so it never appears publicly.
 */
export const deleteOwnerProperty = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    const property = await Property.findOne({ _id: id, isDeleted: false });
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    if (property.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete another owner’s property.',
      });
    }

    property.isDeleted = true;
    property.availabilityStatus = 'inactive';
    await property.save();

    return res.status(200).json({
      success: true,
      message: 'Property listing deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};
