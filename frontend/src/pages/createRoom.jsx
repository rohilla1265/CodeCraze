// import React, { useState, useEffect } from "react";
// import { useNavigate } from "react-router";
// import axiosClient from "../../utils/axiosClient";
// import { socket } from "../../utils/Socket";
// import {
//   PlusCircle,
//   LogIn,
//   Swords,
//   ChevronDown,
//   Copy,
//   Check,
//   Star,
//   KeyRound,
// } from "lucide-react";

// // Helper: 6-digit numeric OTP generator (fallback agar backend OTP return na kare)
// const generateSixDigitOtp = () => {
//   if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
//     const array = new Uint32Array(1);
//     window.crypto.getRandomValues(array);
//     return String(100000 + (array[0] % 900000));
//   }
//   return String(Math.floor(100000 + Math.random() * 900000));
// };

// export default function BattleRoomManager({ user, initialProblems = [] }) {
//   const navigate = useNavigate();

//   const [isBattleMenuOpen, setIsBattleMenuOpen] = useState(false);
//   const [showCreateModal, setShowCreateModal] = useState(false);
//   const [showJoinModal, setShowJoinModal] = useState(false);

//   // Create Room States
//   const [problems, setProblems] = useState(initialProblems);
//   const [selectedProblemId, setSelectedProblemId] = useState("");
//   const [selectedTime, setSelectedTime] = useState(30);
//   const [roomPoints, setRoomPoints] = useState(100);
//   const [loadingProblems, setLoadingProblems] = useState(false);
//   const [creatingRoom, setCreatingRoom] = useState(false);
//   const [createError, setCreateError] = useState("");

//   // Active Room / Lobby States
//   const [roomDetails, setRoomDetails] = useState(null);
//   const [creator, setCreator] = useState(null);
//   const [joinee, setJoinee] = useState(null);
//   const [copiedOtp, setCopiedOtp] = useState(false);

//   // Join Room States (6-digit OTP based)
//   const [otpInput, setOtpInput] = useState("");
//   const [joinLoading, setJoinLoading] = useState(false);
//   const [joinError, setJoinError] = useState("");

//   useEffect(() => {
//     if (initialProblems.length > 0 && problems.length === 0) {
//       setProblems(initialProblems);
//     }
//   }, [initialProblems, problems.length]);

//   // Global Socket Listeners for Active Room
//   useEffect(() => {
//     const activeRoomId = roomDetails?.roomId || roomDetails?._id;
//     if (!activeRoomId) return;

//     socket.emit("joinRoom", { roomId: activeRoomId });

//     const handleUserJoined = (data) => {
//       if (data?.room) {
//         setCreator(data.room.creator);
//         setJoinee(data.room.joinee);
//         setRoomDetails(data.room);
//       }
//     };

//     const handleBattleStarted = (data) => {
//       const targetId = data?.room?.roomId || data?.roomId || activeRoomId;
//       navigate(`/room/${targetId}`);
//     };

//     socket.on("userJoined", handleUserJoined);
//     socket.on("battleStarted", handleBattleStarted);

//     return () => {
//       socket.off("userJoined", handleUserJoined);
//       socket.off("battleStarted", handleBattleStarted);
//     };
//   }, [roomDetails?.roomId, roomDetails?._id, navigate]);

//   // Open Create Modal & Load Problems
//   const handleOpenCreate = async () => {
//     setIsBattleMenuOpen(false);
//     setCreateError("");
//     setShowCreateModal(true);

//     try {
//       setLoadingProblems(true);
//       const res = await axiosClient.get("/problem/getAllProblem");
//       const list = Array.isArray(res.data) ? res.data : res.data?.problems || [];
//       setProblems(list);

//       if (list.length > 0) {
//         const first = list[0];
//         setSelectedProblemId(first._id || first.id);
//         setRoomPoints(Number(first.points) || 100);
//       }
//     } catch (err) {
//       console.error("Problems fetch error:", err);
//       setCreateError("Problems load nahi ho paayi.");
//     } finally {
//       setLoadingProblems(false);
//     }
//   };

//   // Problem change hone par uske default points sync karein
//   const handleProblemChange = (problemId) => {
//     setSelectedProblemId(problemId);
//     const found = problems.find((p) => (p._id || p.id) === problemId);
//     if (found) {
//       setRoomPoints(Number(found.points) || 100);
//     }
//   };

//   // Final Room Creation with 6-Digit OTP & Custom Points
//   const handleFinalCreateRoom = async (e) => {
//     e.preventDefault();
//     setCreateError("");

//     const parsedPoints = Number(roomPoints);
//     if (!selectedProblemId) {
//       setCreateError("Pehle ek problem select karein.");
//       return;
//     }
//     if (!Number.isFinite(parsedPoints) || parsedPoints <= 0) {
//       setCreateError("Points 0 se zyada hone chahiye.");
//       return;
//     }

//     setCreatingRoom(true);
//     const generatedOtp = generateSixDigitOtp();

//     try {
//       const payload = {
//         problemId: selectedProblemId,
//         durationMinutes: Number(selectedTime),
//         points: parsedPoints,
//         totalMarks: parsedPoints,
//         otp: generatedOtp,
//       };

//       const res = await axiosClient.post("/room/create", payload);
//       const createdRoom = res.data?.room || res.data;

//       if (createdRoom) {
//         const finalOtp = String(
//           createdRoom.otp || createdRoom.roomCode || generatedOtp
//         );
//         const enrichedRoom = {
//           ...createdRoom,
//           otp: finalOtp,
//           points: createdRoom.points ?? parsedPoints,
//         };

//         setRoomDetails(enrichedRoom);
//         setCreator(enrichedRoom.creator || user);
//         setJoinee(enrichedRoom.joinee || null);

//         const activeRoomId = enrichedRoom.roomId || enrichedRoom._id;
//         if (activeRoomId) {
//           socket.emit("joinRoom", { roomId: activeRoomId });
//         }
//       }
//     } catch (err) {
//       console.error("Room creation error:", err);
//       setCreateError(
//         err.response?.data?.error ||
//           err.response?.data?.message ||
//           "Room create nahi ho paya."
//       );
//     } finally {
//       setCreatingRoom(false);
//     }
//   };

//   // Join Room directly using 6-Digit OTP
//   const handleJoinSubmit = async (e) => {
//     e.preventDefault();
//     setJoinError("");

//     const cleanOtp = otpInput.trim();
//     if (!/^\d{6}$/.test(cleanOtp)) {
//       setJoinError("Valid 6-digit numeric OTP enter karein.");
//       return;
//     }

//     setJoinLoading(true);
//     try {
//       const response = await axiosClient.post("/room/join", {
//         otp: cleanOtp,
//         roomId: cleanOtp, // Backward compatibility agar backend roomId key bhi check kare
//         userId: user?._id || user?.id,
//       });

//       if (response.data) {
//         const joinedRoom = response.data.room || response.data;
//         setRoomDetails({
//           ...joinedRoom,
//           otp: joinedRoom.otp || cleanOtp,
//         });
//         setCreator(joinedRoom.creator);
//         setJoinee(joinedRoom.joinee || user);
//         setSelectedTime(joinedRoom.durationMinutes || 30);
//         if (joinedRoom.points) setRoomPoints(joinedRoom.points);

//         setShowJoinModal(false);
//         setShowCreateModal(true);
//       }
//     } catch (err) {
//       setJoinError(
//         err.response?.data?.error ||
//           err.response?.data?.message ||
//           "Invalid OTP ya room expire ho chuka hai."
//       );
//     } finally {
//       setJoinLoading(false);
//     }
//   };

//   const handleCopyOtp = () => {
//     if (!roomDetails?.otp) return;
//     navigator.clipboard.writeText(String(roomDetails.otp));
//     setCopiedOtp(true);
//     setTimeout(() => setCopiedOtp(false), 2000);
//   };

//   const handlePlayBattle = () => {
//     const activeRoomId = roomDetails?.roomId || roomDetails?._id;
//     if (!joinee && (roomDetails?.participants?.length || 0) <= 1) {
//       alert("Battle start karne ke liye kam se kam 1 aur player ka join karna zaroori hai!");
//       return;
//     }
//     if (activeRoomId) {
//       socket.emit("startBattle", { roomId: activeRoomId });
//       navigate(`/room/${activeRoomId}`);
//     }
//   };

//   const resetAndCloseCreateModal = () => {
//     setShowCreateModal(false);
//     setRoomDetails(null);
//     setCreator(null);
//     setJoinee(null);
//     setCreateError("");
//   };

//   return (
//     <div className="mt-8 pt-6 border-t border-slate-800/80 relative">
//       {/* Main Trigger Button */}
//       <button
//         onClick={() => setIsBattleMenuOpen(!isBattleMenuOpen)}
//         className="w-full flex items-center justify-between bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 font-bold text-xs py-3 px-4 rounded-2xl text-white shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
//       >
//         <span className="flex items-center gap-2">
//           <Swords className="w-4 h-4" /> Play Battle
//         </span>
//         <ChevronDown
//           className={`w-4 h-4 transition-transform duration-300 ${
//             isBattleMenuOpen ? "rotate-180" : ""
//           }`}
//         />
//       </button>

//       {/* Dropdown Options */}
//       {isBattleMenuOpen && (
//         <div className="mt-2.5 flex flex-col gap-2 p-2 bg-slate-950/90 border border-slate-800/80 rounded-2xl">
//           <button
//             className="w-full flex items-center gap-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 font-semibold text-xs py-2.5 px-3 rounded-xl border border-amber-500/30 transition-all cursor-pointer"
//             onClick={handleOpenCreate}
//           >
//             <PlusCircle className="w-3.5 h-3.5 text-amber-400" /> Create Room
//           </button>

//           <button
//             className="w-full flex items-center gap-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-semibold text-xs py-2.5 px-3 rounded-xl border border-emerald-500/30 transition-all cursor-pointer"
//             onClick={() => {
//               setIsBattleMenuOpen(false);
//               setJoinError("");
//               setOtpInput("");
//               setShowJoinModal(true);
//             }}
//           >
//             <LogIn className="w-3.5 h-3.5 text-emerald-400" /> Join via 6-Digit OTP
//           </button>
//         </div>
//       )}

//       {/* ================= CREATE & LOBBY MODAL ================= */}
//       {showCreateModal && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
//           <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-[430px] text-white shadow-2xl">
//             {!roomDetails ? (
//               <>
//                 <h2 className="text-xl font-bold mb-4">Create Battle Room</h2>

//                 {createError && (
//                   <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-300 text-xs rounded-xl">
//                     {createError}
//                   </div>
//                 )}

//                 <form onSubmit={handleFinalCreateRoom} className="space-y-4">
//                   {/* Problem Selector */}
//                   <div>
//                     <label className="block text-sm mb-1 text-slate-300">
//                       Select Problem:
//                     </label>
//                     {loadingProblems ? (
//                       <p className="text-sm text-amber-400">Problems loading...</p>
//                     ) : (
//                       <select
//                         value={selectedProblemId}
//                         onChange={(e) => handleProblemChange(e.target.value)}
//                         className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm"
//                       >
//                         {problems.map((p) => (
//                           <option key={p._id || p.id} value={p._id || p.id}>
//                             {p.title || p.name || "Problem"} ({p.points || 100} pts)
//                           </option>
//                         ))}
//                       </select>
//                     )}
//                   </div>

//                   {/* Duration Selector */}
//                   <div>
//                     <label className="block text-sm mb-1 text-slate-300">
//                       Select Time (Minutes):
//                     </label>
//                     <select
//                       value={selectedTime}
//                       onChange={(e) => setSelectedTime(Number(e.target.value))}
//                       className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm"
//                     >
//                       <option value={15}>15 Mins</option>
//                       <option value={30}>30 Mins</option>
//                       <option value={45}>45 Mins</option>
//                       <option value={60}>60 Mins</option>
//                     </select>
//                   </div>

//                   {/* Custom Points Input */}
//                   <div>
//                     <label className="flex items-center justify-between text-sm mb-1 text-slate-300">
//                       <span className="flex items-center gap-1.5">
//                         <Star className="w-4 h-4 text-amber-400" /> Set Room Points:
//                       </span>
//                       <span className="text-xs text-slate-400">Winner reward</span>
//                     </label>
//                     <div className="flex gap-2">
//                       <input
//                         type="number"
//                         min="10"
//                         max="5000"
//                         step="10"
//                         required
//                         value={roomPoints}
//                         onChange={(e) => setRoomPoints(e.target.value)}
//                         className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-amber-500"
//                       />
//                       {/* Quick Preset Buttons */}
//                       {[50, 100, 200].map((preset) => (
//                         <button
//                           key={preset}
//                           type="button"
//                           onClick={() => setRoomPoints(preset)}
//                           className={`px-3 rounded-xl text-xs font-bold border transition-colors ${
//                             Number(roomPoints) === preset
//                               ? "bg-amber-500/20 border-amber-500 text-amber-300"
//                               : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
//                           }`}
//                         >
//                           {preset}
//                         </button>
//                       ))}
//                     </div>
//                   </div>

//                   <div className="flex justify-end gap-2 pt-2">
//                     <button
//                       type="button"
//                       onClick={resetAndCloseCreateModal}
//                       className="px-4 py-2 bg-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-700"
//                     >
//                       Cancel
//                     </button>
//                     <button
//                       type="submit"
//                       disabled={creatingRoom || loadingProblems}
//                       className="px-5 py-2 bg-amber-600 rounded-xl text-xs font-bold hover:bg-amber-500 disabled:opacity-50 shadow-md"
//                     >
//                       {creatingRoom ? "Creating..." : "Confirm & Create"}
//                     </button>
//                   </div>
//                 </form>
//               </>
//             ) : (
//               /* ================= LOBBY / OTP SHARE VIEW ================= */
//               <div className="space-y-4">
//                 <h2 className="text-xl font-bold text-emerald-400">
//                   Room Ready! Share 6-Digit OTP
//                 </h2>

//                 {/* Highlighted 6-Digit OTP Box */}
//                 <div className="bg-indigo-950/50 border border-indigo-500/40 p-4 rounded-xl flex items-center justify-between">
//                   <div>
//                     <p className="text-[11px] uppercase tracking-wider text-indigo-300 font-bold flex items-center gap-1.5">
//                       <KeyRound className="w-3.5 h-3.5" /> 6-Digit Room OTP
//                     </p>
//                     <p className="font-mono text-3xl font-black tracking-[0.25em] text-white mt-1">
//                       {roomDetails.otp}
//                     </p>
//                   </div>
//                   <button
//                     type="button"
//                     onClick={handleCopyOtp}
//                     className="p-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 transition-colors"
//                     title="Copy 6-Digit OTP"
//                   >
//                     {copiedOtp ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
//                   </button>
//                 </div>

//                 {/* Room Metadata */}
//                 <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700 flex justify-between text-xs">
//                   <span>
//                     Duration: <strong className="text-white">{selectedTime} Mins</strong>
//                   </span>
//                   <span>
//                     Battle Points:{" "}
//                     <strong className="text-amber-400">
//                       {roomDetails.points ?? roomPoints} pts
//                     </strong>
//                   </span>
//                 </div>

//                 {/* Players Status */}
//                 <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
//                   <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
//                     Players Status
//                   </p>
//                   <div className="flex items-center justify-between text-sm">
//                     <span>
//                       🟢 <span className="font-medium">{creator?.firstname || user?.firstname} (Host)</span>
//                     </span>
//                     <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded-full">
//                       Ready
//                     </span>
//                   </div>

//                   <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-sm">
//                     {joinee ? (
//                       <span className="text-emerald-300">
//                         🟢 <span>{joinee.firstname || "Player Joined"}</span>
//                       </span>
//                     ) : (
//                       <span className="text-slate-500 italic">
//                         ⏳ Waiting for opponent to join with OTP...
//                       </span>
//                     )}
//                   </div>
//                 </div>

//                 <div className="flex justify-end gap-2 pt-2">
//                   <button
//                     type="button"
//                     onClick={resetAndCloseCreateModal}
//                     className="px-4 py-2 bg-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-700"
//                   >
//                     Close
//                   </button>
//                   <button
//                     type="button"
//                     onClick={handlePlayBattle}
//                     className="px-5 py-2 bg-indigo-600 rounded-xl text-xs font-bold hover:bg-indigo-500 shadow-lg shadow-indigo-600/30"
//                   >
//                     Play Battle
//                   </button>
//                 </div>
//               </div>
//             )}
//           </div>
//         </div>
//       )}

//       {/* ================= JOIN VIA 6-DIGIT OTP MODAL ================= */}
//       {showJoinModal && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
//           <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-[400px] text-white shadow-2xl">
//             <h2 className="text-xl font-bold mb-1 text-emerald-400">Join Battle Room</h2>
//             <p className="text-xs text-slate-400 mb-4">
//               Host se mila hua 6-digit OTP enter karke direct room join karein.
//             </p>

//             {joinError && (
//               <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-300 text-xs rounded-xl">
//                 {joinError}
//               </div>
//             )}

//             <form onSubmit={handleJoinSubmit} className="space-y-4">
//               <div>
//                 <label className="block text-sm mb-1.5 text-slate-300">
//                   6-Digit Room OTP:
//                 </label>
//                 <input
//                   type="text"
//                   inputMode="numeric"
//                   maxLength={6}
//                   required
//                   placeholder="e.g. 482910"
//                   value={otpInput}
//                   onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
//                   className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-center text-white font-mono text-2xl tracking-[0.35em] focus:outline-none focus:border-emerald-500"
//                 />
//               </div>

//               <div className="flex justify-end gap-2 pt-2">
//                 <button
//                   type="button"
//                   onClick={() => setShowJoinModal(false)}
//                   className="px-4 py-2 bg-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-700"
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   type="submit"
//                   disabled={joinLoading || otpInput.length !== 6}
//                   className="px-5 py-2 bg-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-500 disabled:opacity-50 shadow-md"
//                 >
//                   {joinLoading ? "Joining..." : "Join Room"}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router";
import axiosClient from "../../utils/axiosClient";
import { socket } from "../../utils/Socket";
import {
  PlusCircle,
  LogIn,
  Swords,
  ChevronDown,
  Copy,
  Check,
  Star,
  KeyRound,
} from "lucide-react";

const generateSixDigitOtp = () => {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return String(100000 + (array[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
};

const getDisplayName = (person, fallback = "Player") => {
  if (!person) return fallback;
  if (typeof person === "string") return person;
  return (
    person.name ||
    person.fullName ||
    person.userName ||
    person.username ||
    [person.firstname, person.lastname].filter(Boolean).join(" ") ||
    person.firstname ||
    person.email?.split("@")[0] ||
    fallback
  );
};

export default function BattleRoomManager({ user, initialProblems = [] }) {
  const navigate = useNavigate();
  const hasNavigatedRef = useRef(false);

  const [isBattleMenuOpen, setIsBattleMenuOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  // Create Room States
  const [problems, setProblems] = useState(initialProblems);
  const [selectedProblemId, setSelectedProblemId] = useState("");
  const [selectedTime, setSelectedTime] = useState(30);
  const [roomPoints, setRoomPoints] = useState(100);
  const [loadingProblems, setLoadingProblems] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [createError, setCreateError] = useState("");

  // Active Room / Lobby States
  const [roomDetails, setRoomDetails] = useState(null);
  const [creator, setCreator] = useState(null);
  const [joinee, setJoinee] = useState(null);
  const [copiedOtp, setCopiedOtp] = useState(false);

  // Join Room States (6-digit OTP based)
  const [otpInput, setOtpInput] = useState("");
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState("");

  const currentUserId = user?._id || user?.id;
  const hostId =
    roomDetails?.hostId?._id ||
    roomDetails?.hostId ||
    roomDetails?.creator?._id ||
    roomDetails?.creator ||
    creator?._id ||
    creator?.id;

  const isCreator = Boolean(
    currentUserId && hostId && String(currentUserId) === String(hostId)
  );

  const activeRoomId = roomDetails?.roomId || roomDetails?._id;

  const navigateToBattle = useCallback(
    (targetId) => {
      if (!targetId || hasNavigatedRef.current) return;
      hasNavigatedRef.current = true;
      setShowCreateModal(false);
      navigate(`/room/${targetId}`, { replace: true });
    },
    [navigate]
  );

  const applyRoomState = useCallback((updatedRoom) => {
    if (!updatedRoom) return;
    setRoomDetails((prev) => ({
      ...prev,
      ...updatedRoom,
      otp: updatedRoom.otp || prev?.otp,
      points: updatedRoom.points ?? prev?.points,
    }));
    if (updatedRoom.creator) {
      setCreator(updatedRoom.creator);
    }
    if (updatedRoom.joinee) {
      setJoinee(updatedRoom.joinee);
    } else if (updatedRoom.joinee === null) {
      setJoinee(null);
    }
  }, []);

  const syncRoomFromServer = useCallback(
    async (targetRoomId) => {
      if (!targetRoomId) return null;
      try {
        const res = await axiosClient.get(`/room/${targetRoomId}`);
        const latestRoom = res.data?.room || res.data;
        if (latestRoom) {
          applyRoomState(latestRoom);
          if (latestRoom.status === "active") {
            navigateToBattle(latestRoom.roomId || targetRoomId);
          }
          return latestRoom;
        }
      } catch {
        // Ignore transient sync errors
      }
      return null;
    },
    [applyRoomState, navigateToBattle]
  );

  useEffect(() => {
    if (initialProblems.length > 0 && problems.length === 0) {
      setProblems(initialProblems);
    }
  }, [initialProblems, problems.length]);

  // Room mein enter karte hi latest room data sync + single socket join + real-time listeners
  useEffect(() => {
    if (!activeRoomId) return;

    hasNavigatedRef.current = false;
    syncRoomFromServer(activeRoomId);

    const joinSocketRoom = () => {
      socket.emit("joinRoom", {
        roomId: activeRoomId,
        userId: currentUserId,
      });
    };

    if (socket.connected) {
      joinSocketRoom();
    } else {
      socket.connect();
    }
    socket.on("connect", joinSocketRoom);

    const handleUserJoined = (data) => {
      if (data?.roomId && String(data.roomId) !== String(activeRoomId)) return;
      if (data?.room) {
        applyRoomState(data.room);
      }
      if (data?.joinee) {
        setJoinee(data.joinee);
      }
      if (data?.creator) {
        setCreator(data.creator);
      }
      syncRoomFromServer(activeRoomId);
    };

    const handleUserLeft = (data) => {
      if (data?.roomId && String(data.roomId) !== String(activeRoomId)) return;
      if (data?.room) {
        applyRoomState(data.room);
      }
      syncRoomFromServer(activeRoomId);
    };

    const handleBattleStarted = (data) => {
      const incomingId = data?.room?.roomId || data?.roomId;
      if (incomingId && String(incomingId) !== String(activeRoomId)) return;
      navigateToBattle(incomingId || activeRoomId);
    };

    socket.on("userJoined", handleUserJoined);
    socket.on("userLeft", handleUserLeft);
    socket.on("battleStarted", handleBattleStarted);

    const pollInterval = setInterval(() => {
      syncRoomFromServer(activeRoomId);
    }, 1500);

    return () => {
      clearInterval(pollInterval);
      socket.off("connect", joinSocketRoom);
      socket.off("userJoined", handleUserJoined);
      socket.off("userLeft", handleUserLeft);
      socket.off("battleStarted", handleBattleStarted);
    };
  }, [
    activeRoomId,
    currentUserId,
    applyRoomState,
    syncRoomFromServer,
    navigateToBattle,
  ]);

  const handleOpenCreate = async () => {
    setIsBattleMenuOpen(false);
    setCreateError("");
    setShowCreateModal(true);

    try {
      setLoadingProblems(true);
      const res = await axiosClient.get("/problem/getAllProblem");
      const list = Array.isArray(res.data) ? res.data : res.data?.problems || [];
      setProblems(list);

      if (list.length > 0) {
        const first = list[0];
        setSelectedProblemId(first._id || first.id);
        setRoomPoints(Number(first.points) || 100);
      }
    } catch (err) {
      console.error("Problems fetch error:", err);
      setCreateError("Problems load nahi ho paayi.");
    } finally {
      setLoadingProblems(false);
    }
  };

  const handleProblemChange = (problemId) => {
    setSelectedProblemId(problemId);
    const found = problems.find((p) => (p._id || p.id) === problemId);
    if (found) {
      setRoomPoints(Number(found.points) || 100);
    }
  };

  const handleFinalCreateRoom = async (e) => {
    e.preventDefault();
    setCreateError("");

    const parsedPoints = Number(roomPoints);
    if (!selectedProblemId) {
      setCreateError("Pehle ek problem select karein.");
      return;
    }
    if (!Number.isFinite(parsedPoints) || parsedPoints <= 0) {
      setCreateError("Points 0 se zyada hone chahiye.");
      return;
    }

    setCreatingRoom(true);
    const generatedOtp = generateSixDigitOtp();

    try {
      const payload = {
        problemId: selectedProblemId,
        durationMinutes: Number(selectedTime),
        points: parsedPoints,
        totalMarks: parsedPoints,
        otp: generatedOtp,
      };

      const res = await axiosClient.post("/room/create", payload);
      const createdRoom = res.data?.room || res.data;

      if (createdRoom) {
        hasNavigatedRef.current = false;
        const finalOtp = String(
          createdRoom.otp || createdRoom.roomCode || generatedOtp
        );
        const enrichedRoom = {
          ...createdRoom,
          otp: finalOtp,
          points: createdRoom.points ?? parsedPoints,
          hostId: createdRoom.hostId || currentUserId,
        };

        setRoomDetails(enrichedRoom);
        setCreator(enrichedRoom.creator || user);
        setJoinee(enrichedRoom.joinee || null);
      }
    } catch (err) {
      console.error("Room creation error:", err);
      setCreateError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Room create nahi ho paya."
      );
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setJoinError("");

    const cleanOtp = otpInput.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setJoinError("Valid 6-digit numeric OTP enter karein.");
      return;
    }

    setJoinLoading(true);
    try {
      const response = await axiosClient.post("/room/join", {
        otp: cleanOtp,
        roomId: cleanOtp,
        userId: currentUserId,
      });

      if (response.data) {
        hasNavigatedRef.current = false;
        const joinedRoom = response.data.room || response.data;
        const enrichedJoinedRoom = {
          ...joinedRoom,
          otp: joinedRoom.otp || cleanOtp,
        };

        setRoomDetails(enrichedJoinedRoom);
        setCreator(enrichedJoinedRoom.creator || null);
        setJoinee(enrichedJoinedRoom.joinee || null);
        setSelectedTime(joinedRoom.durationMinutes || 30);
        if (joinedRoom.points) setRoomPoints(joinedRoom.points);

        setShowJoinModal(false);
        setShowCreateModal(true);
      }
    } catch (err) {
      setJoinError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Invalid OTP ya room expire ho chuka hai."
      );
    } finally {
      setJoinLoading(false);
    }
  };

  const handleCopyOtp = () => {
    if (!roomDetails?.otp) return;
    navigator.clipboard.writeText(String(roomDetails.otp));
    setCopiedOtp(true);
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  const handlePlayBattle = async () => {
    if (!isCreator || !activeRoomId) return;

    const latestRoom = await syncRoomFromServer(activeRoomId);
    const participantsCount =
      latestRoom?.participants?.length || roomDetails?.participants?.length || 0;
    const hasOpponent = Boolean(
      latestRoom?.joinee || joinee || roomDetails?.joinee || participantsCount > 1
    );

    if (!hasOpponent) {
      alert("Battle start karne ke liye kam se kam 1 aur player ka join karna zaroori hai!");
      return;
    }

    try {
      const res = await axiosClient.post("/room/start", {
        roomId: activeRoomId,
        hostId: currentUserId,
      });
      const startRoomId = res.data?.room?.roomId || activeRoomId;
      navigateToBattle(startRoomId);
    } catch (err) {
      console.error("Failed to start room:", err);
      alert(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Battle start nahi ho payi."
      );
    }
  };

  const resetAndCloseCreateModal = () => {
    setShowCreateModal(false);
    setRoomDetails(null);
    setCreator(null);
    setJoinee(null);
    setCreateError("");
    hasNavigatedRef.current = false;
  };

  const activeJoinee = joinee || roomDetails?.joinee || null;
  const activeCreator = creator || roomDetails?.creator || null;

  return (
    <div className="mt-8 pt-6 border-t border-slate-800/80 relative">
      {/* Main Trigger Button */}
      <button
        onClick={() => setIsBattleMenuOpen(!isBattleMenuOpen)}
        className="w-full flex items-center justify-between bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 font-bold text-xs py-3 px-4 rounded-2xl text-white shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <Swords className="w-4 h-4" /> Play Battle
        </span>
        <ChevronDown
          className={`w-4 h-4 transition-transform duration-300 ${
            isBattleMenuOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown Options */}
      {isBattleMenuOpen && (
        <div className="mt-2.5 flex flex-col gap-2 p-2 bg-slate-950/90 border border-slate-800/80 rounded-2xl">
          <button
            className="w-full flex items-center gap-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 font-semibold text-xs py-2.5 px-3 rounded-xl border border-amber-500/30 transition-all cursor-pointer"
            onClick={handleOpenCreate}
          >
            <PlusCircle className="w-3.5 h-3.5 text-amber-400" /> Create Room
          </button>

          <button
            className="w-full flex items-center gap-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-semibold text-xs py-2.5 px-3 rounded-xl border border-emerald-500/30 transition-all cursor-pointer"
            onClick={() => {
              setIsBattleMenuOpen(false);
              setJoinError("");
              setOtpInput("");
              setShowJoinModal(true);
            }}
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-400" /> Join via 6-Digit OTP
          </button>
        </div>
      )}

      {/* ================= CREATE & LOBBY MODAL ================= */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-[430px] text-white shadow-2xl">
            {!roomDetails ? (
              <>
                <h2 className="text-xl font-bold mb-4">Create Battle Room</h2>

                {createError && (
                  <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-300 text-xs rounded-xl">
                    {createError}
                  </div>
                )}

                <form onSubmit={handleFinalCreateRoom} className="space-y-4">
                  <div>
                    <label className="block text-sm mb-1 text-slate-300">
                      Select Problem:
                    </label>
                    {loadingProblems ? (
                      <p className="text-sm text-amber-400">Problems loading...</p>
                    ) : (
                      <select
                        value={selectedProblemId}
                        onChange={(e) => handleProblemChange(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm"
                      >
                        {problems.map((p) => (
                          <option key={p._id || p.id} value={p._id || p.id}>
                            {p.title || p.name || "Problem"} ({p.points || 100} pts)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm mb-1 text-slate-300">
                      Select Time (Minutes):
                    </label>
                    <select
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(Number(e.target.value))}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm"
                    >
                      <option value={15}>15 Mins</option>
                      <option value={30}>30 Mins</option>
                      <option value={45}>45 Mins</option>
                      <option value={60}>60 Mins</option>
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-sm mb-1 text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-amber-400" /> Set Room Bet Points:
                      </span>
                      <span className="text-xs text-slate-400">Winner reward</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        required
                        value={roomPoints}
                        onChange={(e) => setRoomPoints(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-amber-500"
                      />
                      {[10, 50, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRoomPoints(preset)}
                          className={`px-3 rounded-xl text-xs font-bold border transition-colors ${
                            Number(roomPoints) === preset
                              ? "bg-amber-500/20 border-amber-500 text-amber-300"
                              : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={resetAndCloseCreateModal}
                      className="px-4 py-2 bg-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingRoom || loadingProblems}
                      className="px-5 py-2 bg-amber-600 rounded-xl text-xs font-bold hover:bg-amber-500 disabled:opacity-50 shadow-md"
                    >
                      {creatingRoom ? "Creating..." : "Confirm & Create"}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              /* ================= LOBBY / OTP SHARE VIEW ================= */
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-emerald-400">
                  {isCreator ? "Room Ready! Share 6-Digit OTP" : "Joined Battle Lobby"}
                </h2>

                <div className="bg-indigo-950/50 border border-indigo-500/40 p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-indigo-300 font-bold flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" /> 6-Digit Room OTP
                    </p>
                    <p className="font-mono text-3xl font-black tracking-[0.25em] text-white mt-1">
                      {roomDetails.otp}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyOtp}
                    className="p-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 transition-colors"
                    title="Copy 6-Digit OTP"
                  >
                    {copiedOtp ? (
                      <Check className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Copy className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700 flex justify-between text-xs">
                  <span>
                    Duration: <strong className="text-white">{selectedTime} Mins</strong>
                  </span>
                  <span>
                    Bet Points:{" "}
                    <strong className="text-amber-400">
                      {roomDetails.points ?? roomPoints} pts
                    </strong>
                  </span>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Players Status
                  </p>
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      🟢{" "}
                      <span className="font-medium">
                        {getDisplayName(
                          activeCreator,
                          isCreator ? getDisplayName(user, "Host") : "Host"
                        )}{" "}
                        (Host)
                      </span>
                    </span>
                    <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded-full">
                      Ready
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-sm">
                    {activeJoinee ? (
                      <span className="text-emerald-300 font-medium">
                        🟢 <span>{getDisplayName(activeJoinee, "Opponent")}</span>
                      </span>
                    ) : (
                      <span className="text-slate-500 italic">
                        ⏳ Waiting for opponent to join with OTP...
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={resetAndCloseCreateModal}
                    className="px-4 py-2 bg-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-700"
                  >
                    Close
                  </button>

                  {isCreator ? (
                    <button
                      type="button"
                      onClick={handlePlayBattle}
                      className="px-5 py-2 bg-indigo-600 rounded-xl text-xs font-bold hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 cursor-pointer"
                    >
                      Play Battle
                    </button>
                  ) : (
                    <span className="text-xs text-amber-400 font-medium px-2">
                      Waiting for host to start...
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= JOIN VIA 6-DIGIT OTP MODAL ================= */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-[400px] text-white shadow-2xl">
            <h2 className="text-xl font-bold mb-1 text-emerald-400">Join Battle Room</h2>
            <p className="text-xs text-slate-400 mb-4">
              Host se mila hua 6-digit OTP enter karke direct room join karein.
            </p>

            {joinError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-300 text-xs rounded-xl">
                {joinError}
              </div>
            )}

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label className="block text-sm mb-1.5 text-slate-300">
                  6-Digit Room OTP:
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="e.g. 482910"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-center text-white font-mono text-2xl tracking-[0.35em] focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="px-4 py-2 bg-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joinLoading || otpInput.length !== 6}
                  className="px-5 py-2 bg-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-500 disabled:opacity-50 shadow-md"
                >
                  {joinLoading ? "Joining..." : "Join Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
