const asyncHandler = require("../middleware/asyncHandler");
const Task = require("../models/Task");

// @desc    Get tasks for a user, optionally filtered by a specific date
// @route   GET /api/tasks?date=YYYY-MM-DD
// @access  Private
const getTasks = asyncHandler(async (req, res) => {
  const { date, isRevision } = req.query;
  let query = { user: req.user._id };
  
  // If date is provided, filter tasks to that exact day (in user's assumed/local boundaries)
  if (date) {
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);
    query.date = { $gte: startOfDay, $lte: endOfDay };
  }

  // Filter explicitly for revisions if requested
  if (isRevision === 'true') {
    query.isRevision = true;
  } else if (isRevision === 'false') {
    query.isRevision = false;
  }

  // Sort by priority (High first), then pending first, then created time
  const tasks = await Task.find(query)
    .sort({ 
      status: -1, // 'pending' (-1 or before 'completed')
      priority: -1, 
      createdAt: 1 
    });
    
  res.status(200).json(tasks);
});

// @desc    Create new task
// @route   POST /api/tasks
// @access  Private
const createTask = asyncHandler(async (req, res) => {
  const { title, description, category, date, priority, shouldGenerateRevision, relatedSubject, relatedTopic } = req.body;

  if (!title || !date) {
    res.status(400);
    throw new Error("Please provide title and target date");
  }

  const task = await Task.create({
    user: req.user._id,
    title,
    description,
    category,
    priority,
    shouldGenerateRevision: shouldGenerateRevision || false,
    relatedSubject,
    relatedTopic,
    date: new Date(date)
  });

  res.status(201).json(task);
});

// @desc    Update task & handle completion workflows
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  if (task.user.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error("User not authorized to update this task");
  }

  const { status, title, description, category, date, priority, shouldGenerateRevision, relatedSubject, relatedTopic } = req.body;

  // Direct Updates
  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (category !== undefined) task.category = category;
  if (date !== undefined) task.date = new Date(date);
  if (priority !== undefined) task.priority = priority;
  if (shouldGenerateRevision !== undefined) task.shouldGenerateRevision = shouldGenerateRevision;
  if (relatedSubject !== undefined) task.relatedSubject = relatedSubject;
  if (relatedTopic !== undefined) task.relatedTopic = relatedTopic;

  // Status Change (Completion logic)
  if (status && status !== task.status) {
    task.status = status;
    task.completedAt = status === 'completed' ? new Date() : null;
    
    // ---
    // [Phase PRH-3 Hook] Auto-generate Revisions
    // ---
    if (status === 'completed' && task.shouldGenerateRevision && !task.isRevision) {
      const revisionGaps = [2, 7, 15];
      const newRevisions = revisionGaps.map((days, index) => {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + days);
        return {
          user: req.user._id,
          title: `Revise: ${task.title}`,
          description: task.description ? `(Sourced from: ${task.description})` : '',
          category: task.category,
          relatedSubject: task.relatedSubject,
          relatedTopic: task.relatedTopic,
          priority: 'High',
          date: dueDate,
          status: 'pending',
          isRevision: true,
          sourceTaskId: task._id,
          revisionStage: index + 1
        };
      });
      await Task.insertMany(newRevisions);
      task.shouldGenerateRevision = false; // Prevent double generation loops
    }
  }

  const updatedTask = await task.save();
  res.status(200).json(updatedTask);
});

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  if (task.user.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error("User not authorized to delete this task");
  }

  await task.deleteOne();
  res.status(200).json({ id: req.params.id });
});

module.exports = { getTasks, createTask, updateTask, deleteTask };
