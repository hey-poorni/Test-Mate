import { config } from 'dotenv';
config();

import '@/ai/flows/generate-test-cases-from-project-idea.ts';
import '@/ai/flows/summarize-project-idea.ts';
import '@/ai/flows/process-and-validate-project-intent.ts';
import '@/ai/flows/classify-user-intent.ts';
