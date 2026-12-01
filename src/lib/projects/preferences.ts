import { z } from "zod";
export const preferencesSchema = z
  .object({
    timeZone: z.enum([
      "America/New_York",
      "America/Chicago",
      "America/Los_Angeles",
    ]),
    weekStart: z.enum(["monday", "sunday"]),
    reminders: z.boolean(),
    taskUpdates: z.boolean(),
    deadlines: z.boolean(),
    teamActivity: z.boolean(),
  })
  .strict();
export type AccountPreferences = z.infer<typeof preferencesSchema>;
export const defaultPreferences: AccountPreferences = {
  timeZone: "America/New_York",
  weekStart: "monday",
  reminders: true,
  taskUpdates: true,
  deadlines: true,
  teamActivity: false,
};
