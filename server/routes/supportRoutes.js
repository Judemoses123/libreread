const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const { reportBug } = require("../controllers/supportController");
const optionalAuth = require("../middleware/optionalAuth");

const reportLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many reports, try again later" },
});

router.post("/report-bug", reportLimiter, optionalAuth, reportBug);

module.exports = router;
