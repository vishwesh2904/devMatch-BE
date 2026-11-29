const mongoose = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      minlength: 2,
      maxlength: 50,
    },
    lastName: {
      type: String,
    },

    emailId: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      validate(value) {
        if (!validator.isEmail(value)) {
          throw new Error("Invalid email format");
        }
      },
    },

    password: {
      type: String,
      required: true,
      validate(value) {
        if (!validator.isStrongPassword(value)) {
          throw new Error(
            "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol",
          );
        }
      },
    },

    gender: {
      type: String,
      enum: {
        values: ["male", "female", "other"],
        message: "{VALUE} is not a valid gender",
      },
      validate(value) {
        const validGenders = ["male", "female", "other"];
        if (!validGenders.includes(value)) {
          throw new Error(
            "Invalid gender value. Must be 'male', 'female', or 'other'.",
          );
        }
      },
    },

    skills: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: 1,
          maxlength: 30,
        },
      ],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: "You can add at most 10 skills",
      },
      set: (arr) => (Array.isArray(arr) ? [...new Set(arr)] : arr), // remove duplicates
    },

    about: {
      type: String,
      default: "Hey there! I am using DevMatch.",
    },

    profilePicture: {
      type: String,
      validate(value) {
        if (value && !validator.isURL(value)) {
          throw new Error("Invalid URL format for profile picture");
        }
      },
    },

    bannerImage: {
      type: String,
      validate(value) {
        if (value && !validator.isURL(value)) {
          throw new Error("Invalid URL format for banner image");
        }
      },
    },
    photos: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    age: {
      type: Number,
      min: 18,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ firstName: 1, lastName: 1 }); // Compound index for uniqueness

userSchema.methods.getJWT = async function () {
  const userId = this._id;
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRATION || "1d",
  });
  return token;
};

userSchema.methods.validatePassword = async function (passwordInput) {
  const user = this;
  const passwordHash = user.password;
  const isPasswordValid = await bcrypt.compare(passwordInput, passwordHash);
  return isPasswordValid;
};

const User = mongoose.model("User", userSchema);
module.exports = User;
