// Express's default error page is HTML and includes the stack trace, which
// shows file paths on the server. Answer in JSON like the rest of the API.
// Express recognises an error handler by its four arguments, so keep `next`.
function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Request body is not valid JSON" });
    }

    const status = err.status || err.statusCode || 500;
    if (status >= 500) {
        console.error(err);
        return res.status(status).json({ message: "Something went wrong on the server" });
    }

    res.status(status).json({ message: err.message });
}

module.exports = errorHandler;
