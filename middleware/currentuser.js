const jwt = require("jsonwebtoken");

const checkUser = (req, res, next) => {
    try {
        const token = req.cookies.token;

        if (token) {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            res.locals.currentUser = {
                id: decoded.id,
                email: decoded.email
            };
        } else {
            res.locals.currentUser = null;
        }

    } catch (error) {
        res.clearCookie("token");
        res.locals.currentUser = null;
    }

    next();
};

module.exports = checkUser;