const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
    getPosts,
    getPostDetail,
    getComments,
    addComment,
    toggleLike,
    createPost,
    deletePost
} = require("../controllers/postController");

router.use(authMiddleware);

router.get("/", getPosts);
router.get("/:postId", getPostDetail);
router.get("/:postId/comments", getComments);
router.post("/:postId/comments", addComment);
router.post("/:postId/like", toggleLike);
router.post("/", createPost);
router.delete("/:postId", deletePost);

module.exports = router;
