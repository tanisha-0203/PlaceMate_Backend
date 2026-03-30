const express = require("express");
const router = express.Router();
const asyncHandler = require("../middleware/asyncHandler");
const { protect } = require("../middleware/authMiddleware");

const {
  getTasks,
  createTask,
  updateTask,
  deleteTask
} = require("../controllers/taskController");

router.route("/")
  .get(protect, asyncHandler(getTasks))
  .post(protect, asyncHandler(createTask));

router.route("/:id")
  .put(protect, asyncHandler(updateTask))
  .delete(protect, asyncHandler(deleteTask));

module.exports = router;
