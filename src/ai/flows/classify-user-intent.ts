'use server';

/**
 * @fileOverview Classifies the user's intent based on their input.
 *
 * - classifyUserIntent - A function that classifies the user's intent.
 * - ClassifyUserIntentInput - The input type for the classifyUserIntent function.
 * - ClassifyUserIntentOutput - The return type for the classifyUserIntent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntentSchema = z.enum(['GREETING', 'THANK_YOU', 'PROJECT_IDEA', 'UNRECOGNIZED']);
export type Intent = z.infer<typeof IntentSchema>;

const ClassifyUserIntentInputSchema = z.object({
  userInput: z.string().describe('The user-provided input text.'),
});
export type ClassifyUserIntentInput = z.infer<typeof ClassifyUserIntentInputSchema>;

const ClassifyUserIntentOutputSchema = z.object({
  intent: IntentSchema.describe('The classified intent of the user.'),
});
export type ClassifyUserIntentOutput = z.infer<typeof ClassifyUserIntentOutputSchema>;

export async function classifyUserIntent(
  input: ClassifyUserIntentInput
): Promise<ClassifyUserIntentOutput> {
  return classifyUserIntentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'classifyUserIntentPrompt',
  input: {
    schema: ClassifyUserIntentInputSchema,
  },
  output: {
    schema: ClassifyUserIntentOutputSchema,
  },
  prompt: `You are an expert at classifying user intent. Classify the user's input into one of the following categories: GREETING, THANK_YOU, PROJECT_IDEA, or UNRECOGNIZED.

- GREETING: User is saying hello or starting a conversation.
- THANK_YOU: User is expressing gratitude.
- PROJECT_IDEA: User is describing a project or asking for test cases.
- UNRECOGNIZED: The user's intent does not fit any other category.

User Input: {{{userInput}}}
`,
});

const classifyUserIntentFlow = ai.defineFlow(
  {
    name: 'classifyUserIntentFlow',
    inputSchema: ClassifyUserIntentInputSchema,
    outputSchema: ClassifyUserIntentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
