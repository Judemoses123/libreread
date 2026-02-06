const mongoose = require('mongoose');

const SavedBookSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    gutenId: { type: Number, required: true },
    status: { type: String, enum: ['to-read', 'reading', 'read'], default: 'to-read' },
    progress: { type: Number, default: 0 }, // 0 to 100
    lastChapter: { type: String, default: 'Introduction' },
    readingTime: { type: Number, default: 0 }, // total minutes
    lastReadAt: { type: Date, default: Date.now },
    savedAt: { type: Date, default: Date.now }
});
SavedBookSchema.index({ userId: 1, gutenId: 1 }, { unique: true });

module.exports = mongoose.models.SavedBook || mongoose.model("SavedBook", SavedBookSchema);
