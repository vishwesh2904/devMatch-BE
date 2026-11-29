const express = require("express");
const profileRouter = express.Router();
const userAuth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { updateUserSchema } = require("../validators/user.validator");
const cloudinary = require("../config/cloudinary");
const upload = require("../middlewares/upload");

profileRouter.get("/profile/view", userAuth, (req, res) => {
  res.status(200).json({ user: req.user });
});

profileRouter.patch(
  "/profile/update",
  userAuth,
  validate(updateUserSchema),
  async (req, res) => {
    try {
      req.user.set(req.body);
      const updatedUser = await req.user.save();
      const userObject = updatedUser.toObject();
      delete userObject.password;

      return res.status(200).json({
        message: "Profile updated successfully",
        user: userObject,
      });
    } catch (err) {
      if (err.name === "ValidationError" || err.name === "CastError") {
        const errors =
          err.name === "ValidationError"
            ? Object.values(err.errors).map(({ path, message }) => ({
                field: path,
                message,
              }))
            : [{ field: err.path, message: err.message }];

        return res.status(400).json({
          message: "Profile update failed validation",
          errors,
        });
      }

      console.error("Error updating profile:", err);
      return res.status(500).json({
        message: "Unable to update profile. Please try again later",
      });
    }
  },
);
profileRouter.post(
  "/profile/upload-image",
  userAuth,
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Please select an image" });
      }

      const { imageType } = req.body;
      if (!["profilePicture", "bannerImage"].includes(imageType)) {
        return res.status(400).json({
          message: "imageType must be profilePicture or bannerImage",
        });
      }

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "devmatch/profile-images" },
          (error, uploadedImage) => {
            if (error) return reject(error);
            resolve(uploadedImage);
          },
        );

        stream.end(req.file.buffer);
      });

      req.user[imageType] = result.secure_url;
      await req.user.save();

      return res.status(200).json({
        message: "Image uploaded successfully",
        user: {
          profilePicture: req.user.profilePicture,
          bannerImage: req.user.bannerImage,
        },
      });
    } catch (err) {
      console.error("Image upload failed:", err);
      return res.status(500).json({ message: "Image upload failed" });
    }
  },
);

profileRouter.post(
  "/profile/photos",
  userAuth,
  upload.array("images", 10),
  async (req, res) => {
    try {
      if (!req.files?.length) {
        return res
          .status(400)
          .json({ message: "Please select at least one image" });
      }

      const uploadedPhotos = await Promise.all(
        req.files.map(
          (file) =>
            new Promise((resolve, reject) => {
              const stream = cloudinary.uploader.upload_stream(
                { folder: "devmatch/gallery" },
                (error, result) => {
                  if (error) return reject(error);
                  resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                  });
                },
              );

              stream.end(file.buffer);
            }),
        ),
      );

      req.user.photos.push(...uploadedPhotos);
      await req.user.save();

      return res.status(201).json({
        message: "Photos uploaded successfully",
        photos: req.user.photos,
      });
    } catch (err) {
      console.error("Gallery upload failed:", err);
      return res.status(500).json({ message: "Photo upload failed" });
    }
  },
);

module.exports = profileRouter;
