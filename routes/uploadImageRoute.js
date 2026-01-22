import { Router } from "express";
import cloudinary from "../config/cloudinaryConfig.js";
import upload from "../middleware/multer.js";

const router = Router();

router.post("/", upload.single('image'), async (req, res) => {
  try {
    // Upload image to Cloudinary
    const uploadResult = await cloudinary.uploader
    .upload(req.file.path, {
      public_id: "profilePictures",
  })
  .catch((error) => {
    console.error(error);
    return res.status(500).json({
       success: false,
       message: "An error has occured",
    });
  });
  console.log(uploadResult);
} catch (error) {
  console.log(error);
   res.json({
    success: false,
    message: "Could not upload image",
  });
  next(error);
}
});

export default router;