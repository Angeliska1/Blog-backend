import User from "../models/userModel.js";
import mongoose from "mongoose";
import generateToken from "../utils/generateToken.js";
import { raw } from "express";
import { createSchema, getUserByIdSchema, loginSchema, updateUserSchema, deleteUserSchema, searchUserSchema } from "../validations/authSchema.js";
import CloudinaryService from "../services/cloudinaryService.js";

// Create a new user
export const createUser = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
     if (existingUser) {
      if(req.file) {
        CloudinaryService.deleteLocalFile(req.file.path);
      }
       res.status(400);
       throw new Error("User already exists");
    }

    const user = { firstName,
       lastName, 
       email, 
       password, 
       role: role || "reader" };

//handle profile picture upload if file is provided
      if(req.file){
        try {
          //create a user first so we can get the userId
          const tempUser = new User(user);
          const savedUser = await tempUser.save();

          //upload profile picture to cloudinary
          const uploadResult = await CloudinaryService.
          uploadProfilePicture(
            req.file.path,
            savedUser._id
          );

          console.log(uploadResult);
          //update  user with profile piture data (just public_id 
          // and secure url)
          savedUser.profilePicture = {
            public_id: uploadResult.public_id,
            secure_url: uploadResult.secure_url,
          };

          await savedUser.save();

          //generate JWT token
          generateToken(res, savedUser._id);

          res.status(201).json({
            success: true,
            message: "User created successfully with profile picture",
            data: savedUser,
          });

        } catch (uploadError) {
          console.error("Profile picture upload failed:", uploadError);

          //still create user without profile picture
          const newUser = await User.create(user);
          generateToken(res, newUser._id);

          res.status(201).json({
            success: true,
            message: "User created successfully (profile picture upload failed)",
            data: newUser,
            warning: "Profile picture could not be uploaded",
          });
        }
      }else{
        const user = await User.create(user);
            if(user){
              generateToken(res, user._id)
              res.status(201).json({
                success: true,
                message: "User created successfully",
                data: user,
              });
            }else{
              res.status(400);
              throw new Error("Invalid user data");
            };
      };
    
  } catch (error) {
    //clean up uploaded file on any error
    if(req.file) {
      CloudinaryService.deleteLocalFile(req.file.path);
    }
    next(error)
  }
};

export const loginUser = async (req, res, next) => {
  try{
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
         message: "validation failed",
         errors: error.details.map((d) => d.message),
         });
        }

  const { email, password } = value;

  const user = await User.findOne({ email });

  if (user && (await user.matchPassword(password))) {
    generateToken(res, user._id);
    res.status(200).json({ message: "User logged in" });
  } 
  else {
    res.status(401);
    throw new Error("Invalid email or password");
  }
} catch(error){
  next(error);
}
};

export const logoutUser = (req, res, next) => {
  try{
  res.clearCookie("jwt", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  return res.status(200).json({ message: "Logged out successfully" });
} catch(error){
  next(error);
};
};

export const getAllUsers = async (req, res, next) => {
  try {
    res.status(200).json({
      paginateData: res.locals.paginatedResults,
    })
  } catch (err) {
    next(err);
  }
};

export const getUserById = async (req, res, next) => {
  try {

    const { error, value } = getUserByIdSchema.validate(req.params);
    if(error){
      return res.status(400).json({
         message: "validation failed",
         errors: error.details.map((d) => d.message),
         });
    }

    const { id } = value;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid user id" });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req, res, next) => {
   try {

    const { error, value } = updateUserSchema.validate(req.body);

    if(error){
      return res.status(400).json({
         message: "validation failed",
         errors: error.details.map((d) => d.message),
         });
    }

    const { firstName, lastName, email, password } = value;

      const updatedUser = await User.findByIdAndUpdate(
        req.params.id,
        { firstName, lastName, email, password },
        { new: true }
      );

      if (!updatedUser) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }

      res.status(200).json({
        success: true,
        message: "User updated successfully",
        data: updatedUser,
      });

  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({ message: "Role is required" });
    }

    if (req.user._id.toString() === req.params.id.toString()) {
      return res.status(403).json({ message: "Admins cannot change their own role" });
  }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    );

    if (!updatedUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  };
};

export const deleteUser = async (req, res, next) => {
  try{
  
    const { error, value } = deleteUserSchema.validate(req.params);
    if(error){
      return res.status(400).json({
         message: "validation failed",
         errors: error.details.map((d) => d.message),
         });
    }
    const { id } = value;

    const deleteUser = await User.findByIdAndDelete(id);

  if(!deleteUser){
    return res
      .status(404)
      .json({ success: false, message: "User not found" });
  }
  res.status(200).json({
    success: true,
    message: "User deleted",
    data: deleteUser
  });

    res.status(403).json({success: false,
      message: "Not authorized" });
  
} catch(error){
  next(error);
};
};

//search users by first or last name
export const searchUsers = async (req, res, next) => {
  try {
    const { error, value } = searchUserSchema.validate(req.query); 
     if (error) {
      return res.status(400).json({
        message: "Validation failed",
        errors: error.details.map((d) => d.message),
      });
    }

    const { name } = value;
    if (!name) return res.status(400).json({ message: "Query param 'name' is required" });

    //search on firstName OR lastName
    const regex = new RegExp(name, "i");
    const users = await User.find({ $or: [{ firstName: regex }, { lastName: regex }] });
    return res.json(users);
  } catch (err) {
    next(err);
  }
};

//upload profile picture
export const updateProfilePicture = async (req, res, next) => {
  try {
     const userId = req.params.id

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    };

    //find user by id
    const user = await User.findById(userId);
    if(!user) {
      CloudinaryService.deleteLocalFile(req.file.path);
      return res.status(404).json({
        success: false,
        message: "User not found",
      })
    }

    //delete old profile picture from cloudinary if exists
    if(user.profilePicture?.public_id) {
      await CloudinaryService.deleteImage(user.profilePicture.public_id)
    }

    const uploadResult = await CloudinaryService.uploadProfilePicture(req.file.path, userId)
      //update user profile picture 
      user.profilePicture = {
        public_id: uploadResult.public_id,
        secure_url: uploadResult.secure_url,
      }
      await user.save();
    res.status(200).json({
      success: true,
      message: "Profile picture updated successfully",
      data: {
        profilePicture: user.profilePicture,
      }
    })
  } catch (error) {
     if (req.file) {
        CloudinaryService.deleteLocalFile(req.file.path);
      }
      next(error);
  }
  }

export const removeProfilePicture = async (req, res, next) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.profilePicture?.public_id) {
      return res.status(400).json({
        success: false,
        message: "No profile picture to remove",
      });
    }

    //delete profile picture from cloudinary
    const deleted = await CloudinaryService.deleteImage
    (user.profilePicture.public_id);
    
      if (deleted) {
        //remove profile picture from user document
        user.profilePicture = {
          public_id: null,
          secure_url: null,
        };
        await user.save();
    
        res.status(200).json({
          success: true,
          message: "Profile picture removed successfully",
        });
      } else {
        res.status(500).json({
          success: false,
          message: "Failed to remove profile picture from cloudinary",
        });
      }
  } catch (error) {
  next(error);
}
}