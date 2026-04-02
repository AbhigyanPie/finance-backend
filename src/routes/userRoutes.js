const { Router } = require("express");
const UserController = require("../controllers/userController");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");

const router = Router();

// All user management routes require authentication + admin role
router.use(authenticate);

router.get("/", authorize("users:read"), UserController.listUsers);
router.get("/:id", authorize("users:read"), UserController.getUser);
router.patch("/:id", authorize("users:update"), UserController.updateUser);
router.delete("/:id", authorize("users:delete"), UserController.deleteUser);

module.exports = router;
