import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });

  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const countMap = counts.reduce((acc, item) => {
    acc[item._id.toString()] = item.count;
    return acc;
  }, {});

  const data = categories.map((cat) => ({
    ...cat.toObject(),
    productCount: countMap[cat._id.toString()] || 0,
  }));

  res.json({ success: true, categories: data });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image } = req.body;

  const exists = await Category.findOne({ name: name.trim() });
  if (exists) {
    throw new ApiError(400, 'A category with this name already exists');
  }

  const category = await Category.create({ name, description, image });
  res.status(201).json({ success: true, message: 'Category created successfully', category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const { name, description, image } = req.body;
  if (name !== undefined) category.name = name;
  if (description !== undefined) category.description = description;
  if (image !== undefined) category.image = image;

  await category.save();

  res.json({ success: true, message: 'Category updated successfully', category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete a category that still has ${productCount} product(s). Move or delete them first.`
    );
  }

  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted successfully' });
});
