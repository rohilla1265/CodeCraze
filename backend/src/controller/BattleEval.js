// import Submission from "../models/submission.js";
// import BattleResult from "../models/BattleResult.js";
// import Room from "../models/room.js";
// import User from "../models/user.js";
// import Problem from "../models/problem.js";
// import { getlanguageById, submitToken, submitBatch } from "../utils/problemUtility.js";

// export const evaluateBattle = async (req, res) => {
//   try {
//     const { roomId, problemId, userId, code, language } = req.body;
//     const io = req.app.get("io");

//     if (!roomId || !problemId || !userId || !code || !language) {
//       return res.status(400).json({ error: "Missing required fields" });
//     }

//     const room = await Room.findOne({ roomId });
//     if (!room) {
//       return res.status(404).json({ error: "Room not found" });
//     }

//     if (room.status === "finished") {
//       return res.status(400).json({ error: "Battle already ended!" });
//     }

//     const problem = await Problem.findById(problemId);
//     if (!problem) return res.status(404).json({ error: "Problem not found" });

//     const languageId = getlanguageById(language);
//     if (!languageId) return res.status(400).json({ error: "Invalid Language ID" });

//     if (!problem.hiddenTestcases || problem.hiddenTestcases.length === 0) {
//       return res.status(400).json({ error: "No test cases found for this problem" });
//     }

//     // Map testcases just like working userSubmission.js
//     const submissions = problem.hiddenTestcases.map((testcase) => ({
//       source_code: Buffer.from(code).toString("base64"),
//       language_id: languageId,
//       stdin: Buffer.from((testcase.input || "").trim()).toString("base64"),
//       expected_output: Buffer.from((testcase.output || "").trim()).toString("base64"),
//     }));

//     const submitResult = await submitBatch(submissions, { base64: true });

//     if (!submitResult || !Array.isArray(submitResult)) {
//       console.error("Judge0 Submission Error:", submitResult);
//       return res.status(500).json({ error: "Judge0 submission failed" });
//     }

//     const resultTokens = submitResult.map((item) => item.token).join(",");
//     console.log("Tokens received:", resultTokens);

//     let testResult;
//     let attempts = 0;
//     const maxAttempts = 10;

//     while (attempts < maxAttempts) {
//       testResult = await submitToken(resultTokens, { base64: true });
//       const submissionsList = testResult?.submissions || (Array.isArray(testResult) ? testResult : null);

//       if (submissionsList) {
//         const isProcessing = submissionsList.some((s) => s.status && s.status.id <= 2);
//         if (!isProcessing) {
//           testResult = submissionsList;
//           break;
//         }
//       }

//       console.log(`Attempt ${attempts + 1}: Code still processing...`);
//       await new Promise((resolve) => setTimeout(resolve, 1000));
//       attempts++;
//     }

//     if (attempts === maxAttempts) {
//       return res.status(408).json({ error: "Execution Timed Out on Judge0" });
//     }

//     let testCasesPassed = 0;
//     let runtime = 0;
//     let memory = 0;
//     let status = "accepted";
//     let errorMessage = null;

//     for (const test of testResult) {
//       if (test.status_id == 3) {
//         testCasesPassed++;
//         runtime += parseFloat(test.time || 0);
//         memory = Math.max(memory, test.memory || 0);
//       } else {
//         status = test.status_id == 4 ? "error" : "wrong";
//         errorMessage = test.stderr ? Buffer.from(test.stderr, 'base64').toString('utf-8') : test.compile_output;
//         break;
//       }
//     }

//     const totalTestCases = problem.hiddenTestcases.length;
//     const isFullyCorrect = (testCasesPassed === totalTestCases && status === "accepted");

//     // Save individual submission record
//     const submissionResult = await Submission.create({
//       roomId,
//       problemId,
//       userId,
//       code,
//       language,
//       runtime,
//       memory,
//       testCasesPassed,
//       testCasesTotal: totalTestCases,
//       status: isFullyCorrect ? "Accepted" : status,
//       errorMessage,
//     });

//     if (isFullyCorrect) {
//       room.status = "finished";
//       await room.save();

//       const loserId = room.participants.find(p => p.toString() !== userId.toString());

//       const result = await BattleResult.create({
//         roomId,
//         winnerId: userId,
//         loserId: loserId || userId,
//         problemId,
//         metrics: { runtime, memory, codeLength: code?.length || 0 },
//       });

//       await User.findByIdAndUpdate(userId, { $inc: { points: 10 } });
//       if (loserId) {
//         await User.findByIdAndUpdate(loserId, { $inc: { points: -5 } });
//       }

//       // 🔔 Yeh socket event room ke sabhi users ko bhejega
//       if (io) {
//         io.to(roomId).emit("battleOver", {
//           winnerId: userId,
//           result,
//           message: "A player solved the problem first! Winner declared."
//         });
//       }

//       // Room ko delete karne ke liye
//       await Room.deleteOne({ roomId });

//       return res.status(200).json({ 
//         success: true, 
//         winner: true, 
//         message: "You won the battle! Room has been closed.",
//         submission: submissionResult
//       });
//     }

//     return res.status(200).json({ 
//       success: true, 
//       winner: false, 
//       message: "Submitted, but all test cases did not pass.",
//       submission: submissionResult
//     });
//   } catch (err) {
//     console.error("Instant Evaluation Error:", err);
//     res.status(500).json({ error: err.message });
//   }
// };
import Submission from "../models/submission.js";
import BattleResult from "../models/BattleResult.js";
import Room from "../models/room.js";
import User from "../models/user.js";
import Problem from "../models/problem.js";
import {
  getlanguageById,
  submitToken,
  submitBatch,
} from "../utils/problemUtility.js";

export const evaluateBattle = async (req, res) => {
  try {
    const { roomId, problemId, userId, code, language } = req.body;
    const io = req.app.get("io");

    if (!roomId || !problemId || !userId || !code || !language) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    if (room.status === "finished") {
      return res.status(400).json({ error: "Battle already ended!" });
    }

    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ error: "Problem not found" });

    const languageId = getlanguageById(language);
    if (!languageId)
      return res.status(400).json({ error: "Invalid Language ID" });

    if (!problem.hiddenTestcases || problem.hiddenTestcases.length === 0) {
      return res
        .status(400)
        .json({ error: "No test cases found for this problem" });
    }

    const submissions = problem.hiddenTestcases.map((testcase) => ({
      source_code: Buffer.from(code).toString("base64"),
      language_id: languageId,
      stdin: Buffer.from((testcase.input || "").trim()).toString("base64"),
      expected_output: Buffer.from((testcase.output || "").trim()).toString(
        "base64"
      ),
    }));

    const submitResult = await submitBatch(submissions, { base64: true });

    if (!submitResult || !Array.isArray(submitResult)) {
      console.error("Judge0 Submission Error:", submitResult);
      return res.status(500).json({ error: "Judge0 submission failed" });
    }

    const resultTokens = submitResult.map((item) => item.token).join(",");
    console.log("Tokens received:", resultTokens);

    let testResult;
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      testResult = await submitToken(resultTokens, { base64: true });
      const submissionsList =
        testResult?.submissions ||
        (Array.isArray(testResult) ? testResult : null);

      if (submissionsList) {
        const isProcessing = submissionsList.some(
          (s) => s.status && s.status.id <= 2
        );
        if (!isProcessing) {
          testResult = submissionsList;
          break;
        }
      }

      console.log(`Attempt ${attempts + 1}: Code still processing...`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      attempts++;
    }

    if (attempts === maxAttempts) {
      return res.status(408).json({ error: "Execution Timed Out on Judge0" });
    }

    let testCasesPassed = 0;
    let runtime = 0;
    let memory = 0;
    let status = "accepted";
    let errorMessage = null;

    for (const test of testResult) {
      if (test.status_id == 3) {
        testCasesPassed++;
        runtime += parseFloat(test.time || 0);
        memory = Math.max(memory, test.memory || 0);
      } else {
        status = test.status_id == 4 ? "error" : "wrong";
        errorMessage = test.stderr
          ? Buffer.from(test.stderr, "base64").toString("utf-8")
          : test.compile_output;
        break;
      }
    }

    const totalTestCases = problem.hiddenTestcases.length;
    const isFullyCorrect =
      testCasesPassed === totalTestCases && status === "accepted";

    const submissionResult = await Submission.create({
      roomId,
      problemId,
      userId,
      code,
      language,
      runtime,
      memory,
      testCasesPassed,
      testCasesTotal: totalTestCases,
      status: isFullyCorrect ? "Accepted" : status,
      errorMessage,
    });

    if (isFullyCorrect) {
      // Atomic check so only ONE winner finishes the room even if two submit almost together
      const lockedRoom = await Room.findOneAndUpdate(
        { roomId, status: { $ne: "finished" } },
        { $set: { status: "finished" } },
        { new: true }
      );

      if (!lockedRoom) {
        return res.status(400).json({ error: "Battle already ended!" });
      }

      const allParticipants = lockedRoom.participants || [];
      const otherParticipants = allParticipants.filter(
        (p) => p.toString() !== userId.toString()
      );
      const loserId = otherParticipants[0] || userId;

      const rewardPoints = Number(lockedRoom.points ?? 10);

      const result = await BattleResult.create({
        roomId,
        winnerId: userId,
        loserId,
        problemId,
        pointsAwarded: rewardPoints,
        participants: allParticipants,
        metrics: { runtime, memory, codeLength: code?.length || 0 },
      });

      // Winner gets the room bet/points
      await User.findByIdAndUpdate(userId, { $inc: { points: rewardPoints } });

      // All other participants in the room lose the bet points (floored at 0)
      for (const participantId of otherParticipants) {
        const participantDoc = await User.findById(participantId).select("points");
        const currentPts = Number(participantDoc?.points ?? 0);
        const updatedPts = Math.max(0, currentPts - rewardPoints);
        await User.findByIdAndUpdate(participantId, {
          $set: { points: updatedPts },
        });
      }

      // 🔔 Notify EVERY participant in the room so their battle tab closes/exits immediately
      if (io) {
        const endPayload = {
          roomId,
          winnerId: userId.toString(),
          pointsAwarded: rewardPoints,
          closeTab: true,
          forceExit: true,
          result,
          message: "A player won the battle! Closing battle tab for all participants.",
        };

        io.to(roomId).emit("battleOver", endPayload);
        io.to(roomId).emit("closeBattleTab", endPayload);
      }

      await Room.deleteOne({ roomId });

      return res.status(200).json({
        success: true,
        winner: true,
        closeTab: true,
        pointsAwarded: rewardPoints,
        message: "You won the battle! Room has been closed.",
        submission: submissionResult,
      });
    }

    return res.status(200).json({
      success: true,
      winner: false,
      message: "Submitted, but all test cases did not pass.",
      submission: submissionResult,
    });
  } catch (err) {
    console.error("Instant Evaluation Error:", err);
    res.status(500).json({ error: err.message });
  }
};