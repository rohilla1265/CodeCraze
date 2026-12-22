
// import Room from "../models/room.js";
// import { v4 as uuidv4 } from "uuid";

// function generateOtp(length = 8) {
//   const chars =
//     "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
//   let otp = "";
//   for (let i = 0; i < length; i++) {
//     otp += chars.charAt(Math.floor(Math.random() * chars.length));
//   }
//   return otp;
// }

// export const createRoom = async (req, res) => {
//   try {
//     if (!req.result?._id) {
//       return res
//         .status(401)
//         .json({ success: false, message: "Unauthorized access" });
//     }
//     const hostId = req.result._id;
//     const { problemId, durationMinutes } = req.body;

//     const validDuration =
//       Number(durationMinutes) > 0 ? Number(durationMinutes) : 60;
//     const expiresAt = new Date(Date.now() + validDuration * 60 * 1000);

//     const roomId = uuidv4();
//     const otp = generateOtp();

//     let room = await Room.create({
//       roomId,
//       hostId,
//       creator: hostId,
//       joinee: null,
//       participants: [hostId],
//       otp,
//       problemId: problemId || null,
//       durationMinutes: validDuration,
//       expiresAt,
//     });

//     // ✅ Added 'problemId' to populate
//     room = await Room.findById(room._id).populate(['creator', 'joinee', 'problemId']);

//     const io = req.app.get("io");

//     if (!io) {
//       console.error("❌ Socket.io instance not found on req.app");
//     } else {
//       io.emit("roomCreated", { roomId: room.roomId, hostId: room.hostId });
//     }

//     return res.status(201).json({
//       success: true,
//       message: "Room created successfully",
//       roomId: room.roomId,
//       problemId: problemId,
//       otp: room.otp,
//       room,
//     });
//   } catch (err) {
//     console.error("Error creating room:", err);
//     return res.status(500).json({ success: false, error: err.message });
//   }
// };

// // ✅ Join Room
// export const joinRoom = async (req, res) => {
//   try {
//     if (!req.result?._id) {
//       return res
//         .status(401)
//         .json({ success: false, message: "Unauthorized access" });
//     }
//     const userId = req.result._id;
//     const { roomId, otp } = req.body;

//     const room = await Room.findOne({ roomId, otp });
//     if (!room) {
//       return res.status(400).json({ error: "Invalid Room ID or Passcode OTP" });
//     }

//     if (room.status === "finished") {
//       return res.status(400).json({ error: "Room session is already closed" });
//     }

//     if (!room.creator && room.hostId) {
//       room.creator = room.hostId;
//     }

//     if (room.creator && room.creator.toString() !== userId.toString()) {
//       room.joinee = userId;
//     }

//     if (!room.participants.some((p) => p.toString() === userId.toString())) {
//       room.participants.push(userId);
//     }

//     // if (room.participants.length >= 2 && room.status === "waiting") {
//     //   room.status = "active";
//     // }

//     await room.save();
    
//     // ✅ Added 'problemId' to populate here as well
//     const updatedRoom = await Room.findById(room._id).populate(['creator', 'joinee', 'problemId']);

//     const io = req.app.get("io");
//     if (!io) {
//       console.error("❌ Socket.io instance not found on req.app");
//     } else {
//       io.to(roomId).emit("userJoined", {
//         userId,
//         participants: updatedRoom.participants,
//         status: updatedRoom.status,
//         room: updatedRoom,
//       });

//       // if (updatedRoom.status === "active") {
//       //   io.to(roomId).emit("battleStarted", { room: updatedRoom });
//       // }
//     }

//     return res.status(200).json({ message: "Joined room successfully", room: updatedRoom });
//   } catch (err) {
//     console.error("Error joining room:", err);
//     return res.status(500).json({ error: err.message });
//   }
// };

// // ✅ Leave Room
// export const leaveRoom = async (req, res) => {
//   try {
//     const { roomId, userId } = req.body;
//     const io = req.app.get("io");

//     if (!roomId || !userId) {
//       return res.status(400).json({ error: "roomId and userId are required." });
//     }

//     const room = await Room.findOne({ roomId });
//     if (!room) {
//       return res.status(404).json({ error: "Room not found" });
//     }

//     if (
//       room.hostId.toString() === userId.toString() &&
//       room.status === "waiting"
//     ) {
//       await Room.deleteOne({ roomId });
//       if (io) io.to(roomId).emit("roomCancelled", { hostId: userId, roomId });
//       return res.status(200).json({ message: "Host left, room cancelled" });
//     }

//     if (room.joinee && room.joinee.toString() === userId.toString()) {
//       room.joinee = null;
//     }

//     room.participants = room.participants.filter(
//       (p) => p.toString() !== userId.toString()
//     );

//     if (room.participants.length === 0) {
//       room.status = "finished";
//       if (io)
//         io.to(roomId).emit("roomFinished", { reason: "All participants left" });
//     }

//     await room.save();

//     if (io)
//       io.to(roomId).emit("userLeft", {
//         userId,
//         participants: room.participants,
//         room,
//       });

//     return res.status(200).json({ message: "Left room successfully", room });
//   } catch (err) {
//     console.error("Error leaving room:", err);
//     return res.status(500).json({ error: err.message });
//   }
// };

// // ✅ Start Room
// export const startRoom = async (req, res) => {
//   try {
//     const { roomId, hostId } = req.body;
//     const io = req.app.get("io");

//     const room = await Room.findOne({ roomId });
//     if (!room) return res.status(404).json({ error: "Room not found" });

//     if (room.hostId.toString() !== hostId.toString()) {
//       return res.status(403).json({ error: "Only host can start the match" });
//     }

//     if (room.status !== "waiting") {
//       return res
//         .status(400)
//         .json({ error: `Cannot start room with status '${room.status}'` });
//     }

//     room.status = "active";
//     await room.save();

//     if (io) io.to(roomId).emit("battleStarted", { roomId, room });

//     return res
//       .status(200)
//       .json({ message: "Battle started successfully", room });
//   } catch (err) {
//     console.error("Error starting room:", err);
//     return res.status(500).json({ error: err.message });
//   }
// };

// // ✅ End Room
// export const endRoom = async (req, res) => {
//   try {
//     const { roomId } = req.body;
//     const io = req.app.get("io");

//     const room = await Room.findOne({ roomId });
//     if (!room) return res.status(404).json({ error: "Room not found" });

//     if (room.status === "finished") {
//       return res.status(400).json({ error: "Room is already finished" });
//     }

//     room.status = "finished";
//     await room.save();

//     if (io) io.to(roomId).emit("battleFinished", { roomId });

//     return res
//       .status(200)
//       .json({ message: "Battle finished successfully", room });
//   } catch (err) {
//     console.error("Error ending room:", err);
//     return res.status(500).json({ error: err.message });
//   }
// };

// // ✅ Fetch Single Room Details by Room ID
// export const getRoomById = async (req, res) => {
//   try {
//     const { roomId } = req.params;

//     // ✅ Added 'problemId' to populate here
//     const room = await Room.findOne({ roomId }).populate(["creator", "joinee", "problemId"]);
//     if (!room) {
//       return res.status(404).json({ error: "Room not found" });
//     }

//     return res.status(200).json({ success: true, room });
//   } catch (err) {
//     console.error("Error fetching room details:", err);
//     return res.status(500).json({ error: err.message });
//   }
// };
import Room from "../models/room.js";
import User from "../models/user.js";
import BattleResult from "../models/BattleResult.js";
import { v4 as uuidv4 } from "uuid";

function generateSixDigitOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function createUniqueSixDigitOtp() {
  let otp = generateSixDigitOtp();
  let attempts = 0;

  while (await Room.findOne({ otp, status: { $ne: "finished" } })) {
    otp = generateSixDigitOtp();
    attempts++;
    if (attempts > 20) {
      throw new Error("Could not generate a unique 6-digit OTP. Please try again.");
    }
  }

  return otp;
}

function emitToRoom(req, event, payload) {
  const io = req.app.get("io");
  const roomKey = payload?.roomId ? String(payload.roomId).trim() : "";
  if (!io) {
    console.error("❌ Socket.io instance not found on req.app");
    return;
  }
  if (roomKey) {
    io.to(roomKey).emit(event, payload);
  }
}

export const createRoom = async (req, res) => {
  try {
    if (!req.result?._id) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized access" });
    }

    const hostId = req.result._id;
    const { problemId, durationMinutes, points, totalMarks } = req.body;

    const betPoints = Number(points ?? totalMarks ?? 0);
    if (!Number.isFinite(betPoints) || betPoints <= 0) {
      return res.status(400).json({
        success: false,
        error: "Bet points must be greater than 0.",
      });
    }

    const hostUser = await User.findById(hostId);
    if (!hostUser) {
      return res
        .status(404)
        .json({ success: false, error: "Host user not found" });
    }

    const hostPoints = Number(hostUser.points ?? 0);
    if (!(hostPoints > betPoints)) {
      return res.status(400).json({
        success: false,
        error: `Your points (${hostPoints}) must be higher than the bet (${betPoints}) to create this room.`,
      });
    }

    const validDuration =
      Number(durationMinutes) > 0 ? Number(durationMinutes) : 60;
    const expiresAt = new Date(Date.now() + validDuration * 60 * 1000);

    const roomId = uuidv4();
    const otp = await createUniqueSixDigitOtp();

    let room = await Room.create({
      roomId,
      hostId,
      creator: hostId,
      joinee: null,
      participants: [hostId],
      otp,
      points: betPoints,
      problemId: problemId || null,
      durationMinutes: validDuration,
      expiresAt,
      status: "waiting",
    });

    room = await Room.findById(room._id).populate([
      "creator",
      "joinee",
      "problemId",
    ]);

    const io = req.app.get("io");
    if (!io) {
      console.error("❌ Socket.io instance not found on req.app");
    } else {
      io.emit("roomCreated", {
        roomId: room.roomId,
        otp: room.otp,
        points: room.points,
        hostId: room.hostId,
        creator: room.creator,
        room,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Room created successfully",
      roomId: room.roomId,
      problemId: room.problemId,
      otp: room.otp,
      points: room.points,
      creator: room.creator,
      room,
    });
  } catch (err) {
    console.error("Error creating room:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// ✅ Join Room (Strict 1v1 Atomic Capacity Guard)
export const joinRoom = async (req, res) => {
  try {
    if (!req.result?._id) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized access" });
    }

    const userId = req.result._id;
    const userIdStr = userId.toString();
    const { roomId, otp } = req.body;
    const trimmedOtp = otp ? String(otp).trim() : "";
    const trimmedRoomId = roomId ? String(roomId).trim() : "";

    if (!trimmedOtp && !trimmedRoomId) {
      return res.status(400).json({ error: "Room OTP or Room ID is required" });
    }

    let room = null;
    if (trimmedOtp) {
      room = await Room.findOne({ otp: trimmedOtp, status: { $ne: "finished" } });
      if (!room) {
        room = await Room.findOne({ otp: trimmedOtp });
      }
    }
    if (!room && trimmedRoomId) {
      room = await Room.findOne({ roomId: trimmedRoomId });
    }

    if (!room) {
      return res.status(400).json({ error: "Invalid Room ID or Passcode OTP" });
    }

    if (room.status === "finished") {
      return res.status(400).json({ error: "Room session is already closed" });
    }

    if (room.expiresAt && new Date(room.expiresAt) <= new Date()) {
      room.status = "finished";
      await room.save();
      return res.status(400).json({ error: "Room session has expired" });
    }

    const betPoints = Number(room.points ?? 0);
    const joiningUser = await User.findById(userId);
    if (!joiningUser) {
      return res.status(404).json({ error: "User not found" });
    }

    const joineePoints = Number(joiningUser.points ?? 0);
    if (betPoints > 0 && !(joineePoints > betPoints)) {
      return res.status(400).json({
        error: `Your points (${joineePoints}) must be higher than the room bet (${betPoints}) to join.`,
      });
    }

    const isHost = room.hostId?.toString() === userIdStr;
    const isAlreadyMember =
      isHost || room.participants.some((p) => p.toString() === userIdStr);

    if (!isAlreadyMember) {
      if (room.status !== "waiting") {
        return res
          .status(409)
          .json({ error: "Battle has already started or ended" });
      }

      const lockedRoom = await Room.findOneAndUpdate(
        {
          _id: room._id,
          status: "waiting",
          joinee: null,
          participants: { $size: 1 },
          $nor: [{ participants: userId }],
        },
        {
          $set: {
            creator: room.creator || room.hostId,
            joinee: userId,
          },
          $addToSet: { participants: userId },
        },
        { new: true }
      );

      if (!lockedRoom) {
        return res
          .status(409)
          .json({ error: "Room is full. Only 1v1 (2 players) allowed." });
      }

      room = lockedRoom;
    }

    const updatedRoom = await Room.findById(room._id).populate([
      "creator",
      "joinee",
      "problemId",
    ]);

    emitToRoom(req, "userJoined", {
      roomId: updatedRoom.roomId,
      userId: userIdStr,
      participants: updatedRoom.participants,
      status: updatedRoom.status,
      creator: updatedRoom.creator,
      joinee: updatedRoom.joinee,
      room: updatedRoom,
    });

    return res
      .status(200)
      .json({ message: "Joined room successfully", room: updatedRoom });
  } catch (err) {
    console.error("Error joining room:", err);
    return res.status(500).json({ error: err.message });
  }
};

// ✅ Leave Room (Auto-declare last remaining member as Winner if battle was active)
export const leaveRoom = async (req, res) => {
  try {
    const roomId = req.body?.roomId ? String(req.body.roomId).trim() : "";
    const userId = req.result?._id || req.body?.userId;

    if (!roomId || !userId) {
      return res.status(400).json({ error: "roomId and userId are required." });
    }

    const userIdStr = userId.toString();
    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    if (room.status === "finished") {
      return res.status(400).json({ error: "Room is already finished" });
    }

    const wasActiveBattle = room.status === "active";

    if (
      room.hostId.toString() === userIdStr &&
      room.status === "waiting"
    ) {
      await Room.deleteOne({ roomId });
      emitToRoom(req, "roomCancelled", { hostId: userIdStr, roomId });
      return res.status(200).json({ message: "Host left, room cancelled" });
    }

    if (room.joinee && room.joinee.toString() === userIdStr) {
      room.joinee = null;
    }

    room.participants = room.participants.filter(
      (p) => p.toString() !== userIdStr
    );

    if (wasActiveBattle && room.participants.length === 1) {
      const winnerId = room.participants[0];
      const rewardPoints = Number(room.points ?? 10);

      room.status = "finished";
      await room.save();

      const winnerUser = await User.findById(winnerId).select(
        "firstname lastname username name points"
      );
      const winnerName =
        winnerUser?.name ||
        [winnerUser?.firstname, winnerUser?.lastname].filter(Boolean).join(" ") ||
        winnerUser?.username ||
        "Winner";

      const result = await BattleResult.create({
        roomId,
        winnerId,
        loserId: userId,
        problemId: room.problemId,
        pointsAwarded: rewardPoints,
        participants: [winnerId, userId],
        winReason: "opponent_left",
      });

      await User.findByIdAndUpdate(winnerId, { $inc: { points: rewardPoints } });

      const loserUser = await User.findById(userId).select("points");
      const currentLoserPts = Number(loserUser?.points ?? 0);
      const updatedLoserPts = Math.max(0, currentLoserPts - rewardPoints);
      await User.findByIdAndUpdate(userId, {
        $set: { points: updatedLoserPts },
      });

      const endPayload = {
        roomId,
        winnerId: winnerId.toString(),
        winnerName,
        loserId: userIdStr,
        pointsAwarded: rewardPoints,
        reason: "opponent_left",
        closeTab: true,
        forceExit: true,
        result,
        message: `Opponent exited! ${winnerName} wins the battle!`,
      };

      emitToRoom(req, "battleOver", endPayload);
      emitToRoom(req, "closeBattleTab", endPayload);

      await Room.deleteOne({ roomId });

      return res.status(200).json({
        success: true,
        winnerDeclared: true,
        winnerId: winnerId.toString(),
        winnerName,
        pointsAwarded: rewardPoints,
        message: `Opponent left. ${winnerName} declared winner!`,
      });
    }

    if (room.participants.length === 0) {
      room.status = "finished";
      await room.save();
      emitToRoom(req, "roomFinished", { roomId, reason: "All participants left" });
      await Room.deleteOne({ roomId });
      return res.status(200).json({ message: "All participants left, room closed" });
    }

    await room.save();

    const populatedRoom = await Room.findById(room._id).populate([
      "creator",
      "joinee",
      "problemId",
    ]);

    emitToRoom(req, "userLeft", {
      roomId,
      userId: userIdStr,
      participants: populatedRoom?.participants || room.participants,
      room: populatedRoom || room,
    });

    return res.status(200).json({
      message: "Left room successfully",
      room: populatedRoom || room,
    });
  } catch (err) {
    console.error("Error leaving room:", err);
    return res.status(500).json({ error: err.message });
  }
};

// ✅ Start Room (Room-scoped emit only, host verified via auth)
export const startRoom = async (req, res) => {
  try {
    const roomId = req.body?.roomId ? String(req.body.roomId).trim() : "";
    const requesterId = req.result?._id?.toString();

    if (!roomId || !requesterId) {
      return res.status(401).json({ error: "Unauthorized or missing roomId" });
    }

    const room = await Room.findOne({ roomId });
    if (!room) return res.status(404).json({ error: "Room not found" });

    if (room.hostId.toString() !== requesterId) {
      return res.status(403).json({ error: "Only host can start the match" });
    }

    if (room.status !== "waiting") {
      return res
        .status(400)
        .json({ error: `Cannot start room with status '${room.status}'` });
    }

    room.status = "active";
    await room.save();

    const populatedRoom = await Room.findById(room._id).populate([
      "creator",
      "joinee",
      "problemId",
    ]);

    const startPayload = {
      roomId,
      room: populatedRoom || room,
    };

    emitToRoom(req, "battleStarted", startPayload);

    return res.status(200).json({
      message: "Battle started successfully",
      room: populatedRoom || room,
    });
  } catch (err) {
    console.error("Error starting room:", err);
    return res.status(500).json({ error: err.message });
  }
};

// ✅ End Room
export const endRoom = async (req, res) => {
  try {
    const roomId = req.body?.roomId ? String(req.body.roomId).trim() : "";
    const requesterId = req.result?._id?.toString();

    if (!roomId || !requesterId) {
      return res.status(401).json({ error: "Unauthorized or missing roomId" });
    }

    const room = await Room.findOne({ roomId });
    if (!room) return res.status(404).json({ error: "Room not found" });

    if (room.hostId.toString() !== requesterId) {
      return res.status(403).json({ error: "Only host can end the match" });
    }

    if (room.status === "finished") {
      return res.status(400).json({ error: "Room is already finished" });
    }

    room.status = "finished";
    await room.save();

    emitToRoom(req, "battleFinished", { roomId });

    return res
      .status(200)
      .json({ message: "Battle finished successfully", room });
  } catch (err) {
    console.error("Error ending room:", err);
    return res.status(500).json({ error: err.message });
  }
};

// ✅ Fetch Single Room Details by Room ID
export const getRoomById = async (req, res) => {
  try {
    const roomId = String(req.params.roomId || "").trim();

    const room = await Room.findOne({ roomId }).populate([
      "creator",
      "joinee",
      "problemId",
    ]);
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    return res.status(200).json({ success: true, room });
  } catch (err) {
    console.error("Error fetching room details:", err);
    return res.status(500).json({ error: err.message });
  }
};