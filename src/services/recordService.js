const RecordModel = require("../models/recordModel");
const { NotFoundError } = require("../utils/errors");

const RecordService = {
  /**
   * Create a new financial record.
   * The creating user's ID is attached automatically.
   */
  createRecord(data, userId) {
    return RecordModel.create({
      userId,
      amount: data.amount,
      type: data.type,
      category: data.category,
      date: data.date,
      description: data.description,
    });
  },

  /**
   * Get a single record by ID.
   */
  getRecord(id) {
    const record = RecordModel.findById(id);
    if (!record) throw new NotFoundError("Financial record");
    return record;
  },

  /**
   * List records with filters, search, pagination, and sorting.
   */
  listRecords(filters) {
    return RecordModel.findAll(filters);
  },

  /**
   * Update a record.
   */
  updateRecord(id, fields) {
    const existing = RecordModel.findById(id);
    if (!existing) throw new NotFoundError("Financial record");

    return RecordModel.update(id, fields);
  },

  /**
   * Soft delete a record.
   */
  deleteRecord(id) {
    const existing = RecordModel.findById(id);
    if (!existing) throw new NotFoundError("Financial record");

    return RecordModel.softDelete(id);
  },

  /**
   * Get distinct categories for filtering UI.
   */
  getCategories() {
    return RecordModel.getCategories();
  },
};

module.exports = RecordService;
