const express = require('express');
const userRouter = express.Router(); 
const userAuth = require("../middlewares/auth");
const ConnectionReq = require("../models/connectionReq");
const USER_SAFE_DATA = "firstName lastName profilePicture bannerImage photos age about skills";
const User = require("../models/user");

const parsePositiveInteger = (value, defaultValue) => {
    if (value === undefined) {
        return defaultValue;
    }

    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
        return null;
    }

    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
};

//get all the pending requests for a user
userRouter.get("/user/requests/received", userAuth, async (req, res) => {
    
    try {
        const loggedInUser = req.user;
        const connectionRequests= await ConnectionReq.find({
            toUserId: loggedInUser._id,
            status: "interested",
        }).populate("fromUserId", USER_SAFE_DATA);

        res.json({
            message: "Connection requests retrieved successfully",
            data: connectionRequests,
        });

    }
    catch(err){
        req.statusCode(400).send("Error:" + err.message);

    }


});


userRouter.get("/user/connections", userAuth, async (req, res) => {
    
    try {
        const loggedInUser = req.user;
        const connectionRequests= await ConnectionReq.find({
            $or: [
                { fromUserId: loggedInUser._id, status: "accepted" },
                { toUserId: loggedInUser._id, status: "accepted" }
            ]
        }).populate("fromUserId", USER_SAFE_DATA)
        .populate("toUserId", USER_SAFE_DATA);

         const data = connectionRequests.map((row) => {
            if (row.fromUserId._id.equals(loggedInUser._id)) {
                return row.toUserId;
            } else {
                return row.fromUserId;
            }
         });
    
        res.json({
            message: "Connections retrieved successfully",
            data: data,
        });
    }
    catch(err){
        req.statusCode(400).send("Error:" + err.message);
    }   

});


userRouter.get("/feed", userAuth, async (req, res) => {
    try {
        const loggedInUser = req.user;

        const page = parsePositiveInteger(req.query.page, 1);
        let limit = parsePositiveInteger(req.query.limit, 10);
        if (page === null || limit === null) {
            return res.status(400).json({
                message: "Page and limit must be positive integers",
            });
        }

        limit = Math.min(limit, 50);
        const skip = (page - 1) * limit;
        if (!Number.isSafeInteger(skip)) {
            return res.status(400).json({ message: "Page is too large" });
        }


        // Find every request involving me, in either direction, any status
        const connectionRequests = await ConnectionReq.find({
            $or: [
                { fromUserId: loggedInUser._id },
                { toUserId: loggedInUser._id }
            ]
        }).select("fromUserId toUserId");

        const hideUsersFromFeed = new Set();
        connectionRequests.forEach((row) => {
            hideUsersFromFeed.add(row.fromUserId.toString());
            hideUsersFromFeed.add(row.toUserId.toString());
        });

        const users = await User.find({
            $and: [
                { _id: { $ne: loggedInUser._id } },
                { _id: { $nin: Array.from(hideUsersFromFeed) } }
            ]
        })
        .select(USER_SAFE_DATA)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit);
;

        res.send({
            message: "Feed retrieved successfully",
            data: users,
        });

    } catch (err) {
        console.error("Error retrieving feed:", err);
        res.status(500).json({ message: "Failed to retrieve feed" });
    }
});


module.exports = userRouter; 
