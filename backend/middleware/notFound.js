// 404 Not Found Middleware
const notFound = (req, res, next) => {
  const error = new Error(`የተጠየቀው መንገድ አልተገኘም (Not Found) - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

export default notFound;
