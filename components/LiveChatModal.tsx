import React, { useEffect, useState, useRef } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { XIcon, MicrophoneIcon, UserCircleIcon } from './IconComponents';
import type { Post } from '../types';
import LoadingSpinner from './LoadingSpinner';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error' | 'closed';

interface TranscriptEntry {
  speaker: 'You' | 'AI';
  text: string;
}

interface LiveChatModalProps {
  post: Post;
  onClose: () => void;
}

const LiveChatModal: React.FC<LiveChatModalProps> = ({ post, onClose }) => {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [currentOutput, setCurrentOutput] = useState('');

  const currentInputRef = useRef('');
  const currentOutputRef = useRef('');
  const chatLogRef = useRef<HTMLDivElement>(null);

  const sessionRef = useRef<LiveSession | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [transcript, currentInput, currentOutput]);

  useEffect(() => {
    let isMounted = true;
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    
    const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
            onopen: async () => {
                if (!isMounted) return;
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                    outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
                    
                    const source = inputAudioContextRef.current.createMediaStreamSource(stream);
                    mediaStreamSourceRef.current = source;

                    const scriptProcessor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                    scriptProcessorRef.current = scriptProcessor;

                    scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                        const pcmBlob = createBlob(inputData);
                        sessionPromise.then((session) => {
                            session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(inputAudioContextRef.current.destination);
                    setStatus('connected');
                } catch (err) {
                     console.error("Microphone access denied:", err);
                     setError("Microphone access is required for live chat.");
                     setStatus('error');
                }
            },
            onmessage: async (message: LiveServerMessage) => {
                if (!isMounted) return;

                const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
                if (base64EncodedAudioString && outputAudioContextRef.current) {
                    const outputCtx = outputAudioContextRef.current;
                    nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                    const audioBuffer = await decodeAudioData(decode(base64EncodedAudioString), outputCtx, 24000, 1);
                    const source = outputCtx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputCtx.destination);
                    
                    source.addEventListener('ended', () => {
                        audioSourcesRef.current.delete(source);
                    });
                    
                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += audioBuffer.duration;
                    audioSourcesRef.current.add(source);
                }
                const interrupted = message.serverContent?.interrupted;
                if (interrupted) {
                    for (const source of audioSourcesRef.current.values()) {
                      source.stop();
                    }
                    audioSourcesRef.current.clear();
                    nextStartTimeRef.current = 0;
                }
                
                if (message.serverContent?.inputTranscription) {
                  const text = message.serverContent.inputTranscription.text;
                  currentInputRef.current += text;
                  if (isMounted) setCurrentInput(currentInputRef.current);
                }
                if (message.serverContent?.outputTranscription) {
                  const text = message.serverContent.outputTranscription.text;
                  currentOutputRef.current += text;
                  if (isMounted) setCurrentOutput(currentOutputRef.current);
                }

                if (message.serverContent?.turnComplete) {
                    setTranscript(prev => {
                      const newTranscript = [...prev];
                      if (currentInputRef.current.trim()) {
                        newTranscript.push({ speaker: 'You', text: currentInputRef.current.trim() });
                      }
                      if (currentOutputRef.current.trim()) {
                        newTranscript.push({ speaker: 'AI', text: currentOutputRef.current.trim() });
                      }
                      return newTranscript;
                    });
                    
                    currentInputRef.current = '';
                    currentOutputRef.current = '';
                    setCurrentInput('');
                    setCurrentOutput('');
                }
            },
            onerror: (e: ErrorEvent) => {
                if (!isMounted) return;
                console.error('Live session error:', e);
                setError('A connection error occurred.');
                setStatus('error');
            },
            onclose: () => {
                if (!isMounted) return;
                setStatus('closed');
            },
        },
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
            systemInstruction: `You are an AI discussion facilitator. A user wants to talk about a classroom experience post. Your goal is to foster a thoughtful conversation. Start by greeting them and asking an open-ended question about the post. Here is the post content: "${post.content}"`,
            inputAudioTranscription: {},
            outputAudioTranscription: {},
        },
    });

    sessionPromise.then(session => {
        if (isMounted) {
            sessionRef.current = session;
        } else {
            session.close();
        }
    }).catch(err => {
        if (isMounted) {
            console.error("Failed to connect live session", err);
            setError("Failed to connect to the live chat service.");
            setStatus('error');
        }
    });

    return () => {
      isMounted = false;
      if (sessionRef.current) {
        sessionRef.current.close();
      }
      if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
      }
      if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current.mediaStream.getTracks().forEach(track => track.stop());
      }
       if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
        inputAudioContextRef.current.close();
      }
      if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
        outputAudioContextRef.current.close();
      }
      for (const source of audioSourcesRef.current.values()) {
        source.stop();
      }
      audioSourcesRef.current.clear();
    };
  }, [post.content]);
  
  const handleClose = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
    }
    onClose();
  };
  
  const StatusIndicator = () => {
    switch (status) {
      case 'connecting':
        return <div className="flex items-center space-x-2"><LoadingSpinner size="sm"/><span>Connecting...</span></div>;
      case 'connected':
        return <div className="flex items-center space-x-2"><span className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></span><span>Connected</span></div>;
      case 'error':
        return <div className="flex items-center space-x-2"><span className="h-3 w-3 bg-red-500 rounded-full"></span><span className="text-red-600">{error || 'An error occurred'}</span></div>;
      case 'closed':
        return <div className="flex items-center space-x-2"><span className="h-3 w-3 bg-gray-400 rounded-full"></span><span>Disconnected</span></div>;
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">
        <div className="p-4 border-b flex justify-between items-center flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-800 flex items-center"><MicrophoneIcon className="h-5 w-5 mr-2"/>Live Discussion</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <XIcon className="h-6 w-6" />
          </button>
        </div>
        
        <div className="p-4 flex-shrink-0 border-b bg-gray-50">
           <p className="text-sm text-gray-600">Discussing: <span className="font-medium text-gray-800">{post.author.name}'s post</span></p>
        </div>

        <div ref={chatLogRef} className="flex-1 p-6 space-y-4 overflow-y-auto">
            {transcript.map((entry, index) => (
              <div key={index} className={`flex items-start gap-3 ${entry.speaker === 'You' ? 'flex-row-reverse' : ''}`}>
                {entry.speaker === 'AI' && <div className="h-8 w-8 rounded-full bg-blue-500 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">AI</div>}
                <div className={`p-3 rounded-lg max-w-xs lg:max-w-md ${entry.speaker === 'You' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
                  <p className="text-sm">{entry.text}</p>
                </div>
                 {entry.speaker === 'You' && <UserCircleIcon className="h-8 w-8 text-gray-400 flex-shrink-0" />}
              </div>
            ))}
            {currentInput && (
              <div className="flex items-start gap-3 flex-row-reverse opacity-70">
                <div className="p-3 rounded-lg max-w-xs lg:max-w-md bg-blue-600 text-white">
                  <p className="text-sm italic">{currentInput}</p>
                </div>
                <UserCircleIcon className="h-8 w-8 text-gray-400 flex-shrink-0" />
              </div>
            )}
            {currentOutput && (
              <div className="flex items-start gap-3 opacity-70">
                <div className="h-8 w-8 rounded-full bg-blue-500 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">AI</div>
                <div className="p-3 rounded-lg max-w-xs lg:max-w-md bg-gray-100 text-gray-800">
                  <p className="text-sm italic">{currentOutput}</p>
                </div>
              </div>
            )}
        </div>

        <div className="p-4 border-t flex-shrink-0 bg-gray-50 flex justify-between items-center">
             <div className="text-sm font-medium text-gray-700">
                <StatusIndicator />
            </div>
            <button
                onClick={handleClose}
                className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700"
            >
                End Discussion
            </button>
        </div>
      </div>
    </div>
  );
};

// Audio helper functions
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

export default LiveChatModal;