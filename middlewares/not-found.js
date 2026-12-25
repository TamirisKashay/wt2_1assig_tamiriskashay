function notFound(req, res, next) {
  const err = new Error(`Cannot ${req.method} ${req.originalUrl}`);
  err.status = 404;
  err.code = 'NotFound';
  next(err);
}
module.exports = notFound;
