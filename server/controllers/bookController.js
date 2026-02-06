const SavedBook = require("../models/SavedBook");

/**
 * GET /saved-books
 * Get all saved books for the logged-in user
 */
const getSavedBooks = async (req, res) => {
    try {
        const userId = req.user._id;
        const savedBooks = await SavedBook
            .find({ userId })
            .sort({ lastReadAt: -1, savedAt: -1 }); // Show recently read first

        res.status(200).json({ savedBooks });
    } catch (err) {
        res.status(500).json({ message: "Failed to fetch saved books" });
    }
};

/**
 * POST /saved-books
 * Save a book (by Gutenberg ID)
 * body: { gutenId }
 */
const saveBook = async (req, res) => {
    try {
        const userId = req.user._id;
        const { gutenId } = req.body;

        if (!gutenId) return res.status(400).json({ message: "gutenId is required" });

        const savedBook = await SavedBook.create({
            userId,
            gutenId,
            status: 'to-read',
            progress: 0,
            lastChapter: 'Not started'
        });

        res.status(201).json({ savedBook });
    } catch (err) {
        if (err.code === 11000) return res.status(409).json({ message: "Already in library" });
        res.status(500).json({ message: "Failed to save book" });
    }
};

/**
 * PATCH /saved-books/:gutenId
 * Update saved book status (to-read, reading, read)
 * body: { status }
 */
const updateSavedBook = async (req, res) => {
    try {
        const userId = req.user._id;
        const { gutenId } = req.params;
        const { status } = req.body;

        const savedBook = await SavedBook.findOneAndUpdate(
            { userId, gutenId },
            { $set: { status } },
            { new: true }
        );

        if (!savedBook) {
            return res.status(404).json({ message: "Saved book not found" });
        }

        res.status(200).json({ savedBook });
    } catch (err) {
        console.error("UpdateSavedBook error:", err);
        res.status(500).json({ message: "Failed to update saved book" });
    }
};

/**
 * DELETE /saved-books/:gutenId
 * Unsave a book
 */
const deleteSavedBook = async (req, res) => {
    try {
        const userId = req.user._id;
        const { gutenId } = req.params;

        const deleted = await SavedBook.findOneAndDelete({
            userId,
            gutenId,
        });

        if (!deleted) {
            return res.status(404).json({ message: "Saved book not found" });
        }

        res.status(200).json({ message: "Book removed from saved" });
    } catch (err) {
        console.error("DeleteSavedBook error:", err);
        res.status(500).json({ message: "Failed to remove saved book" });
    }
};

const syncProgress = async (req, res) => {
    try {
        const { progress, lastChapter, readingTimeDelta } = req.body;
        const { gutenId } = req.params;
        const userId = req.user._id;

        // Determine status: If they've started, mark as reading. 
        // If progress is 100, mark as read.
        let statusUpdate = {};
        if (progress > 0 && progress < 100) statusUpdate.status = "reading";
        if (progress >= 100) statusUpdate.status = "read";

        const updated = await SavedBook.findOneAndUpdate(
            { userId, gutenId },
            {
                $set: {
                    progress,
                    lastChapter: lastChapter || "Current Section",
                    lastReadAt: new Date(),
                    ...statusUpdate
                },
                $inc: { readingTime: readingTimeDelta || 0 }
            },
            { new: true }
        );

        if (!updated) return res.status(404).json({ message: "Book not found in library" });

        res.status(200).json(updated);
    } catch (err) {
        console.error("Sync error:", err);
        res.status(500).json({ message: "Sync failed" });
    }
};

const getReadingStats = async (req, res) => {
    try {
        const stats = await SavedBook.aggregate([
            { $match: { userId: req.user._id } },
            {
                $group: {
                    _id: null,
                    totalMinutes: { $sum: "$readingTime" },
                    booksFinished: { $sum: { $cond: [{ $eq: ["$status", "read"] }, 1, 0] } },
                    activeBooks: { $sum: { $cond: [{ $eq: ["$status", "reading"] }, 1, 0] } },
                    totalSaved: { $count: {} }
                }
            }
        ]);

        const defaultStats = { totalMinutes: 0, booksFinished: 0, activeBooks: 0, totalSaved: 0 };
        res.status(200).json(stats[0] || defaultStats);
    } catch (err) {
        res.status(500).json({ message: "Stats error" });
    }
};

/**
 * GET /books/check/:gutenId
 * Check if a specific book is in the user's library
 */
const checkBookStatus = async (req, res) => {
    try {
        const userId = req.user._id;
        const { gutenId } = req.params;
        const book = await SavedBook.findOne({ userId, gutenId });
        res.status(200).json({ isSaved: !!book, status: book?.status || null, progress: book?.progress || 0, lastChapter: book?.lastChapter || null });
    } catch (err) {
        res.status(500).json({ message: "Error checking status" });
    }
};

module.exports = {
    getSavedBooks,
    saveBook,
    updateSavedBook,
    deleteSavedBook,
    syncProgress,
    getReadingStats,
    checkBookStatus
};
