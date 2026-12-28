import express from 'express';
import mongoose from 'mongoose';
const router = express.Router();

import { CheckIn } from '../models/checkIn.model.js';
import { User } from '../models/user.model.js';

// GET /api/checkins/
router.get('/', (req, res) => {
  CheckIn.find()
    .then((checkIns) => {
      res.status(200).send(checkIns);
    })
    .catch((err) => {
      console.log(err);
      res.sendStatus(400);
    });
});

router.get("/:id", (req, res) => {
  CheckIn.findById(req.params.id)
    .then((checkIn) => {
      res.status(200).send(checkIn);
    })
    .catch((err) => {
      console.log(err);
      res.sendStatus(400);
    });
});

router.get("/findEvent/:id", (req, res) => {
  CheckIn.find({ eventId: req.params.id, userId: { $ne: "undefined" } })
    .populate({
      path: "userId",
      model: "User",
    })
    .then((checkIns) => {
      res.status(200).send(checkIns);
    })
    .catch((err) => {
      console.log(err);
      res.sendStatus(400);
    });
});

router.post("/", (req, res) => {
  CheckIn.create(req.body)
    .then((checkIn) => {
      res.sendStatus(201);
    })
    .catch((err) => {
      console.log(err);
      res.sendStatus(400);
    });
});

// POST /api/checkins/returning
// Check-in for a returning volunteer, who has no session. PATCH /api/users/:UserId
// requires an admin, so this route makes only the two user changes a check-in needs.
router.post('/returning', async (req, res) => {
  const { userId, eventId, attendanceReason } = req.body;

  if (typeof userId !== 'string' || !mongoose.isValidObjectId(userId)) {
    return res.sendStatus(400);
  }

  const changes = { newMember: false };
  if (typeof attendanceReason === 'string') {
    changes.attendanceReason = attendanceReason;
  }

  try {
    const user = await User.findByIdAndUpdate(userId, changes);
    if (!user) {
      return res.sendStatus(404);
    }
    await CheckIn.create({ userId, eventId });
    return res.sendStatus(201);
  } catch (err) {
    console.log(err);
    return res.sendStatus(400);
  }
});

export default router;
