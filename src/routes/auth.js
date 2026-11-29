const authRouter = require("express").Router();
const validate = require("../middlewares/validate");
const { signupSchema } = require("../validators/user.validator");
const User = require("../models/user");
const bcrypt = require("bcrypt");

authRouter.post("/signup", validate(signupSchema), async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ ...rest, password: passwordHash });
    const token = await user.getJWT();

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000,
    });

    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json({ message: "User created successfully", user: userObj });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email is already registered" });
    }
    res.status(400).json({ message: "Error creating user", error: err.message });  }
});

authRouter.post("/login", async (req, res) => {
  try {
    const { emailId, password } = req.body;

    if (!emailId || !password) {
      return res.status(400).json({ message: "Please enter your email and password" });
    }

    const user = await User.findOne({ emailId: String(emailId).trim().toLowerCase() }).select("+password");

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isPasswordValid = await user.validatePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = await user.getJWT();

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000,
    });

    const userObj = user.toObject(); 
    delete userObj.password;

    res.status(200).json({ message: "Login successful", user: userObj });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong. Please try again later" });
  }
});

authRouter.post("/logout", (req, res) => {
    res.cookie("token",null, {
        expiresd: new Date(Date.now()),       
 });
 res.send({message:"Logged out successfully"});
}); 

module.exports = authRouter;