import express from "express";
import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  searchUsers,
  loginUser,
  logoutUser,
  updateProfilePicture,
  removeProfilePicture
} from "../controllers/userController.js";
import { protect, authorizeUserAccess,  isOwner, adminOnly } from "../middleware/authMiddleware.js";

import { updateUserRole } from "../controllers/userController.js";

import { paginate } from "../middleware/paginate.js"
import User from "../models/userModel.js";

import { validateBody } from "../middleware/schemaValidation.js";
import { createSchema, loginSchema, getUserByIdSchema, updateUserSchema, deleteUserSchema, searchUserSchema } from "../validations/authSchema.js";
import upload from "../middleware/multer.js";


const router = express.Router();

router.post("/login", validateBody(loginSchema), loginUser);
router.post("/",
  upload.single("profilePicture"),
   validateBody(createSchema),
   createUser);
router.post("/logout", logoutUser);
router.get("/search", validateBody(searchUserSchema), searchUsers);
router.get("/:id", validateBody(getUserByIdSchema), getUserById);

router.get(
  "/",
  paginate(User, {
    select: "-password",
  }),
  getAllUsers
)
router.use(protect);

router.get("/", paginate(User), getAllUsers);
router.post("/", createUser);
router.get("/", protect, adminOnly, getAllUsers);

router.patch(
  "/:id/profile-picture", authorizeUserAccess,
  upload.single("profilePicture"),
  updateProfilePicture 
);
router.delete(
  "/:id/remove-profile-picture",
  authorizeUserAccess,
  removeProfilePicture
);

router.patch("/:id", validateBody(updateUserSchema), protect, authorizeUserAccess, updateUser);
router.patch("/:id/role", protect, adminOnly, updateUserRole);
router.delete("/:id", validateBody(deleteUserSchema), protect, authorizeUserAccess, deleteUser);

export default router;
