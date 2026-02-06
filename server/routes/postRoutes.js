const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
    getPosts,
    createPost,
    updatePost,
    deletePost,
} = require("../controllers/postController");

router.use(authMiddleware);

router.get("/", getPosts);
router.post("/", createPost);
router.patch("/:postId", updatePost);
router.delete("/:postId", deletePost);

module.exports = router;
