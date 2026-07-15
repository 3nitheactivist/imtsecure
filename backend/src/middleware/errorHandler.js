const { fail } = require("../lib/response");

function notFoundHandler(req, res) {
  return fail(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(err);

  if (err?.code === "P2002") {
    return fail(res, 409, "A record with this value already exists", {
      fields: err.meta?.target,
    });
  }

  const status = err.status || 500;
  const message = status === 500 ? "Internal server error" : err.message;
  return fail(res, status, message);
}

module.exports = { notFoundHandler, errorHandler };
