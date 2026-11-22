
const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
    try {
        console.log("Auth middleware executed:", req.originalUrl);
        // STEP 1: Read JWT from browser cookie
        const token = req.cookies.token;

        // STEP 2: Check whether token exists
        if (!token) {
            return res.redirect("/home/login");
        }

        // STEP 3: Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        console.log(decoded.role);

        // STEP 4: Attach authenticated user to request
        req.user = {
            id: decoded.id,
            email: decoded.email,
            role: decoded.role
        };

        // STEP 5: Allow request to continue
        next();

    } catch (error) {
        console.error("Authentication Error:", error.message);

        // Invalid or expired token
        res.clearCookie("token");

        return res.redirect("/home/login");
    }
};

module.exports = authMiddleware;
