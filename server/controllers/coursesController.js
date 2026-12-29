const Course = require('../models/Course');

// @desc    Get all courses/boards/exams
// @route   GET /api/courses
// @access  Public
const getCourses = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.category) query.category = req.query.category;
    if (req.query.stream) query.stream = req.query.stream;
    const courses = await Course.find(query).sort({ category: 1, stream: 1, name: 1 });
    res.json(courses);
  } catch (error) {
    next(error);
  }
};

const normalizeKey = (str = '') => String(str).toLowerCase().replace(/[^a-z0-9]/g, '');

// @desc    Create a course/board/exam
// @route   POST /api/courses
// @access  Private/Admin
const createCourse = async (req, res, next) => {
  try {
    const { name, category, stream, description, levelLabel, durationYears, maxSemesters, branches } = req.body;
    const trimmedName = (name || '').trim();
    if (!trimmedName) {
      res.status(400);
      throw new Error('Course or board name is required');
    }

    const allCourses = await Course.find({}, 'name').lean();
    const incomingKey = normalizeKey(trimmedName);
    const duplicate = allCourses.find((c) => normalizeKey(c.name) === incomingKey);

    if (duplicate) {
      res.status(400);
      throw new Error(`"${duplicate.name}" already exists! Please select it instead of creating a duplicate.`);
    }

    const course = await Course.create({
      name: trimmedName,
      category: category || 'college',
      stream: stream || (category === 'school' ? 'School Boards' : 'General'),
      description: description || '',
      levelLabel: levelLabel || (category === 'school' ? 'Class' : 'Semester'),
      durationYears: Number(durationYears) || (category === 'school' ? 12 : 3),
      maxSemesters: Number(maxSemesters) || (category === 'school' ? 12 : 6),
      branches: Array.isArray(branches) && branches.length > 0 ? branches : ['General']
    });

    res.status(201).json(course);
  } catch (error) {
    next(error);
  }
};

// @desc    Add a branch/stream to an existing course
// @route   POST /api/courses/:id/branches
// @access  Private/Admin
const addBranch = async (req, res, next) => {
  try {
    const branch = (req.body.branch || '').trim();
    if (!branch) {
      res.status(400);
      throw new Error('Branch name is required');
    }
    const course = await Course.findById(req.params.id);
    if (!course) {
      res.status(404);
      throw new Error('Course not found');
    }
    const exists = course.branches.some((b) => normalizeKey(b) === normalizeKey(branch));
    if (exists) {
      res.status(400);
      throw new Error(`Branch "${branch}" already exists in ${course.name}`);
    }
    course.branches.push(branch);
    await course.save();
    res.json(course);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a course
// @route   PUT /api/courses/:id
// @access  Private/Admin
const updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      res.status(404);
      throw new Error('Course not found');
    }

    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json(updatedCourse);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a course
// @route   DELETE /api/courses/:id
// @access  Private/Admin
const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      res.status(404);
      throw new Error('Course not found');
    }

    await course.deleteOne();
    res.json({ message: 'Course removed' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCourses, createCourse, addBranch, updateCourse, deleteCourse };
