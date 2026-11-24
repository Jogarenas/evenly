import type {
  User,
  Course,
  Group,
  Task,
  Milestone,
  Meeting,
  ActionItem,
  Contribution,
  CheckIn,
} from "@/types";

export const users: User[] = [
  {
    id: "alex",
    name: "Alex Morgan",
    initials: "AM",
    email: "alex.morgan@davidson.edu",
    color: "blue",
    skills: ["Research", "UI design"],
    availability: 10,
  },
  {
    id: "jamie",
    name: "Jamie Chen",
    initials: "JC",
    email: "jamie.chen@davidson.edu",
    color: "peach",
    skills: ["Development", "Data analysis"],
    availability: 12,
  },
  {
    id: "sam",
    name: "Sam Rivera",
    initials: "SR",
    email: "sam.rivera@davidson.edu",
    color: "sage",
    skills: ["Writing", "Research"],
    availability: 8,
  },
  {
    id: "taylor",
    name: "Taylor Brooks",
    initials: "TB",
    email: "taylor.brooks@davidson.edu",
    color: "lavender",
    skills: ["Prototyping", "Presenting"],
    availability: 10,
  },
];
export const currentUser = users[0];
export const courses: Course[] = [
  { id: "cs", code: "CSC 375", name: "Human–Computer Interaction" },
  { id: "env", code: "ENV 220", name: "Environmental Studies" },
  { id: "eco", code: "ECO 230", name: "Behavioral Economics" },
];
export const groups: Group[] = [
  {
    id: "campus-commons",
    name: "Campus Commons",
    description:
      "Making it easier for students to find their people. A thoughtful redesign of the campus events experience.",
    courseId: "cs",
    memberIds: ["alex", "jamie", "sam", "taylor"],
    deadline: "2026-12-08",
    color: "blue",
    icon: "code",
  },
  {
    id: "a-greener-davidson",
    name: "A Greener Davidson",
    description:
      "Researching everyday changes that make a real difference to our campus carbon footprint.",
    courseId: "env",
    memberIds: ["alex", "sam", "taylor"],
    deadline: "2026-12-04",
    color: "sage",
    icon: "leaf",
  },
  {
    id: "the-choice-effect",
    name: "The Choice Effect",
    description:
      "Exploring how the way we frame choices shapes everyday student decisions.",
    courseId: "eco",
    memberIds: ["alex", "jamie", "taylor"],
    deadline: "2026-12-11",
    color: "lavender",
    icon: "chart",
  },
];
export const tasks: Task[] = [
  {
    id: "t1",
    groupId: "campus-commons",
    title: "Map the student journey",
    description:
      "Bring our interview insights together into a journey map. Highlight the friction points around finding and joining campus events.",
    ownerId: "alex",
    dueDate: "2026-11-25",
    status: "In Progress",
    priority: "High",
    effort: 4,
    comments: 3,
  },
  {
    id: "t2",
    groupId: "campus-commons",
    title: "Build the event card prototype",
    description:
      "Create the first interactive event card and explore its saved, expanded, and registration states.",
    ownerId: "jamie",
    dueDate: "2026-11-27",
    status: "In Progress",
    priority: "Medium",
    effort: 6,
    comments: 2,
  },
  {
    id: "t3",
    groupId: "campus-commons",
    title: "Review interview findings",
    description:
      "Check the research themes against our five student interviews and leave feedback on the synthesis.",
    ownerId: "sam",
    dueDate: "2026-11-25",
    status: "In Review",
    priority: "Medium",
    effort: 3,
    comments: 4,
  },
  {
    id: "t4",
    groupId: "campus-commons",
    title: "Plan usability testing",
    description:
      "Draft five tasks for our next testing session and recruit student participants.",
    ownerId: "taylor",
    dueDate: "2026-11-30",
    status: "To Do",
    priority: "Medium",
    effort: 4,
    comments: 0,
  },
  {
    id: "t5",
    groupId: "campus-commons",
    title: "Write the research brief",
    description:
      "Define the problem, research questions, and scope for our campus events project.",
    ownerId: "alex",
    dueDate: "2026-11-20",
    status: "Done",
    priority: "Low",
    effort: 3,
    comments: 2,
  },
  {
    id: "t6",
    groupId: "campus-commons",
    title: "Conduct student interviews",
    description:
      "Speak with five students about how they discover campus events.",
    ownerId: "sam",
    dueDate: "2026-11-19",
    status: "Done",
    priority: "High",
    effort: 4,
    comments: 1,
  },
  {
    id: "t7",
    groupId: "campus-commons",
    title: "Create the low-fi wireframes",
    description:
      "Sketch the discovery feed, event details, and registration flow.",
    ownerId: "taylor",
    dueDate: "2026-11-22",
    status: "Done",
    priority: "Medium",
    effort: 3,
    comments: 3,
  },
  {
    id: "t8",
    groupId: "campus-commons",
    title: "Set up the prototype workspace",
    description:
      "Organize shared components and agree on the prototype structure.",
    ownerId: "jamie",
    dueDate: "2026-11-18",
    status: "Done",
    priority: "Low",
    effort: 2,
    comments: 1,
  },
  {
    id: "t9",
    groupId: "a-greener-davidson",
    title: "Summarize campus survey results",
    description:
      "Visualize responses from our student sustainability survey and identify the top three trends.",
    ownerId: "alex",
    dueDate: "2026-11-26",
    status: "To Do",
    priority: "Medium",
    effort: 3,
    comments: 2,
  },
  {
    id: "t10",
    groupId: "a-greener-davidson",
    title: "Finish the literature review",
    description:
      "Synthesize recent research on university carbon reduction programs.",
    ownerId: "sam",
    dueDate: "2026-11-27",
    status: "In Progress",
    priority: "High",
    effort: 3,
    comments: 1,
  },
  {
    id: "t11",
    groupId: "a-greener-davidson",
    title: "Collect campus energy data",
    description:
      "Compile the available campus energy figures and document our sources.",
    ownerId: "taylor",
    dueDate: "2026-11-21",
    status: "Done",
    priority: "Medium",
    effort: 4,
    comments: 2,
  },
  {
    id: "t12",
    groupId: "the-choice-effect",
    title: "Draft the experiment design",
    description:
      "Outline the choice framing experiment, including conditions, controls, and participant consent.",
    ownerId: "alex",
    dueDate: "2026-11-30",
    status: "To Do",
    priority: "High",
    effort: 3,
    comments: 0,
  },
  {
    id: "t13",
    groupId: "the-choice-effect",
    title: "Prepare the survey questions",
    description:
      "Write neutral survey prompts for each experimental condition.",
    ownerId: "jamie",
    dueDate: "2026-12-01",
    status: "In Progress",
    priority: "Medium",
    effort: 4,
    comments: 1,
  },
  {
    id: "t14",
    groupId: "the-choice-effect",
    title: "Review framing literature",
    description:
      "Gather five foundational papers on framing and decision making.",
    ownerId: "taylor",
    dueDate: "2026-11-22",
    status: "Done",
    priority: "Medium",
    effort: 3,
    comments: 2,
  },
];
export const milestones: Milestone[] = [
  {
    id: "m1",
    groupId: "campus-commons",
    title: "Research & discovery",
    description: "Interviews, research brief, and first wireframes",
    date: "2026-11-22",
    complete: true,
  },
  {
    id: "m2",
    groupId: "campus-commons",
    title: "Prototype review",
    description: "Bring the first interactive flow to class",
    date: "2026-11-27",
    complete: false,
  },
  {
    id: "m3",
    groupId: "a-greener-davidson",
    title: "Research draft",
    description: "Share the first draft for peer feedback",
    date: "2026-11-26",
    complete: false,
  },
  {
    id: "m4",
    groupId: "campus-commons",
    title: "Final presentation",
    description: "Present our design process and tested prototype",
    date: "2026-12-08",
    complete: false,
  },
  {
    id: "m5",
    groupId: "a-greener-davidson",
    title: "Sustainability report",
    description: "Submit findings and campus recommendations",
    date: "2026-12-04",
    complete: false,
  },
  {
    id: "m6",
    groupId: "the-choice-effect",
    title: "Experiment proposal",
    description: "Finalize methods and participant recruitment",
    date: "2026-11-30",
    complete: false,
  },
  {
    id: "m7",
    groupId: "the-choice-effect",
    title: "Final research paper",
    description: "Submit the analysis and discussion",
    date: "2026-12-11",
    complete: false,
  },
];
export const meetings: Meeting[] = groups.map((group, i) => ({
  id: `meeting-${i}`,
  groupId: group.id,
  title: "Weekly team catch-up",
  date: "2026-11-23",
  notes:
    i === 0
      ? "We reviewed the interview findings and agreed on the discovery feed direction.\n\nAlex will finish the student journey map by Wednesday. Jamie is working on the event card prototype for Friday. Sam will review the research themes.\n\nWe still need someone to organize the final presentation slides. The usability testing plan might overlap with Taylor's existing task."
      : "We shared progress, reviewed our research, and planned the next milestone.\n\nAlex will prepare the next draft. We need someone to organize the final presentation slides.",
}));
export const actionItems: ActionItem[] = meetings.flatMap((meeting) => [
  {
    id: `${meeting.id}-a1`,
    meetingId: meeting.id,
    title:
      meeting.groupId === "campus-commons"
        ? "Finish the student journey map"
        : "Prepare the next research draft",
    ownerId: "alex",
    dueDate: "2026-11-25",
  },
  {
    id: `${meeting.id}-a2`,
    meetingId: meeting.id,
    title: "Organize the presentation slides",
    dueDate: "2026-12-02",
    warning: "Unclear owner",
  },
  {
    id: `${meeting.id}-a3`,
    meetingId: meeting.id,
    title: "Plan the next testing session",
    ownerId: "taylor",
    dueDate: "2026-11-30",
    warning: "Possible duplicate",
  },
]);
export const contributions: Contribution[] = tasks
  .filter((t) => t.status === "Done")
  .map((t) => ({
    id: `c-${t.id}`,
    groupId: t.groupId,
    userId: t.ownerId,
    taskId: t.id,
    date: t.dueDate,
    detail: `Completed “${t.title}”`,
  }));
export const checkIns: CheckIn[] = groups.flatMap((group) => [
  {
    id: `${group.id}-check-1`,
    groupId: group.id,
    userId: group.memberIds.includes("sam") ? "sam" : "jamie",
    date: "2026-11-23",
    completed: "Wrapped up the research and shared notes with the team.",
    next: "Review the latest draft and add feedback before our next meeting.",
    blockers: "No blockers. Ready for the next milestone.",
  },
  {
    id: `${group.id}-check-2`,
    groupId: group.id,
    userId: "alex",
    date: "2026-11-16",
    completed:
      "Finished the project brief and agreed on our research direction.",
    next: "Turn our findings into a first draft.",
    blockers: "Waiting for a little more feedback on the scope.",
  },
]);
export function getUser(id: string) {
  return users.find((u) => u.id === id)!;
}
export function getCourse(group: Group) {
  return courses.find((c) => c.id === group.courseId)!;
}
export function getGroupTasks(id: string) {
  return tasks.filter((t) => t.groupId === id);
}
export function getProgress(id: string) {
  const list = getGroupTasks(id);
  return list.length
    ? Math.round(
        (list.filter((t) => t.status === "Done").length / list.length) * 100,
      )
    : 0;
}
export function getWorkload(userId: string, groupId: string) {
  return tasks
    .filter(
      (t) =>
        t.ownerId === userId && t.groupId === groupId && t.status !== "Done",
    )
    .reduce((sum, t) => sum + t.effort, 0);
}
