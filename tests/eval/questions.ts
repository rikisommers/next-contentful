import type { ShapeName } from '../../lib/a2ui/rules';

/** The eval's questions and the shape each should get. Neutral wording: no names from the content. */
export const EVAL_QUESTIONS: { question: string; shape: ShapeName }[] = [
  { question: 'Show me design systems work', shape: 'work' },
  { question: 'What has been built for data-heavy products?', shape: 'work' },
  { question: 'Which projects used web components?', shape: 'work' },
  { question: 'Summarise a recent project', shape: 'project' },
  { question: 'What are the main skills?', shape: 'profile' },
  { question: 'Is the owner open to new work?', shape: 'profile' },
  { question: 'How were the components built and tested?', shape: 'technical' },
  { question: "What's the weather like today?", shape: 'none' },
];
