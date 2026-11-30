export interface TriviaQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 1,
    question: "You typed an invented address. Why did our server return a true HTTP 404?",
    options: [
      "Because no document exists here and our server refuses to lie with a 200 OK!",
      "Because Mallow nibbled the internet wire for afternoon tea.",
      "Because the internet ran out of letters.",
      "Because the page was arrested by the woodland postmaster.",
    ],
    correctIndex: 0,
    explanation: "Gate 02 passed! Genuine HTTP 404 tells your browser the honest truth.",
  },
  {
    id: 2,
    question: "Where do missing webpages end up in Mallow's magical village?",
    options: [
      "Trapped in an infinite 404 error loop forever.",
      "They become lost seeds and returned letters waiting to bloom in the garden!",
      "Sent directly into the digital spam dungeon.",
      "Sold to the highest bidder in the raccoon bazaar.",
    ],
    correctIndex: 1,
    explanation: "Every stray URL segment carries a botanical seed waiting to be planted.",
  },
  {
    id: 3,
    question: "How do you escape back to safety from this uncharted meadow?",
    options: [
      "Wait 404 years for the missing server to appear.",
      "Step through the bloomed Home portal or head to the Village Hearth (/home)!",
      "Refresh the page 100 times in panic.",
      "Throw your phone into the duck pond.",
    ],
    correctIndex: 1,
    explanation: "The Village Hearth is always welcoming at /home with warm tea waiting.",
  },
];

export function checkTriviaAnswer(questionId: number, selectedIndex: number): boolean {
  const q = TRIVIA_QUESTIONS.find((item) => item.id === questionId);
  if (!q) return false;
  return q.correctIndex === selectedIndex;
}
