
const jwt = require("jsonwebtoken");
const User = require("../models/user");

const userAuth= async (req, res, next) => {
    //read the token from the cookies
    try{
        const token = req.cookies.token;
        if(!token){
            return res.status(401).json({ message:"Please login" });
        }

    //verify the token
    const decoded = await jwt.verify(token, process.env.JWT_SECRET);
    
    //does the user exist in the database
    const user = await User.findById(decoded.userId);
    if(!user){
        return res.status(401).json({ message: "Unauthorized: Invalid token" });
    }
    req.user = user;
    next();
    }catch(err){
        return res.status(401).json({ message: "Unauthorized: Invalid token", error: err.message });
    }

};

module.exports = userAuth;