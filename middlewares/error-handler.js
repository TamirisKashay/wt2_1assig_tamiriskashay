function errorHandler(err, req, res, next) {
  const status = Number.isInteger(err.status) ? err.status : 500;
  const isApi = req.originalUrl.startsWith('/api/');
  if (status >= 500) console.error(err.stack || err);
  if (isApi) {
    const payload = {
      error: err.code || (status === 404 ? 'NotFound' : status === 409 ? 'Conflict' : 'InternalError'),
      message: status >= 500 ? 'Internal server error' : err.message,
    };
    if (err.details) payload.details = err.details;
    return res.status(status).json(payload);
  }
  if (status === 400 && err.formValues && req.method === 'POST' && req.originalUrl.startsWith('/events')) {
    const isEdit = Boolean(req.params && req.params.id);
    return res.status(400).render('events/form', {
      mode: isEdit ? 'edit' : 'create',
      item: isEdit ? { ...res.locals.item, ...err.formValues, id: req.params.id } : err.formValues,
      errors: err.details || { _form: err.message },
    });
  }
  return res.status(status).render('error', {
    status,
    title: status === 404 ? 'Page Not Found' : status === 409 ? 'Conflict' : 'Error',
    message: status >= 500 ? 'Something went wrong on our side.' : err.message,
    details: err.details || null,
  });
}
module.exports = errorHandler;
