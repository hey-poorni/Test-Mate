"use client";

import { useState, useRef, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { getIntent, getProjectSummary, generateTestCases as generateTestCasesAction } from "./actions";
import { addTestCasesIds, exportToXlsx } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bot, User, ArrowRight, Download, Undo2, AlertCircle, Send, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type AppState = "idle" | "summarizing" | "confirming" | "generating" | "results" | "error";

type TestCase = {
  moduleName: string;
  testCaseDescription: string;
  expectedOutcome: string;
  priority: 'P0' | 'P1' | 'P2';
  status: 'Pending' | 'Pass' | 'Fail';
};

type TestCaseWithId = TestCase & {
  testCaseId: string;
};

type Message = {
  id: string;
  sender: 'user' | 'bot';
  content: React.ReactNode;
  state?: AppState;
};

const GREETING_RESPONSES = [
    "Hello! How can I assist you with test cases today?",
    "Hi there! Feel free to share your project idea to get started.",
    "Greetings! Ready to help you create test cases.",
    "Hi! How can I assist you today with your project?",
    "Hello there! Share your project idea and I'll help you generate test cases.",
    "Hey! Ready to assist in converting your project ideas into test cases."
];

const THANK_YOU_RESPONSES = [
    "You’re welcome!",
    "Glad to help!",
    "Anytime!",
    "You’re welcome! Feel free to provide your project description.",
    "Glad to help! Do you have a project idea in mind?",
    "Anytime! Let me know your project idea and I’ll generate test cases."
];

const UNRECOGNIZED_RESPONSES = [
    "Could you provide a project idea so I can help you generate test cases?",
    "Please describe your project so I can create meaningful test cases for you.",
    "I can help with test case generation. Please tell me about your project.",
    "I'm here to generate test cases. What's your project idea?"
];

const getRandomResponse = (responses: string[]) => responses[Math.floor(Math.random() * responses.length)];

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  
  const [projectIdea, setProjectIdea] = useState("");
  const [projectSummary, setProjectSummary] = useState("");
  const [testCases, setTestCases] = useState<TestCaseWithId[]>([]);
  
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);
  
  useEffect(() => {
    addMessage('bot', getRandomResponse(GREETING_RESPONSES));
  }, []);

  const addMessage = (sender: 'user' | 'bot', content: React.ReactNode, state?: AppState) => {
    setMessages(prev => [...prev, { id: Date.now().toString(), sender, content, state }]);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const userInput = inputValue;
    addMessage('user', userInput);
    setInputValue("");

    if (appState === 'confirming') {
        if (userInput.toLowerCase().includes('yes') || userInput.toLowerCase().includes('looks good')) {
            await handleConfirmation();
        } else {
            addMessage('bot', 'Okay, let\'s try again. Please describe your project idea.');
            setAppState('idle');
        }
        return;
    }

    const intent = await getIntent(userInput);

    switch(intent) {
        case 'GREETING':
            addMessage('bot', getRandomResponse(GREETING_RESPONSES));
            break;
        case 'THANK_YOU':
            addMessage('bot', getRandomResponse(THANK_YOU_RESPONSES));
            break;
        case 'PROJECT_IDEA':
            setProjectIdea(userInput);
            await handleIdeaSubmit(userInput);
            break;
        case 'UNRECOGNIZED':
            addMessage('bot', getRandomResponse(UNRECOGNIZED_RESPONSES));
            break;
    }
  };

  const handleIdeaSubmit = async (idea: string) => {
    setAppState("summarizing");
    addMessage('bot', 'Analyzing your idea...', 'summarizing');
    
    try {
      const result = await getProjectSummary(idea);
      setProjectSummary(result);
      setAppState("confirming");
      addMessage('bot', (
          <div>
              <p>{result}</p>
              <p className="font-semibold mt-2">Does this sound right? (Yes/No)</p>
          </div>
      ), 'confirming');
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
      addMessage('bot', `Error: ${errorMessage}`, 'error');
      setAppState("error");
    }
  };

  const handleConfirmation = async () => {
    setAppState("generating");
    addMessage('bot', 'Generating test cases...', 'generating');
    
    try {
      const result = await generateTestCasesAction(projectIdea, projectSummary);
      const testCasesWithIds = addTestCasesIds(result);
      setTestCases(testCasesWithIds);
      setAppState("results");
      addMessage('bot', renderTestCases(testCasesWithIds), 'results');
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
      addMessage('bot', `Error: ${errorMessage}`, 'error');
      setAppState("error");
    }
  };
  
  const handleStartOver = () => {
    setMessages([]);
    setInputValue("");
    setProjectIdea("");
    setProjectSummary("");
    setTestCases([]);
    setAppState("idle");
    addMessage('bot', getRandomResponse(GREETING_RESPONSES));
  };
  
  const handleExport = () => {
    const dataToExport = testCases.map(tc => ({
        "Test Case ID": tc.testCaseId,
        "Module": tc.moduleName,
        "Description": tc.testCaseDescription,
        "Expected Outcome": tc.expectedOutcome,
        "Actual Outcome": "",
        "Priority": tc.priority,
        "Status": tc.status,
    }));
    exportToXlsx(dataToExport, "TestCases.xlsx", {
      projectName: projectIdea,
    });
    toast({
        title: "Export Successful",
        description: "Your test cases have been exported to TestCases.xlsx.",
    });
  };

  const groupedCases = (cases: TestCaseWithId[]) => cases.reduce((acc, tc) => {
    if (!acc[tc.moduleName]) {
      acc[tc.moduleName] = [];
    }
    acc[tc.moduleName].push(tc);
    return acc;
  }, {} as Record<string, TestCaseWithId[]>);


  const renderTestCases = (cases: TestCaseWithId[]) => {
      const grouped = groupedCases(cases);
      return (
        <div className="space-y-4 text-sm">
            <p className="font-bold">Here are the generated test cases:</p>
            {Object.entries(grouped).map(([moduleName, moduleCases]) => (
                <div key={moduleName}>
                    <h3 className="font-semibold text-base mb-2">Module: {moduleName}</h3>
                    <ul className="space-y-3 pl-4">
                        {moduleCases.map((tc) => (
                        <li key={tc.testCaseId}>
                            <p className="font-medium">
                                {tc.testCaseId}: {tc.testCaseDescription}
                            </p>
                            <p className="text-muted-foreground pl-1">
                                <span className="font-medium">Expected Outcome:</span> {tc.expectedOutcome}
                            </p>
                        </li>
                        ))}
                    </ul>
                </div>
            ))}
             <div className="flex gap-2 pt-4">
                <Button variant="outline" size="sm" onClick={handleStartOver}><Undo2 /> Start Over</Button>
                <Button size="sm" onClick={handleExport} disabled={cases.length === 0}><Download/> Export to Excel</Button>
            </div>
        </div>
      );
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
        <header className="w-full max-w-3xl mx-auto p-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
                <Avatar>
                    <AvatarFallback className="bg-primary text-primary-foreground">TM</AvatarFallback>
                </Avatar>
                <div>
                    <h1 className="text-xl font-bold">TestMate</h1>
                    <p className="text-sm text-muted-foreground">Your AI Test Case Generator</p>
                </div>
            </div>
        </header>

        <Card className="w-full max-w-3xl h-[70vh] flex flex-col shadow-lg">
            <CardContent ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 space-y-6">
                 {messages.map((msg) => (
                    <div key={msg.id} className={cn("flex items-start gap-3", msg.sender === 'user' && 'justify-end')}>
                        {msg.sender === 'bot' && (
                            <Avatar className="w-8 h-8">
                                <AvatarFallback className="bg-primary text-primary-foreground">TM</AvatarFallback>
                            </Avatar>
                        )}
                        <div className={cn(
                            "max-w-md p-3 rounded-lg", 
                            msg.sender === 'user' ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-muted rounded-bl-none'
                        )}>
                            {
                                msg.state === 'summarizing' || msg.state === 'generating' ? 
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-current rounded-full animate-pulse delay-0"></div>
                                    <div className="w-2 h-2 bg-current rounded-full animate-pulse delay-200"></div>
                                    <div className="w-2 h-2 bg-current rounded-full animate-pulse delay-400"></div>
                                </div>
                                : msg.content
                            }
                        </div>
                         {msg.sender === 'user' && (
                            <Avatar className="w-8 h-8">
                                <AvatarFallback><User /></AvatarFallback>
                            </Avatar>
                        )}
                    </div>
                ))}

            </CardContent>
            <div className="border-t p-4">
                <form onSubmit={handleSendMessage} className="relative">
                    <Input 
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Describe your project idea or say hello..."
                        className="pr-24"
                        disabled={appState === 'summarizing' || appState === 'generating'}
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <Button type="submit" size="icon" disabled={!inputValue.trim() || appState === 'summarizing' || appState === 'generating'}>
                           <Send />
                        </Button>
                         <div className="text-xs text-muted-foreground border rounded-md px-1.5 py-0.5 hidden sm:block">
                            <CornerDownLeft className="inline w-3 h-3 mr-1" /> Enter
                         </div>
                    </div>
                </form>
            </div>
        </Card>
        
        <footer className="w-full text-center p-4 text-muted-foreground text-sm">
            <p>Powered by GenAI. Built for developers.</p>
        </footer>
    </div>
  );
}
