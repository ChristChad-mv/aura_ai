import { motion } from "framer-motion";
import { MentionOption } from "./mentionHelpers";

/**
 * Props for the MentionDropdown component
 */
interface MentionDropdownProps {
  position: { top: number; left: number };
  options: MentionOption[];
  selectedIndex: number;
  onSelect: (option: MentionOption) => void;
  searchQuery: string;
}

/**
 * Animated dropdown menu for displaying mention options
 * Shows when user types @ in the chat input
 * Supports keyboard navigation (arrows, Enter, Tab, Escape)
 * 
 * @param props - Component props
 * @param props.position - Absolute positioning coordinates for the dropdown
 * @param props.options - Array of mention options to display
 * @param props.selectedIndex - Currently selected option index (for keyboard navigation)
 * @param props.onSelect - Callback when an option is selected
 * @param props.searchQuery - Current search query for display purposes
 * @returns Animated dropdown menu or null if no options
 */
export function MentionDropdown({
  position,
  options,
  selectedIndex,
  onSelect,
  searchQuery,
}: MentionDropdownProps) {
  if (options.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.15 }}
      className="fixed bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50 max-h-64 overflow-y-auto"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        minWidth: "300px",
        maxWidth: "400px",
      }}
    >
      <div className="py-1">
        {searchQuery && (
          <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
            {options[0]?.type === "file" 
              ? `${options.length} fichier${options.length > 1 ? 's' : ''} trouvé${options.length > 1 ? 's' : ''}`
              : "Sélectionnez une source"}
          </div>
        )}
        {options.map((option, index) => (
          <button
            key={option.id}
            onClick={() => onSelect(option)}
            className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
              index === selectedIndex
                ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            }`}
          >
            <div
              className={`flex-shrink-0 ${
                index === selectedIndex ? "text-blue-600 dark:text-blue-400" : "text-gray-400"
              }`}
            >
              {option.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{option.label}</div>
              {option.folderName && (
                <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  📁 {option.folderName}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
