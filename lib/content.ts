import { event } from "./event";

export const journal = [
  {
    title: "The Idea",
    week: "01",
    prompt: "What are you building?",
    description: "Introduce the project concept and what you intend to create.",
  },
  {
    title: "The Problem",
    week: "01",
    prompt: "What problem are you solving?",
    description:
      "Explain the problem, why it matters and your intended approach.",
  },
  {
    title: "The Process",
    week: "02",
    prompt: "What challenges did you encounter?",
    description:
      "Share development progress, obstacles, decisions and learnings.",
  },
  {
    title: "The Build",
    week: "02",
    prompt: "What did you create?",
    description: "Publish a final video showcasing the completed solution.",
  },
] as const;

export const faq = [
  [
    "Can I participate in a team?",
    "No. BUILD/15’s inaugural edition is exclusively for individual participants.",
  ],
  ["Is the challenge conducted physically?", "The challenge is 100% virtual."],
  [
    "Are there predefined problem statements?",
    "You can choose your own domain, problem and approach. Agentic AI must be at the core of your solution.",
  ],
  ["Can I use AI to build my project?", "Yes. AI usage is unrestricted."],
  [
    "Do I need to spend exactly ten days developing?",
    "Ten days is a benchmark for the depth and ambition of the project. You do not need to log any working hours.",
  ],
  [
    "Is holiday-inspired UI/UX mandatory?",
    "Holiday-inspired design is optional and encouraged.",
  ],
  [
    "Are the checkpoints mandatory?",
    "Yes. Participants must complete all four public progress checkpoints.",
  ],
  [
    "What must I submit?",
    "Your project repository, documentation and a mandatory explanatory walkthrough published on YouTube.",
  ],
  [
    "What does the winner receive?",
    `The overall winner receives both the ${event.rewards.board.title} and ${event.rewards.book.title}.`,
  ],
  [
    "What is Featured 15?",
    "The next 15 outstanding builders will receive recognition through the BUILD/15 website, AIDN’s social platforms and partner or sponsor networks.",
  ],
  [
    "How do I register?",
    event.registration
      ? "Use the Register Now button to access the official BUILD/15 registration page on Commudle."
      : "Registration will take place on Commudle. The Register Now button will become available once the official event link is confirmed.",
  ],
  [
    "Does generating a Contributor Card complete my registration?",
    "A Contributor Card is a shareable identity. Complete registration separately through Commudle.",
  ],
] as const;
