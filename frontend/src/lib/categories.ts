import type { LucideIcon } from "lucide-react";
import {
  BedDouble,
  Info,
  MapPin,
  Plane,
  TrainFront,
  UtensilsCrossed,
} from "lucide-react";
import type { Category } from "./api";

export interface CategoryMeta {
  label: string;
  icon: LucideIcon;
  /** tailwind chip styling */
  chip: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  activity: { label: "Activity", icon: MapPin, chip: "bg-ember-50 text-ember-700" },
  food: { label: "Food & drink", icon: UtensilsCrossed, chip: "bg-amber-50 text-amber-700" },
  stay: { label: "Stay", icon: BedDouble, chip: "bg-sky-50 text-sky-700" },
  flight: { label: "Flight", icon: Plane, chip: "bg-indigo-50 text-indigo-700" },
  transport: { label: "Getting around", icon: TrainFront, chip: "bg-teal-50 text-teal-700" },
  note: { label: "Note", icon: Info, chip: "bg-stone-100 text-stone-600" },
};

export const categoryMeta = (c: string): CategoryMeta =>
  CATEGORY_META[c as Category] ?? CATEGORY_META.activity;
