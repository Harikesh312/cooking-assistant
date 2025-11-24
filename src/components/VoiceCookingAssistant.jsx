import React, { useState, useEffect, useRef } from 'react';
import { Mic, Send, Shuffle, List, Carrot, BookOpen, Clock, HelpCircle, Volume2, VolumeX } from 'lucide-react';
import runChat from '../config/gemini';

const VoiceCookingAssistant = () => {
  const [input, setInput] = useState('');
  const [recipe, setRecipe] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // Initialize Speech Recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        setError('Voice input error. Please try again.');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      synthRef.current.cancel();
    };
  }, []);

  // Start Voice Input
  const startListening = () => {
    if (recognitionRef.current) {
      setError('');
      setIsListening(true);
      recognitionRef.current.start();
    } else {
      setError('Voice recognition not supported in your browser.');
    }
  };

  // Stop Voice Input
  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  // Text to Speech (Hindi voice)
  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      synthRef.current.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'hi-IN';
      utterance.rate = 0.9;
      utterance.pitch = 1;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      synthRef.current.speak(utterance);
    }
  };

  // Stop Speaking
  const stopSpeaking = () => {
    synthRef.current.cancel();
    setIsSpeaking(false);
  };

  // Fetch Recipe from Gemini API (Hinglish text response)
  const fetchRecipe = async (foodName) => {
    setIsLoading(true);
    setError('');
    setRecipe('');

    try {
      const prompt = `Give me a detailed recipe for ${foodName} in Hinglish (Hindi words written in English). Include:

1. Ingredients (Samagri) with measurements
2. Step by step cooking instructions (Banane ki vidhi)
3. Cooking time (Kitna time lagega)
4. Tips (Helpful tips)

Write everything in Hinglish style - mix of Hindi and English words but written in English script. Make it conversational and easy to understand.

Example style: "Sabse pehle ek pan mein oil garam karein. Phir usme onions dal kar golden brown hone tak fry karein..."`;

      const response = await runChat(prompt);
      setRecipe(response);
      
      // Speak the recipe in Hindi
      const introText = `${foodName} ki recipe taiyar hai. Main aapko batati hun.`;
      speakText(introText + ' ' + response);
      
    } catch (err) {
      console.error('Error fetching recipe:', err);
      setError('Recipe fetch karne mein problem hui. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Submit
  const handleSubmit = () => {
    if (input.trim()) {
      fetchRecipe(input.trim());
    }
  };

  // Handle Quick Actions
  const handleQuickAction = (action) => {
    switch (action) {
      case 'random':
        const randomDishes = ['Biryani', 'Paneer Tikka', 'Chole Bhature', 'Dal Makhani', 'Palak Paneer', 'Butter Chicken', 'Aloo Paratha'];
        const randomDish = randomDishes[Math.floor(Math.random() * randomDishes.length)];
        setInput(randomDish);
        fetchRecipe(randomDish);
        break;
      case 'help':
        const helpText = 'You can say or type any food name. For example: Biryani, Paneer Tikka, Dal Makhani, Pasta, Pizza, etc.';
        setRecipe(helpText);
        speakText('Aap koi bhi khana bol sakte hain ya likh sakte hain. Jaise: Biryani, Paneer Tikka, Dal Makhani, Pasta, Pizza, wagera wagera.');
        break;
      default:
        break;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-orange-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-orange-500 text-3xl">🍴</div>
              <div>
                <h1 className="text-2xl font-bold text-orange-600">Voice-Controlled Cooking Assistant</h1>
                <p className="text-gray-600 text-sm">Your AI-powered recipe companion</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isLoading ? 'bg-yellow-500' : recipe ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-sm text-gray-600">{isLoading ? 'Processing' : recipe ? 'Connected' : 'Disconnected'}</span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6 min-h-[400px]">
          <div className="flex flex-col items-center justify-center h-full">
            {!recipe && !isLoading && (
              <>
                <div className="text-orange-500 text-6xl mb-4">🤖</div>
                <p className="text-gray-600 text-center">
                  Welcome! Say "help" or click Help to see available commands.
                </p>
              </>
            )}

            {isLoading && (
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-orange-500 border-t-transparent mb-4"></div>
                <p className="text-gray-600">Generating your recipe...</p>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 w-full">
                <p className="text-red-600">{error}</p>
              </div>
            )}

            {recipe && !isLoading && (
              <div className="w-full">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold text-gray-800">Recipe:</h2>
                  <button
                    onClick={isSpeaking ? stopSpeaking : () => speakText(recipe)}
                    className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                  >
                    {isSpeaking ? <VolumeX size={20} /> : <Volume2 size={20} />}
                    {isSpeaking ? 'Stop' : 'Speak'}
                  </button>
                </div>
                <div className="prose max-w-none">
                  <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                    {recipe}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Voice Input Button */}
        <button
          onClick={isListening ? stopListening : startListening}
          className={`w-full py-4 rounded-xl font-semibold text-white mb-4 transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2 ${
            isListening 
              ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
              : 'bg-orange-500 hover:bg-orange-600'
          }`}
        >
          <Mic size={24} />
          {isListening ? 'Listening... (Click to stop)' : 'Start Voice Input'}
        </button>

        {/* Input Area */}
        <div className="bg-white rounded-2xl shadow-lg p-4 mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
              placeholder="Type your command here..."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <button
              onClick={handleSubmit}
              disabled={!input.trim() || isLoading}
              className="bg-orange-500 text-white p-3 rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={24} />
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="font-bold text-gray-800 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <button
              onClick={() => handleQuickAction('random')}
              className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 transition-colors"
            >
              <Shuffle size={20} />
              Random Recipe
            </button>
            <button className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 transition-colors">
              <List size={20} />
              Categories
            </button>
            <button className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 transition-colors">
              <Carrot size={20} />
              Ingredients
            </button>
            <button className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 transition-colors">
              <BookOpen size={20} />
              Instructions
            </button>
            <button className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 transition-colors">
              <Clock size={20} />
              Set Timer
            </button>
            <button
              onClick={() => handleQuickAction('help')}
              className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 transition-colors"
            >
              <HelpCircle size={20} />
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceCookingAssistant;