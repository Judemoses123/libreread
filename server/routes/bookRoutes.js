const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
    getSavedBooks,
    saveBook,
    updateSavedBook,
    deleteSavedBook,
    syncProgress,
    getReadingStats,
    checkBookStatus
} = require("../controllers/bookController");

router.use(authMiddleware);

router.get("/", getSavedBooks);
router.post("/", saveBook);
router.get("/stats", getReadingStats);
router.patch("/:gutenId/progress", syncProgress);
router.patch("/:gutenId", updateSavedBook);
router.delete("/:gutenId", deleteSavedBook);
router.get("/check/:gutenId", checkBookStatus);

module.exports = router;
