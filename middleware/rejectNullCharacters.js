// Postgres can't compare text with a null character, so nothing can match it.
function rejectNullCharacters(req, res, next) {
    if (/%00/.test(req.url)) {
        return res.status(400).json({ message: "The address contains a character that can't be used" });
    }
    next();
}

module.exports = rejectNullCharacters;
