import User from '../models/userModel.js';

export const getMe = (req, res) => {
  const user = req.user;
  res.status(200).json({
    status: 'success',
    data: {
      user,
    },
  });
};

export const getAllUsers = async (req, res, next) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;
  const total = await User.countDocuments();

  const users = await User.find().sort('-createdAt').skip(skip).limit(limit);

  res.status(200).json({
    status: 'success',
    results: users.length,
    total,
    data: {
      users,
    },
  });
};
