const express = require('express');
const router = express.Router();
const Task = require('../models/Task');

router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({ ownerId: req.accountId }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, category, dueDate } = req.body || {};
    const task = await Task.create({ title, category, dueDate, ownerId: req.accountId });
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const updates = {};
    if (typeof req.body?.title === 'string') updates.title = req.body.title;
    if (typeof req.body?.category === 'string') updates.category = req.body.category;
    if (typeof req.body?.dueDate === 'string' || req.body?.dueDate === null) updates.dueDate = req.body.dueDate;
    if (typeof req.body?.isCompleted === 'boolean') updates.isCompleted = req.body.isCompleted;

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.accountId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    res.json(task);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;