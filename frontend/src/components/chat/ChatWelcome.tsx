/**
 * Props for the ChatWelcome component
 */
interface ChatWelcomeProps {
  onSuggestionClick?: (text: string) => void;
}

/**
 * Welcome screen component for empty chat
 * Displays when no messages are present in the conversation
 * Shows app icon, welcome message, usage tips, and quick start suggestions
 * 
 * @param props - Component props
 * @param props.onSuggestionClick - Callback when user clicks a suggestion button
 * @returns Welcome screen with icon, instructions, and suggestions
 */
export function ChatWelcome({ onSuggestionClick }: ChatWelcomeProps) {
  const suggestions = [
    { icon: "📧", text: "Résume mes emails d'aujourd'hui" },
    { icon: "📄", text: "@doc " },
    { icon: "📅", text: "Quel est mon emploi du temps ?" },
    { icon: "🔍", text: "@search Dernières news IA" },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] opacity-70 py-10">
      <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-400 to-blue-500 flex items-center justify-center mb-6 shadow-lg">
        <span className="text-4xl">🔮</span>
      </div>
      <h3 className="text-xl font-semibold mb-2">Welcome to Aura AI</h3>
      <p className="text-center text-muted-foreground max-w-md mb-4">
        Your intelligent assistant for email and calendar management. 
        Ask a question or use the microphone to start a conversation.
      </p>
      
      {/* Quick start suggestions */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl w-full px-4">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => onSuggestionClick?.(suggestion.text)}
            className="text-left p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-blue-300 dark:hover:border-blue-600 transition-all hover:shadow-md group"
          >
            <span className="text-sm flex items-center gap-2">
              <span className="text-xl">{suggestion.icon}</span>
              <span className="group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {suggestion.text}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Tip about @ mentions */}
      <p className="text-center text-sm text-muted-foreground mt-6">
        💡 Tip: Use <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">@</span> to mention documents, Gmail, Calendar, etc.
      </p>
    </div>
  );
}
