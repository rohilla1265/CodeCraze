import express from "express";
import {
  createRoom,
  joinRoom,
  leaveRoom,
  startRoom,
  endRoom,
  getRoomById,
} from "../controller/gaming.js";
import userMiddleware from "../middlewere/userMiddlewere.js";

const router = express.Router();

// Room lifecycle routes (all mutations authenticated)
router.post("/create", userMiddleware, createRoom);
router.post("/join", userMiddleware, joinRoom);
router.post("/start", userMiddleware, startRoom);
router.post("/end", userMiddleware, endRoom);
router.post("/leave", userMiddleware, leaveRoom);

// Read room state
router.get("/:roomId", getRoomById);

export default router;