import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Send,
  Shuffle,
  HelpCircle,
  Volume2,
  VolumeX
} from 'lucide-react';
import runChat from '../config/gemini';

// -----------------------------
// FORMAT RECIPE FUNCTION
// -----------------------------
function formatRecipe(rawText) {
  if (!rawText) return "";

  let text = rawText;

  text = text.replace(/---+/g, '');      // remove ---
  text = text.replace(/###\s*/g, '');    // remove ###
  text = text.replace(/\*\*(.*?)\*\*/g, `<span class="font-bold">$1</span>`); // bold
  text = text.replace(/^\*\s+(.*)$/gm, `<li class="ml-5 list-disc">$1</li>`); // bullet
  text = text.replace(/\n/g, "<br/>");   // line breaks

  return text.trim();
}

const VoiceCookingAssistant = () => {
  const [input, setInput] = useState('');
  const [recipe, setRecipe] = useState('');
  const [htmlRecipe, setHtmlRecipe] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // NEW — SELECTED VOICE (English or Hindi)
  const [voiceLang, setVoiceLang] = useState("hi-IN");

  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const cancelSpeechRef = useRef(false);

  // Load TTS Voices
  useEffect(() => {
    const loadVoices = () => {
      window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  // Speech Recognition Setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        setInput(event.results[0][0].transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
        setError('Voice input error. Please try again.');
      };

      recognitionRef.current.onend = () => setIsListening(false);
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      cancelSpeechRef.current = true;
      synthRef.current.cancel();
    };
  }, []);

  // Start Voice Input
  const startListening = () => {
    if (!recognitionRef.current)
      return setError('Voice recognition not supported.');
    setError('');
    setIsListening(true);
    recognitionRef.current.start();
  };

  // Stop Voice Input
  const stopListening = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setIsListening(false);
  };

  // -------- TTS with Chunking + Language Selector ----------
  const speakText = (text) => {
    if (!text) return;

    synthRef.current.cancel();
    cancelSpeechRef.current = false;

    const clean = text.replace(/[*_`]/g, "").trim();

    const chunks = [];
    for (let i = 0; i < clean.length; i += 200) {
      chunks.push(clean.substring(i, i + 200));
    }

    let idx = 0;
    setIsSpeaking(true);

    const speakChunk = () => {
      if (cancelSpeechRef.current) return setIsSpeaking(false);
      if (idx >= chunks.length) return setIsSpeaking(false);

      const voices = window.speechSynthesis.getVoices();

      // NEW — FIND VOICE BY SELECTED LANGUAGE
      const voiceToUse = voices.find(v => v.lang.includes(voiceLang));

      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      if (voiceToUse) utter.voice = voiceToUse;

      utter.lang = voiceLang;
      utter.rate = voiceLang === "hi-IN" ? 0.9 : 1.0;

      utter.onend = () => {
        if (!cancelSpeechRef.current) {
          idx++;
          speakChunk();
        }
      };

      synthRef.current.speak(utter);
    };

    speakChunk();
  };

  const stopSpeaking = () => {
    cancelSpeechRef.current = true;
    synthRef.current.cancel();
    setIsSpeaking(false);
  };

  // ------------ Fetch Recipe -------------
  const fetchRecipe = async (food) => {
    setIsLoading(true);
    setRecipe('');
    setHtmlRecipe('');
    setError('');

    try {
      const prompt = `
Give me a detailed recipe for ${food} in English. 
Include clear sections:
**Ingredients**
* item

**Instructions**
1. Step...

Do NOT include Hindi. Remove all "---" and "###".
      `;

      const raw = await runChat(prompt);
      const formatted = formatRecipe(raw);

      setRecipe(raw);
      setHtmlRecipe(formatted);
    } catch {
      setError('Error fetching recipe. Try again.');
    }

    setIsLoading(false);
  };

  const handleSubmit = () => {
    if (input.trim()) fetchRecipe(input.trim());
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-70 to-white p-6">
      <div className="max-w-4xl mx-auto">

        {/* HEADER */}
        <div className="bg-white shadow-md rounded-2xl p-6 mb-6 border border-orange-100">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-orange-600 leading-tight">Voice-Controlled Cooking Assistant</h1>
              <p className="text-gray-600 text-sm mt-1">Your AI-powered recipe companion</p>
            </div>
            <div className="text-right">
              <span className="inline-block text-xs text-gray-500 bg-orange-50 px-3 py-1 rounded-full border border-orange-100">v1</span>
            </div>
          </div>
        </div>

        {/* VOICE LANGUAGE SELECTOR */}
        <div className="bg-white shadow-sm rounded-2xl p-4 mb-4 border border-gray-100 flex items-center justify-between">
          <label className="font-semibold text-gray-700">Voice Language:</label>

          <select
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value)}
            className="ml-3 px-3 py-2 border rounded-lg bg-white transition-shadow focus:outline-none focus:ring-2 focus:ring-orange-200 cursor-pointer"
            aria-label="Select voice language"
          >
            <option value="hi-IN">Hindi Voice</option>
            <option value="en-US">English Voice</option>
          </select>
        </div>

        {/* RECIPE BOX */}
        <div className="bg-white shadow-lg rounded-2xl p-8 mb-6 min-h-[350px] border border-gray-100">
          {isLoading ? (
            <div className="flex flex-col items-center">
              <div className="animate-spin h-16 w-16 border-4 border-orange-500 border-t-transparent rounded-full" />
              <p className="mt-3 text-gray-600">Generating recipe...</p>
            </div>
          ) : htmlRecipe ? (
            <>
              <div className="flex justify-between mb-4 items-center">
                <h2 className="text-xl font-bold text-gray-800">Recipe</h2>

                <button
                  onClick={isSpeaking ? stopSpeaking : () => speakText(recipe)}
                  className={`px-4 py-2 bg-orange-500 text-white rounded-lg flex items-center gap-2 shadow-sm transition transform hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-orange-200 cursor-pointer`}
                >
                  {isSpeaking ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  <span className="font-medium text-sm">{isSpeaking ? "Stop" : "Speak"}</span>
                </button>
              </div>

              <div
                className="prose max-w-none leading-relaxed text-gray-700"
                style={{ wordBreak: 'break-word' }}
                dangerouslySetInnerHTML={{ __html: htmlRecipe }}
              />
            </>
          ) : (
            <p className="text-center text-gray-600">Say or type a dish name to begin.</p>
          )}
        </div>

        {/* VOICE INPUT BUTTON */}
        <button
          onClick={isListening ? stopListening : startListening}
          className={`w-full py-4 text-white rounded-xl mb-4 flex items-center justify-center gap-2 transition-shadow border border-transparent ${
            isListening ? "bg-red-500 shadow-inner animate-pulse" : "bg-orange-500 hover:bg-orange-600 shadow-md"
          } focus:outline-none focus:ring-2 focus:ring-orange-200 cursor-pointer`}
        >
          <Mic size={24} />
          <span className="font-semibold">{isListening ? "Listening..." : "Start Voice Input"}</span>
        </button>

        {/* INPUT BOX */}
        <div className="bg-white shadow-sm rounded-2xl p-4 mb-6 border border-gray-100">
          <div className="flex gap-3 items-center">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSubmit()}
              placeholder="Type a dish name..."
              className="flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-100"
            />

            <button
              onClick={handleSubmit}
              className="bg-orange-500 text-white p-3 rounded-lg shadow-sm hover:bg-orange-600 transition transform hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-orange-200 cursor-pointer"
              aria-label="Send"
            >
              <Send size={20} />
            </button>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="bg-white shadow-sm rounded-2xl p-6 border border-gray-100">
          <h3 className="font-bold text-gray-800 mb-3">Quick Actions</h3>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <button
              onClick={() => {
                const items = ["Biryani", "Pasta", "Paneer Tikka", "Momos"];
                const dish = items[Math.floor(Math.random() * items.length)];
                setInput(dish);
                fetchRecipe(dish);
              }}
              className="border-2 border-orange-500 text-orange-500 py-3 rounded-lg hover:bg-orange-50 transition-shadow shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-100 cursor-pointer"
            >
              Random Recipe
            </button>

            <button
              onClick={() =>
                setHtmlRecipe(
                  formatRecipe(
                    "**How to use:**\n* Speak a dish name\n* Or type manually\n* Example: Pasta, Biryani"
                  )
                )
              }
              className="border-2 border-orange-500 text-orange-500 py-3 rounded-lg hover:bg-orange-50 transition-shadow shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-100 cursor-pointer flex items-center justify-center gap-2"
            >
              <HelpCircle size={16} />
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceCookingAssistant;
