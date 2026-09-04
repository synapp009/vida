import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";

const router = Router();

/** Sample "meet the experts" team (clearly placeholder content). */
const TEAM = [
  {
    id: "marisol",
    name: "Marisol Vega",
    specialty: "Latin America & food trails",
    bio: "Former food-tour operator in Mexico City. Marisol plans trips around where locals actually eat.",
    location: "Mexico City",
  },
  {
    id: "tom",
    name: "Tom Okafor",
    specialty: "Africa & safari",
    bio: "Guide-turned-planner who's led 40+ safaris. Tom obsesses over pacing, pack lists and great lodges.",
    location: "Nairobi",
  },
  {
    id: "lina",
    name: "Lina Kowalski",
    specialty: "Europe & slow travel",
    bio: "Expat who's lived in six European cities. Lina designs rail-friendly, low-stress itineraries.",
    location: "Lisbon",
  },
  {
    id: "arjun",
    name: "Arjun Mehta",
    specialty: "Asia & adventure",
    bio: "Summiteer and hostel-to-luxury planner across SE Asia and the Himalaya. Big on honest budgets.",
    location: "Kathmandu",
  },
  {
    id: "claire",
    name: "Claire Dubois",
    specialty: "Family & multigenerational",
    bio: "Travel writer and mum of three who plans trips that survive contact with real children.",
    location: "Montreal",
  },
  {
    id: "diego",
    name: "Diego Ramírez",
    specialty: "Luxury & honeymoons",
    bio: "Ex-luxury hotel concierge. Diego curates once-in-a-lifetime stays and romantic slow days.",
    location: "Costa Rica",
  },
];

router.get("/team", (_req, res) => {
  res.json({ experts: TEAM });
});

const requestSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(160),
  message: z.string().min(10).max(3000),
  tripId: z.string().min(1).optional(),
});

/** Mock "talk to a human expert" request. No real booking happens. */
router.post("/request", asyncHandler(async (req, res) => {
  const parsed = requestSchema.safeParse(req.body ?? {});
  if (!parsed.success) throw new HttpError(400, "Please add your name, email and a short note.");

  const { name, email, message, tripId } = parsed.data;
  const request = await prisma.expertRequest.create({
    data: { name, email, message, tripId: tripId || null, status: "PENDING" },
  });

  // Mark the referenced trip so the dashboard can surface it.
  if (tripId) {
    await prisma.trip.updateMany({
      where: { id: tripId },
      data: { status: "EXPERT_REQUESTED" },
    });
  }

  res.status(201).json({
    ok: true,
    requestId: request.id,
    message:
      "Thanks! A real human expert will email you within 24 hours. (This is a mock — no charge, nothing booked yet.)",
  });
}));

export default router;
