export const getMe = (req, res) => {
  const user = req.user;
  res.status(200).json({
    status: 'success',
    data: {
      user,
    },
  });
};
