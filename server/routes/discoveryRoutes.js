const express = require("express");
const router = express.Router();
const getDiscoveryFeed = require("../controllers/discoveryController");

router.get("/today", getDiscoveryFeed);

module.exports = router;
