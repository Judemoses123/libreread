const jwt = require("jsonwebtoken");
const User = require("../models/User")

// like authMiddleware but lets guests through
const optionalAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
        try {
            const decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
            req.user = await User.findById(decoded.userId);
        } catch (err) {
            req.user = null;
        }
    }
    next();
};

module.exports = optionalAuth;
