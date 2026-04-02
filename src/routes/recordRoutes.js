const { Router } = require("express");
const RecordController = require("../controllers/recordController");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");

const router = Router();

// All record routes require authentication
router.use(authenticate);

// Read operations — accessible by all roles
router.get("/", authorize("records:read"), RecordController.listRecords);
router.get("/categories", authorize("records:read"), RecordController.getCategories);
router.get("/:id", authorize("records:read"), RecordController.getRecord);

// Write operations — admin only
router.post("/", authorize("records:create"), RecordController.createRecord);
router.patch("/:id", authorize("records:update"), RecordController.updateRecord);
router.delete("/:id", authorize("records:delete"), RecordController.deleteRecord);

module.exports = router;
