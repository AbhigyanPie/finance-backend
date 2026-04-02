const RecordService = require("../services/recordService");
const {
  requireFields,
  validateEnum,
  validatePositiveNumber,
  validateDate,
  parsePagination,
} = require("../utils/validators");

const VALID_TYPES = ["income", "expense"];

const RecordController = {
  /**
   * POST /api/records
   */
  async createRecord(req, res, next) {
    try {
      requireFields(req.body, ["amount", "type", "category", "date"]);

      const amount = validatePositiveNumber(req.body.amount, "Amount");
      validateEnum(req.body.type, VALID_TYPES, "type");
      validateDate(req.body.date);

      const record = RecordService.createRecord(
        { ...req.body, amount },
        req.user.id
      );

      res.status(201).json({
        success: true,
        message: "Record created successfully",
        data: { record },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/records
   * Supports query params: type, category, startDate, endDate, search, sortBy, sortOrder, page, limit
   */
  async listRecords(req, res, next) {
    try {
      const { page, limit, offset } = parsePagination(req.query);
      const { type, category, startDate, endDate, search, sortBy, sortOrder } = req.query;

      if (type) validateEnum(type, VALID_TYPES, "type");
      if (startDate) validateDate(startDate);
      if (endDate) validateDate(endDate);

      const { records, total } = RecordService.listRecords({
        type,
        category,
        startDate,
        endDate,
        search,
        sortBy,
        sortOrder,
        limit,
        offset,
      });

      res.status(200).json({
        success: true,
        data: {
          records,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/records/categories
   * Returns distinct categories for filter dropdowns.
   */
  async getCategories(req, res, next) {
    try {
      const categories = RecordService.getCategories();

      res.status(200).json({
        success: true,
        data: { categories },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/records/:id
   */
  async getRecord(req, res, next) {
    try {
      const record = RecordService.getRecord(req.params.id);

      res.status(200).json({
        success: true,
        data: { record },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/records/:id
   */
  async updateRecord(req, res, next) {
    try {
      const updates = {};
      const { amount, type, category, date, description } = req.body;

      if (amount !== undefined) updates.amount = validatePositiveNumber(amount, "Amount");
      if (type !== undefined) {
        validateEnum(type, VALID_TYPES, "type");
        updates.type = type;
      }
      if (category !== undefined) updates.category = category;
      if (date !== undefined) {
        validateDate(date);
        updates.date = date;
      }
      if (description !== undefined) updates.description = description;

      const record = RecordService.updateRecord(req.params.id, updates);

      res.status(200).json({
        success: true,
        message: "Record updated successfully",
        data: { record },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * DELETE /api/records/:id  (soft delete)
   */
  async deleteRecord(req, res, next) {
    try {
      RecordService.deleteRecord(req.params.id);

      res.status(200).json({
        success: true,
        message: "Record deleted successfully",
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = RecordController;
