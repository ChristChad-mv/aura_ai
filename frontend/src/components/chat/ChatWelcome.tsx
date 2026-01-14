/**
 * Welcome screen component for empty chat
 * Displays when no messages are present in the conversation
 * Shows app icon, welcome message, and usage tips
 * 
 * @returns Welcome screen with icon and instructions
 */
export function ChatWelcome() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] opacity-70 py-10">
      <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-400 to-blue-500 flex items-center justify-center mb-6 shadow-lg">
        <span className="text-4xl">🔮</span>
      </div>
      <h3 className="text-xl font-semibold mb-2">Welcome to Aura AI</h3>
      <p className="text-center text-muted-foreground max-w-md">
        Your intelligent assistant for email and calendar management. 
        Ask a question or use the microphone to start a conversation.
      </p>
      <p className="text-center text-sm text-muted-foreground mt-4">
        💡 Tip: Use <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">@</span> to mention documents, Gmail, Calendar, etc.
      </p>
    </div>
  );
}
