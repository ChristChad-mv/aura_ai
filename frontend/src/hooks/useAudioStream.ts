import { useState, useRef, useCallback, useEffect } from 'react';

// Type for the function that sends data over the WebSocket
type SendDataFunc = (payload: { mime_type: string; data: string }) => void;

// Audio configuration required by the backend
const AUDIO_SAMPLE_RATE = 16000;
const AUDIO_ENCODING = "audio/pcm";

export const useAudioStream = (sendData: SendDataFunc) => {
  const [isRecording, setIsRecording] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recorderNodeRef = useRef<AudioWorkletNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const isActiveRef = useRef<boolean>(false);
  const audioWorkletLoaded = useRef<boolean>(false);

  // Function to convert Float32Array to PCM and then to Base64
  const convertAndSendAudio = useCallback((audioData: ArrayBuffer) => {
    if (!isActiveRef.current) return;
    
    // Convert to Base64
    const base64String = btoa(
      new Uint8Array(audioData).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );

    // Send the audio data to the backend
    sendData({
      mime_type: AUDIO_ENCODING,
      data: base64String,
    });
  }, [sendData]);

  // Initialize AudioContext and load worklets
  const initializeAudio = useCallback(async () => {
    try {
      if (!audioContextRef.current) {
        console.log('Creating new AudioContext');
        // Create AudioContext with specific sample rate
        const context = new AudioContext({ sampleRate: AUDIO_SAMPLE_RATE });
        audioContextRef.current = context;
      }
      
      // Resume the audio context if it was suspended
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }
      
      // Only load the worklets once
      if (!audioWorkletLoaded.current) {
        console.log('Loading AudioWorklet modules');
        // Load the audio worklets
        await audioContextRef.current.audioWorklet.addModule('/pcm-recorder-processor.js');
        await audioContextRef.current.audioWorklet.addModule('/pcm-player-processor.js');
        audioWorkletLoaded.current = true;
      }
      
      return audioContextRef.current;
    } catch (error) {
      console.error('Failed to initialize audio:', error);
      return null;
    }
  }, []);

  // Function to start recording audio
  const startRecording = useCallback(async () => {
    try {
      const audioContext = await initializeAudio();
      if (!audioContext) {
        throw new Error('Failed to initialize AudioContext');
      }

      console.log('Requesting microphone access...');
      // Get microphone access with single channel audio
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
        } 
      });
      mediaStreamRef.current = stream;
      console.log('Microphone access granted');

      // Create a source from the microphone stream
      const source = audioContext.createMediaStreamSource(stream);
      
      // Create the recorder worklet node
      const recorderNode = new AudioWorkletNode(audioContext, 'pcm-recorder-processor');
      recorderNodeRef.current = recorderNode;
      
      // Set active flag to true
      isActiveRef.current = true;
      
      // Listen for audio chunks from the worklet
      recorderNode.port.onmessage = (event) => {
        if (isActiveRef.current) {
          // Convert Float32 to PCM
          const pcm16 = new Int16Array(event.data.length);
          for (let i = 0; i < event.data.length; i++) {
            pcm16[i] = event.data[i] * 0x7fff;
          }
          convertAndSendAudio(pcm16.buffer);
        }
      };

      // Connect the microphone source to the recorder node
      source.connect(recorderNode);
      setIsRecording(true);
      console.log('Recording started successfully');

    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }, [initializeAudio, convertAndSendAudio]);

  // Function to stop recording
  const stopRecording = useCallback(() => {
    console.log('Stopping recording');
    // Set active flag to false to stop sending audio
    isActiveRef.current = false;

    if (recorderNodeRef.current) {
      recorderNodeRef.current.disconnect();
      recorderNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    setIsRecording(false);
    console.log('Recording stopped');
  }, []);
  
  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      
      audioWorkletLoaded.current = false;
    };
  }, [stopRecording]);

  return { isRecording, startRecording, stopRecording };
};
