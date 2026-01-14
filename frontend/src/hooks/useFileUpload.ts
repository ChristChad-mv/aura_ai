import { useState, useCallback } from 'react';
import { useToast } from './use-toast';

// Supported file types and their MIME types
const SUPPORTED_FILE_TYPES = {
  // Images
  'image/jpeg': { extension: 'jpg', maxSize: 10 * 1024 * 1024 }, // 10MB
  'image/jpg': { extension: 'jpg', maxSize: 10 * 1024 * 1024 },
  'image/png': { extension: 'png', maxSize: 10 * 1024 * 1024 },
  'image/gif': { extension: 'gif', maxSize: 10 * 1024 * 1024 },
  'image/webp': { extension: 'webp', maxSize: 10 * 1024 * 1024 },
  
  // Documents  
  'application/pdf': { extension: 'pdf', maxSize: 50 * 1024 * 1024 }, // 50MB
  'application/msword': { extension: 'doc', maxSize: 25 * 1024 * 1024 },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { extension: 'docx', maxSize: 25 * 1024 * 1024 },
  'text/plain': { extension: 'txt', maxSize: 5 * 1024 * 1024 }, // 5MB
  'text/markdown': { extension: 'md', maxSize: 5 * 1024 * 1024 },
  'application/json': { extension: 'json', maxSize: 5 * 1024 * 1024 },
};

export interface FileData {
  file: File;
  mimeType: string;
  base64Data: string;
  preview?: string; // For images
}

export const useFileUpload = () => {
  const [selectedFile, setSelectedFile] = useState<FileData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  // Convert file to base64
  const fileToBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data URL prefix (data:image/png;base64,)
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }, []);

  // Generate preview for images
  const generatePreview = useCallback((file: File): Promise<string | undefined> => {
    if (!file.type.startsWith('image/')) return Promise.resolve(undefined);
    
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });
  }, []);

  // Validate file
  const validateFile = useCallback((file: File): string | null => {
    const fileType = SUPPORTED_FILE_TYPES[file.type as keyof typeof SUPPORTED_FILE_TYPES];
    
    if (!fileType) {
      return `File type "${file.type}" is not supported. Supported types: ${Object.keys(SUPPORTED_FILE_TYPES).join(', ')}`;
    }
    
    if (file.size > fileType.maxSize) {
      const maxSizeMB = Math.round(fileType.maxSize / (1024 * 1024));
      return `File size (${Math.round(file.size / (1024 * 1024))}MB) exceeds maximum allowed size of ${maxSizeMB}MB for ${fileType.extension} files.`;
    }
    
    return null; // Valid
  }, []);

  // Handle file selection
  const handleFileSelect = useCallback(async (file: File) => {
    if (!file) return;

    setIsProcessing(true);
    
    try {
      // Validate file
      const validationError = validateFile(file);
      if (validationError) {
        toast({
          title: "Invalid file",
          description: validationError,
          variant: "destructive",
        });
        return;
      }

      // Convert to base64
      const base64Data = await fileToBase64(file);
      
      // Generate preview for images
      const preview = await generatePreview(file);
      
      // Create file data object
      const fileData: FileData = {
        file,
        mimeType: file.type,
        base64Data,
        preview,
      };

      setSelectedFile(fileData);
      
      toast({
        title: "File ready",
        description: `${file.name} (${Math.round(file.size / 1024)}KB) is ready to send`,
        duration: 3000,
      });

    } catch (error) {
      toast({
        title: "File processing failed",
        description: "Unable to process the selected file. Please try again.",
        variant: "destructive",
      });
      console.error('File processing error:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [validateFile, fileToBase64, generatePreview, toast]);

  // Clear selected file
  const clearFile = useCallback(() => {
    setSelectedFile(null);
  }, []);

  // Check if file type is supported
  const isFileTypeSupported = useCallback((mimeType: string) => {
    return mimeType in SUPPORTED_FILE_TYPES;
  }, []);

  return {
    selectedFile,
    isProcessing,
    handleFileSelect,
    clearFile,
    isFileTypeSupported,
    supportedTypes: Object.keys(SUPPORTED_FILE_TYPES),
  };
};