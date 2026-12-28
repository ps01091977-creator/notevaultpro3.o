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

// @desc    Create a course/board/exam
// @route   POST /api/courses
// @access  Private/Admin
const createCourse = async (req, res, next) => {
  try {
    const { name, category, stream, description, levelLabel, durationYears, maxSemesters, branches } = req.body;
    const courseExists = await Course.findOne({ name });

    if (courseExists) {
      res.status(400);
      throw new Error('Course or board already exists');
    }

    const course = await Course.create({
      name: name.trim(),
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

module.exports = { getCourses, createCourse, updateCourse, deleteCourse };
