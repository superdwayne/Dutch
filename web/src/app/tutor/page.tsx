'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  Send, Bot, User, Sparkles, BookOpen, MessageSquare, Languages, 
  GraduationCap, Lightbulb, RefreshCw, ArrowLeft, AlertCircle
} from 'lucide-react';

const QUICK_PROMPTS = [
  { icon: BookOpen, label: 'Explain grammar', prompt: 'Can you explain Dutch verb conjugation in present tense?' },
  { icon: Languages, label: 'Translate', prompt: 'How do I say "I would like to order a coffee" in Dutch?' },
  { icon: MessageSquare, label: 'Practice conversation', prompt: 'Let\'s practice a conversation at a restaurant in Dutch.' },
  { icon: GraduationCap, label: 'Vocabulary', prompt: 'Teach me 5 common Dutch words I should know.' },
  { icon: Lightbulb, label: 'Study tips', prompt: 'What are the best strategies for learning Dutch quickly?' },
];

export default function TutorPage() {
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { messages, sendMessage, status, setMessages } = useChat({
    onError: (err) => {
      console.error('Chat error:', err);
      if (err.message.includes('API key')) {
        setApiConfigured(false);
      }
    },
    onFinish: () => {
      setApiConfigured(true);
    },
  });

  const isLoading = status === 'streaming' || status === 'submitted';
  const error = status === 'error';

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    sendMessage({ text: inputValue });
    setInputValue('');
  };

  const handleQuickPrompt = (prompt: string) => {
    sendMessage({ text: prompt });
  };

  const clearChat = () => {
    setMessages([]);
  };

  const getMessageContent = (message: typeof messages[0]): string => {
    return message.parts
      .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
      .map(part => part.text)
      .join('');
  };

  // API not configured state
  if (apiConfigured === false) {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary" />
              AI Dutch Tutor
            </h1>
          </div>
        </div>

        <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-5 h-5" />
              Setup Required
            </CardTitle>
            <CardDescription className="text-amber-700 dark:text-amber-300">
              To use the AI tutor, you need to configure your OpenAI API key.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-white dark:bg-gray-900 p-4 text-sm">
              <p className="font-medium mb-2">Setup Instructions:</p>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Get an API key from <a href="https://platform.openai.com/api-keys" className="text-primary underline" target="_blank" rel="noopener noreferrer">OpenAI</a></li>
                <li>Add it to your <code className="bg-muted px-1 rounded">.env.local</code> file:</li>
              </ol>
              <pre className="mt-2 p-3 bg-muted rounded text-xs overflow-x-auto">
{`OPENAI_API_KEY=sk-your-api-key-here`}
              </pre>
              <p className="mt-3 text-xs text-muted-foreground">
                The AI tutor uses GPT-4o-mini which costs approximately $0.15 per 1M input tokens.
              </p>
            </div>
            <Button asChild className="w-full">
              <Link href="/">Back to Home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] md:h-screen">
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 p-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon" className="hidden md:flex">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold">Dutch AI Tutor</h1>
                <p className="text-xs text-muted-foreground">Powered by GPT-4o</p>
              </div>
            </div>
          </div>
          {messages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearChat}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-6 py-8">
              {/* Welcome */}
              <div className="text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mx-auto">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold">Hello! I&apos;m your Dutch tutor</h2>
                <p className="text-muted-foreground max-w-md mx-auto">
                  I can help you learn Dutch grammar, vocabulary, practice conversations, 
                  translate phrases, and answer any questions about the Dutch language.
                </p>
              </div>

              {/* Quick Prompts */}
              <div className="space-y-3">
                <p className="text-sm text-center text-muted-foreground">Try asking:</p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {QUICK_PROMPTS.map((item, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickPrompt(item.prompt)}
                      className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted transition-colors text-left"
                    >
                      <item.icon className="w-5 h-5 text-primary flex-shrink-0" />
                      <span className="text-sm font-medium">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {messages.map((message, index) => {
                const content = getMessageContent(message);
                return (
                  <div
                    key={index}
                    className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div
                      className={`rounded-2xl px-4 py-3 max-w-[85%] ${
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        {content.split('\n').map((line, i) => (
                          <p key={i} className={i > 0 ? 'mt-2' : ''}>
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>
                    {message.role === 'user' && (
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-primary" />
                      </div>
                    )}
                  </div>
                );
              })}
              
              {isLoading && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div className="bg-muted rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center flex-shrink-0">
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-2xl px-4 py-3">
                    <p className="text-sm text-red-600 dark:text-red-400">
                      Something went wrong. Please try again.
                    </p>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 border-t bg-background p-4">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
          <div className="flex gap-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask me anything about Dutch..."
              className="flex-1"
              disabled={isLoading}
            />
            <Button type="submit" disabled={isLoading || !inputValue.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-center text-muted-foreground mt-2">
            AI responses may not always be accurate. Verify important information.
          </p>
        </form>
      </div>
    </div>
  );
}
