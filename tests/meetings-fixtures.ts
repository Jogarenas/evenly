import type { GroupContext } from "@/lib/projects/types";
import type { GeneratedAction, MeetingRecord } from "@/lib/meetings/schemas";
export const groupId = "5eed0000-0000-0000-0000-00000000a001";
export const alexId = "5eed0000-0000-0000-0000-000000000001";
export const samId = "5eed0000-0000-0000-0000-000000000003";
export const meetingId = "5eed0000-0000-0000-0000-00000000b001";
export const draftId = "5eed0000-0000-0000-0000-00000000c001";
export const itemId = "5eed0000-0000-0000-0000-00000000d001";
export const context: GroupContext = {
  userId: alexId,
  group: {
    id: groupId,
    name: "Campus Commons",
    description: "Student events",
    course: "CSC 375",
    deadline: "2026-12-08",
    color: "blue",
    icon: "code",
  },
  members: [
    {
      id: alexId,
      name: "Alex Morgan",
      initials: "AM",
      email: "",
      color: "blue",
      skills: [],
      availability: 10,
      availabilityHours: 10,
      skillsUpdatedAt: null,
    },
    {
      id: samId,
      name: "Sam Rivera",
      initials: "SR",
      email: "",
      color: "sage",
      skills: [],
      availability: 8,
      availabilityHours: 8,
      skillsUpdatedAt: null,
    },
  ],
  tasks: [
    {
      id: "5eed0000-0000-0000-0000-00000000e001",
      groupId,
      title: "Write the research summary",
      description: "Existing research",
      ownerId: alexId,
      dueDate: null,
      status: "In Progress",
      priority: "Medium",
      effort: 3,
      comments: 0,
      updatedAt: "2026-11-29T10:00:00Z",
    },
  ],
};
export const meeting: MeetingRecord = {
  id: meetingId,
  groupId,
  title: "Weekly catch-up",
  date: "2026-11-23",
  notes:
    "Alex will write the research summary by Friday. Someone should prepare the slides.",
  revision: 1,
  draft: null,
};
export const generated: GeneratedAction = {
  title: "Write research summary",
  description: "Summarize research findings.",
  ownerId: alexId,
  dueDate: "2026-11-27",
  priority: "Medium",
  effort: null,
  sourceEvidence: "Alex will write the research summary by Friday.",
  ownerEvidence: "Alex will write the research summary",
  dueDateEvidence: "by Friday",
};
