import { TECH_STACK } from "@/app/constants/data";

// Temporary type-shape check for TECH_STACK (deleted in Task 3).
const first = TECH_STACK[0];
export const idx: string = first.index;
export const name: string = first.items[0].name;
