const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const getDiscoveryFeed = require("../controllers/discoveryController.JS");


router.use(authMiddleware);

router.get("/today", getDiscoveryFeed);

module.exports = router;
