const express = require("express");
const requstRouter = express.Router();
const userAuth = require("../middlewares/auth");
const ConnectionReqModel = require("../models/connectionReq");

const mongoose = require("mongoose");
const User = require("../models/user");

requstRouter.post(
  "/request/send/:status/:userId",
  userAuth,
  async (req, res) => {
    try {
      const fromUserId = req.user._id;
      const { status, userId: toUserId } = req.params;

      // 1. status check
      const allowedStatuses = ["ignored", "interested"];
      if (!allowedStatuses.includes(status)) {
        return res
          .status(400)
          .json({ message: "Status must be 'ignore' or 'interested'" });
      }

      // 2. valid id
      if (!mongoose.isValidObjectId(toUserId)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      // 3. not yourself
      if (fromUserId.equals(toUserId)) {
        return res
          .status(400)
          .json({ message: "You cannot send a request to yourself" });
      }

      // 4. receiver exists
      const toUser = await User.findById(toUserId);
      if (!toUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // 5. no existing request in either direction
      const existing = await ConnectionReqModel.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });
      if (existing) {
        return res
          .status(409)
          .json({
            message: "A connection request already exists between these users",
          });
      }

      // 6. create
      const savedRequest = await ConnectionReqModel.create({
        fromUserId,
        toUserId,
        status,
      });

      const messages = {
        interested: `${req.user.firstName} is interested in ${toUser.firstName}`,
        ignore: `${req.user.firstName} ignored ${toUser.firstName}`,
      };

      res.status(201).json({
        message: messages[status],
        request: savedRequest,
      });
    } catch (error) {
      console.error("Error sending connection request:", error);
      res.status(500).json({ message: "Failed to send connection request" });
    }
  },
);

requstRouter.post(
  "/resquest/review/:status/:requestId",
  userAuth,
  async (req, res) => {
    try {
      const loggedInUser = req.user;
      const { status, requestId } = req.params;

      // 1. status check
      const allowedStatuses = ["accepted", "rejected"];
      if (!allowedStatuses.includes(status)) {
        return res.status(400)
        .json({ message:"Status not allowed."});
      }
      
      const connectionRequest = await ConnectionReqModel.findOne({
        _id: requestId,
        toUserId: loggedInUser._id,
        status: "interested",
      });
      if (!connectionRequest) {
        return res.status(404)
        .json({ message: "Connection request not found or already reviewed" });
    }

    connectionRequest.status = status;
    const data = await connectionRequest.save();
    res.json({
        message: `Connection request ${status}`,
        request: data,
    });
    } catch (error) {
        console.error("Error reviewing connection request:", error);
        res.status(500).json({ message: "Failed to review connection request" });
    }
  }
);

requstRouter.delete(
  "/request/revoke/:userId",
  userAuth,
  async (req, res) => {
    try {
      const fromUserId = req.user._id;
      const { userId: toUserId } = req.params;

      if (!mongoose.isValidObjectId(toUserId)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      const deleted = await ConnectionReqModel.findOneAndDelete({
        fromUserId,
        toUserId,
        status: { $in: ["interested", "ignored"] },
      });

      if (!deleted) {
        return res
          .status(404)
          .json({ message: "No pending connection request found to revoke" });
      }

      res.status(200).json({
        message: "Connection request revoked successfully",
        request: deleted,
      });
    } catch (error) {
      console.error("Error revoking connection request:", error);
      res.status(500).json({ message: "Failed to revoke connection request" });
    }
  },
);


module.exports = requstRouter;
