"use client";

import { useState, ChangeEvent, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import RemarkGfm from 'remark-gfm';
import { Search, FileText, Globe, ChevronDown, ChevronUp, ExternalLink, Mic } from 'lucide-react';

// --- Types (Unchanged) ---
interface OriginalContent {
  raw_text?: string;
  tables_html?: string[];
  images_base_6_4?: string[];
}
interface Context {
  enhanced_content: string;
  original_content: OriginalContent;
}
interface Citation {
  id: string;
  page?: number;
  type: 'text' | 'web';
  content?: string;
  title?: string;
  url?: string;
}
interface PageImage {
  page: number;
  image: string;
}
interface Message {
  sender: 'user' | 'bot';
  text: string;
  contexts?: Context[];
  citations?: Citation[];
  pageImages?: PageImage[];
}

export default function ChatPage() {
  // --- State and Refs (Unchanged) ---
  const [file, setFile] = useState<File | null>(null);
  const [query, setQuery] = useState<string>('');
  const [sessionId, setSessionId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([
    { sender: 'bot', text: 'Welcome! Upload a PDF and/or enable Web Search to get started.' }
  ]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isWebSearchEnabled, setIsWebSearchEnabled] = useState<boolean>(false);
  const [expandedCitations, setExpandedCitations] = useState<Set<number>>(new Set());
  const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const isRecordingRef = useRef<boolean>(isRecording);

  // --- Effects and Callbacks ---
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // --- MODIFICATION 1: Update ref immediately in start/stop ---
  const startRecording = () => {
    if (recognitionRef.current) {
      isRecordingRef.current = true; // Update ref immediately
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };
  
  const stopRecording = () => {
    if (recognitionRef.current) {
      isRecordingRef.current = false; // Update ref immediately
      setIsRecording(false);
      recognitionRef.current.stop();
    }
  };

  // --- MODIFICATION 2: Removed useEffect syncing state to ref ---
  // useEffect(() => { isRecordingRef.current = isRecording; }, [isRecording]); // <-- This line is GONE

  // --- MODIFICATION 3: Removed stopRecording() call and deps ---
  const handleQuerySubmit = useCallback(async (queryOverride?: string) => {
    // if (isRecording) stopRecording(); // <-- This line is GONE

    const currentQuery = queryOverride || query;
    if (!currentQuery.trim()) return;

    setIsProcessing(true);
    setMessages(prev => [...prev, { sender: 'user', text: currentQuery }]);
    setQuery('');

    try {
      const response = await fetch('http://localhost:8000/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: currentQuery,
          session_id: sessionId,
          is_web_search_enabled: isWebSearchEnabled
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Query failed');

      setMessages(prev => [...prev, {
        sender: 'bot',
        text: data.answer,
        citations: data.citations || [],
        pageImages: data.page_images || []
      }]);
    } catch (error) {
      console.error('Query error:', error);
      setMessages(prev => [...prev, {
        sender: 'bot',
        text: `Error getting answer: ${error instanceof Error ? error.message : String(error)}`
      }]);
    } finally {
      setIsProcessing(false);
    }
  }, [query, sessionId, isWebSearchEnabled]); // <-- Cleaned up dependency array

  useEffect(() => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      const recognition = recognitionRef.current;
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
        }
        if (finalTranscript) handleQuerySubmit(finalTranscript.trim());
      };

      recognition.onerror = (event: any) => console.error("Speech recognition error:", event.error);
      recognition.onend = () => {
        // This check now works correctly thanks to MOD 1
        if (isRecordingRef.current) recognition.start();
      };
    }
  }, [handleQuerySubmit]); // Unchanged dep

  // --- All other functions are unchanged ---
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      alert('Please select a PDF file first.');
      return;
    }

    setIsUploading(true);
    setMessages(prev => [...prev, { sender: 'bot', text: `Processing ${file.name}...` }]);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:8000/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Upload failed');

      setSessionId(data.session_id);
      setMessages(prev => [...prev, {
        sender: 'bot',
        text: `✅ ${data.message}\n\nYou can now ask questions about this document. Enable "Web Search" to also search the web.`
      }]);
    } catch (error) {
      console.error('Upload error:', error);
      setMessages(prev => [...prev, {
        sender: 'bot',
        text: `Error processing document: ${error instanceof Error ? error.message : String(error)}`
      }]);
    } finally {
      setIsUploading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleQuerySubmit();
    }
  };

  const toggleCitations = (index: number) => {
    setExpandedCitations(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) newSet.delete(index);
      else newSet.add(index);
      return newSet;
    });
  };

  const togglePageImages = (index: number) => {
    setExpandedPages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) newSet.delete(index);
      else newSet.add(index);
      return newSet;
    });
  };

  // --- JSX (Unchanged) ---
  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      
      {/* --- Sidebar (Unchanged) --- */}
      <aside className="w-80 flex-shrink-0 bg-white border-r border-gray-200 p-4 flex flex-col shadow-lg">
        {/* Header/Title */}
        <div className="flex items-center gap-3 pb-4 border-b border-gray-200">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Search className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Multi-Modal RAG</h1>
            <p className="text-xs text-gray-500">Document Q&A + Web Search</p>
          </div>
        </div>

        {/* File Uploader */}
        <div className="py-4 space-y-2">
          <label className="text-sm font-medium text-gray-700">Upload Document</label>
          <div className="flex-1 relative">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-600
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100
                cursor-pointer border border-gray-300 rounded-lg p-2"
              disabled={isUploading}
            />
          </div>
          <button
            onClick={handleUpload}
            disabled={isUploading || !file}
            className="w-full px-6 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg font-semibold shadow-sm hover:from-blue-600 hover:to-blue-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4" />
            {isUploading ? 'Processing...' : 'Upload PDF'}
          </button>
        </div>

        {/* Web Search Toggle */}
        <div className="py-4 border-t border-gray-200">
          <label htmlFor="web-search-toggle" className="flex items-center justify-between cursor-pointer select-none">
            <span className="text-sm font-medium text-gray-700">Web Search</span>
            <div className="relative">
              <input
                type="checkbox"
                id="web-search-toggle"
                className="sr-only"
                checked={isWebSearchEnabled}
                onChange={() => setIsWebSearchEnabled(!isWebSearchEnabled)}
                disabled={isProcessing || isUploading}
              />
              <div className={`block w-12 h-6 rounded-full transition-colors ${isWebSearchEnabled ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isWebSearchEnabled ? 'translate-x-6' : ''}`}></div>
            </div>
          </label>
        </div>
        
        {/* Status Indicators (Unchanged) */}
        <div className="mt-auto space-y-2 text-xs text-gray-500">
          {sessionId ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg">
              <FileText className="w-4 h-4 text-green-600" />
              <span className="text-xs font-medium text-green-700">Document Loaded</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 border border-gray-200 rounded-lg">
              <FileText className="w-4 h-4 text-gray-500" />
              <span className="text-xs font-medium text-gray-600">No Document Uploaded</span>
            </div>
          )}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${isWebSearchEnabled ? 'bg-green-50 border-green-200' : 'bg-gray-100 border-gray-200'}`}>
            <Globe className={`w-4 h-4 ${isWebSearchEnabled ? 'text-green-600' : 'text-gray-500'}`} />
            <span className={`text-xs font-medium ${isWebSearchEnabled ? 'text-green-700' : 'text-gray-600'}`}>
              {isWebSearchEnabled ? 'Web Search ON' : 'Web Search OFF'}
            </span>
          </div>
        </div>
      </aside>

      {/* --- Main Content Area (Unchanged) --- */}
      <div className="flex-1 flex flex-col bg-gray-50">
        
        {/* Message Display Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-4xl mx-auto space-y-4">
            {messages.map((msg, index) => {
              const hasDocCitations = msg.citations?.some(c => c.type === 'text') ?? false;
              const hasWebCitations = msg.citations?.some(c => c.type === 'web') ?? false;
              let citationTitle = "Sources";
              let CitationIcon = Search;
              const citationCount = msg.citations?.length || 0;

              if (hasDocCitations && hasWebCitations) {
                citationTitle = `Sources (${citationCount} total)`;
              } else if (hasDocCitations) {
                citationTitle = `${citationCount} Document Citation${citationCount > 1 ? 's' : ''}`;
                CitationIcon = FileText;
              } else if (hasWebCitations) {
                citationTitle = `${citationCount} Web Source${citationCount > 1 ? 's' : ''}`;
                CitationIcon = Globe;
              }

              return (
                <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-3xl ${msg.sender === 'user' ? 'w-auto' : 'w-full'}`}>
                    <div
                      className={`p-4 rounded-2xl shadow-sm ${
                        msg.sender === 'user'
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white ml-auto'
                          : 'bg-white text-gray-800 border border-gray-200'
                      }`}
                    >
                      {/* Use ReactMarkdown for bot, plain text for user */}
                      <div className={msg.sender === 'user' ? '' : 'prose prose-sm max-w-none'}>
                        {msg.sender === 'user' ? (
                          msg.text
                        ) : (
                          <ReactMarkdown remarkPlugins={[RemarkGfm]}>
                            {msg.text}
                          </ReactMarkdown>
                        )}
                      </div>


                      {/* Citations Section (Unchanged) */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <button
                            onClick={() => toggleCitations(index)}
                            className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                          >
                            <CitationIcon className="w-4 h-4" />
                            <span>{citationTitle}</span>
                            {expandedCitations.has(index) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          {expandedCitations.has(index) && (
                            <div className="mt-3 space-y-2">
                              {msg.citations.map((citation) => (
                                <div key={citation.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                  {citation.type === 'web' ? (
                                    <div>
                                      <div className="flex items-start justify-between gap-2 mb-2">
                                        <h4 className="font-semibold text-sm text-gray-900 flex-1">{citation.title}</h4>
                                        {citation.url && (
                                          <a href={citation.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs">
                                            <ExternalLink className="w-3 h-3" /> Visit
                                          </a>
                                        )}
                                      </div>
                                      <p className="text-xs text-gray-600">{citation.content}</p>
                                      {citation.url && <p className="text-xs text-gray-400 mt-1 truncate">{citation.url}</p>}
                                    </div>
                                  ) : (
                                    <div>
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                                          Page {citation.page || 'N/A'}
                                        </span>
                                      </div>
                                      <p className="text-xs text-gray-600 italic">{citation.content}</p>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Page Images Section (Unchanged) */}
                      {msg.pageImages && msg.pageImages.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <button
                            onClick={() => togglePageImages(index)}
                            className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                          >
                            <FileText className="w-4 h-4" />
                            <span>{msg.pageImages.length} Referenced Page{msg.pageImages.length > 1 ? 's' : ''}</span>
                            {expandedPages.has(index) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          {expandedPages.has(index) && (
                            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                              {msg.pageImages.map((pageImg) => (
                                <div key={pageImg.page} className="border border-gray-200 rounded-lg overflow-hidden bg-white">
                                  <div className="px-3 py-2 bg-gray-50 border-b border-gray-200">
                                    <span className="text-xs font-medium text-gray-700">Page {pageImg.page}</span>
                                  </div>
                                  <img src={`data:image/png;base64,${pageImg.image}`} alt={`Page ${pageImg.page}`} className="w-full h-auto" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}

            {/* Loading Indicator (Unchanged) */}
            {isProcessing && (
              <div className="flex justify-start">
                <div className="p-4 rounded-2xl bg-white text-gray-500 shadow-sm border border-gray-200 flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  <span className="ml-2">Thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area (Footer) (Unchanged) */}
        <footer className="bg-white border-t border-gray-200 px-4 py-3 shadow-lg">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isProcessing || isUploading}
                className={`p-2.5 rounded-lg font-semibold shadow-sm transition-all duration-200 flex items-center justify-center ${
                    isRecording
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bg-white text-gray-700 border-2 border-gray-300 hover:bg-gray-100'
                  }
                  disabled:bg-gray-300 disabled:text-gray-500 disabled:border-gray-300 disabled:cursor-not-allowed
                `}
              >
                <Mic className="w-5 h-5" />
              </button>

              <div className="flex-1 relative">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask about your document or any general question..."
                  className="w-full border-2 border-gray-300 rounded-lg pl-4 pr-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                  disabled={isProcessing || isUploading}
                />
              </div>
              <button
                onClick={() => handleQuerySubmit()}
                disabled={isProcessing || isUploading || !query.trim()}
                className="px-5 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold shadow-sm hover:from-green-600 hover:to-green-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                Send
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}