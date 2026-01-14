import { X, FileText } from "lucide-react";
import { motion } from "framer-motion";

/**
 * Props for the MentionedFileBadge component
 */
interface MentionedFileBadgeProps {
  fileName: string;
  onRemove: () => void;
}

/**
 * Badge component for displaying mentioned files
 * Shows file name with an icon and a remove button
 * Appears above the chat input when user mentions files via @doc
 * 
 * @param props - Component props
 * @param props.fileName - Display name of the mentioned file
 * @param props.onRemove - Callback when user clicks the remove button
 * @returns Animated badge with file name and remove button
 */
export function MentionedFileBadge({ fileName, onRemove }: MentionedFileBadgeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.2 }}
      className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full border border-blue-200 dark:border-blue-800"
    >
      <FileText className="w-3.5 h-3.5" />
      <span className="text-sm font-medium max-w-[150px] truncate">{fileName}</span>
      <button
        onClick={onRemove}
        className="hover:bg-blue-100 dark:hover:bg-blue-800/50 rounded-full p-0.5 transition-colors"
        title="Retirer le fichier"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}
