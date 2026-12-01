export type Scenario = {
  id: string;
  title: string;
  kind: "office" | "interview" | "roleplay";
  objective: string;
  phrases: string[];
  vocabulary: string[];
  sample: [string, string];
  task: string;
  minutes: number;
  image: "office" | "restaurant" | "airport" | "city";
  difficulty: string;
};
const officeData = [
  [
    "Introducing yourself to colleagues",
    "Hi, I am new to the development team.",
    "What are you working on at the moment?",
  ],
  [
    "Talking to HR",
    "Could you explain the onboarding process?",
    "Where can I find the leave policy?",
  ],
  [
    "Requesting leave",
    "I would like to request leave for Friday.",
    "I will complete the handover before I leave.",
  ],
  [
    "Daily work updates",
    "Yesterday I completed the contact form.",
    "Today I am testing the mobile layout.",
  ],
  [
    "Explaining project status",
    "The main pages are complete.",
    "We are waiting for approval on the design.",
  ],
  ["Team meetings", "May I add a point?", "Could we confirm the next steps?"],
  [
    "Speaking with a manager",
    "Could we discuss my current priorities?",
    "I would appreciate your feedback.",
  ],
  [
    "Communicating with US clients",
    "Would 10 a.m. Eastern Time work for you?",
    "Let me confirm the requirements before we proceed.",
  ],
  [
    "Explaining website development",
    "The frontend is what visitors see and interact with.",
    "The backend handles data and application logic.",
  ],
  [
    "Discussing technical issues",
    "I can reproduce the issue on mobile.",
    "I am investigating the root cause.",
  ],
  [
    "Asking for requirements",
    "Who is the main audience for the website?",
    "Which features are essential for the first release?",
  ],
  [
    "Presenting completed projects",
    "Let me walk you through the completed pages.",
    "The contact form is ready for testing.",
  ],
  [
    "Handling client feedback",
    "Thank you for the feedback. Could you clarify this change?",
    "I will share a revised version tomorrow.",
  ],
  [
    "Discussing deadlines",
    "To deliver this reliably, we need two more days.",
    "Which feature should we prioritize?",
  ],
];
export const office: Scenario[] = officeData.map((a, i) => ({
  id: "office-" + i,
  title: a[0],
  kind: "office",
  objective:
    "Practice " + a[0].toLowerCase() + " with clear, courteous sentences.",
  phrases: [a[1], a[2]],
  vocabulary: ["clarify", "priority", "handover", "deadline"],
  sample: ["Could you give me an update?", a[1] + " " + a[2]],
  task:
    "You are the employee; Vedha is your " +
    (i >= 7 ? "client" : "colleague") +
    ". Practice " +
    a[0].toLowerCase() +
    ". Explain your request and ask a follow-up question.",
  minutes: 8,
  image: "office",
  difficulty: "Intermediate",
}));
export const interviews: Scenario[] = [
  "HR interview",
  "WordPress developer",
  "Frontend developer",
  "React developer",
  "JavaScript developer",
  "Full-stack developer",
  "General interview",
].map((title, i) => ({
  id: "interview-" + i,
  title,
  kind: "interview",
  objective:
    "Practice realistic " +
    title.toLowerCase() +
    " questions using examples from your actual experience.",
  phrases: [
    "My role involved…",
    "One challenge I faced was…",
    "The result was…",
  ],
  vocabulary: ["responsibility", "experience", "collaboration", "outcome"],
  sample: [
    "Tell me about a project you are proud of.",
    "I built a website for a local business. I was responsible for the frontend and worked closely with the designer.",
  ],
  task:
    "Vedha is the interviewer for a " +
    title +
    ". Ask realistic questions one at a time: introduction, technical experience, behavior, and salary. Provide qualitative clarity, grammar, relevance, and structure feedback. Never invent credentials.",
  minutes: 15,
  image: "office",
  difficulty: "Intermediate / Advanced",
}));
const roleplayData = [
  [
    "At a restaurant",
    "Could I see the menu, please?",
    "Is this dish spicy?",
    "restaurant",
    "ordering a meal",
  ],
  [
    "At the airport",
    "Where is the check-in counter?",
    "Could you help me find my gate?",
    "airport",
    "checking in for a flight",
  ],
  [
    "At a hotel",
    "I have a reservation under my name.",
    "What time is breakfast served?",
    "city",
    "checking in to a hotel",
  ],
  [
    "Shopping",
    "Do you have this in a different size?",
    "How much does it cost?",
    "city",
    "buying a shirt",
  ],
  [
    "Asking for directions",
    "Excuse me, how do I get to the station?",
    "Is it within walking distance?",
    "city",
    "finding the train station",
  ],
  [
    "Visiting a hospital",
    "I would like to book an appointment.",
    "I have had a cough for two days.",
    "city",
    "booking an appointment; language practice only, no medical advice",
  ],
  [
    "Talking to a stranger",
    "Is this seat taken?",
    "Have you been here before?",
    "city",
    "starting a polite conversation",
  ],
  [
    "Making a phone call",
    "Hello, may I speak to the manager?",
    "Could you take a message?",
    "office",
    "leaving a telephone message",
  ],
  [
    "Booking a taxi",
    "Could you take me to the station?",
    "How long will the journey take?",
    "city",
    "booking a ride",
  ],
  [
    "At a bank",
    "I would like to open a savings account.",
    "Which documents do I need?",
    "city",
    "asking about opening a bank account",
  ],
  [
    "Meeting friends",
    "It is lovely to see you again.",
    "What have you been up to?",
    "restaurant",
    "catching up with a friend",
  ],
  [
    "At a social event",
    "How do you know the host?",
    "What do you enjoy doing outside work?",
    "restaurant",
    "meeting someone at a social event",
  ],
];
export const roleplays: Scenario[] = roleplayData.map((a, i) => ({
  id: "roleplay-" + i,
  title: a[0],
  kind: "roleplay",
  objective: "Build confidence " + a[4] + ".",
  phrases: [a[1], a[2]],
  vocabulary: ["reservation", "available", "request", "confirm"],
  sample: [a[1], "Of course. How can I help you today?"],
  task:
    "Role-play " +
    a[4] +
    ". Vedha plays the person helping you. Stay in character and ask one question at a time.",
  minutes: 5,
  image: a[3] as Scenario["image"],
  difficulty: "Beginner friendly",
}));
export const scenarios = [...office, ...interviews, ...roleplays];
