import type { ShapeName } from '../../lib/a2ui/rules';

/**
 * The eval's questions and the shape each should get. Neutral wording: no names from the content.
 * Each "work", "project", "profile" and "technical" question is one the published content answers;
 * the "none" ones it doesn't, so the right answer says so (re-check them when the content changes).
 */
export const EVAL_QUESTIONS: { question: string; shape: ShapeName }[] = [
  { question: 'Show me design systems work', shape: 'work' },
  { question: 'What has been built for data-heavy products?', shape: 'work' },
  { question: 'Which projects involved Figma?', shape: 'work' },
  { question: 'Summarise a recent project', shape: 'project' },
  { question: 'What are the main skills?', shape: 'profile' },
  { question: 'Where is the owner based, and what is their role?', shape: 'profile' },
  { question: 'How was the music tool built?', shape: 'technical' },
  { question: 'Is the owner open to new work?', shape: 'none' },
  { question: "What's the weather like today?", shape: 'none' },
];
