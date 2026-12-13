const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const {
    signup,
    login,
    googleLogin,
    getMe
} = require("../controllers/authController")
const authMiddleware = require("../middleware/authMiddleware");

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts, try again in a few minutes" },
});

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/google", authLimiter, googleLogin);
router.get("/me", authMiddleware, getMe);

module.exports = router;
