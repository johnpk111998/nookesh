
import React, { useState } from 'react';
import type { Class } from '../types';
import { getStudySuggestion } from '../services/geminiService';
import { Sparkles, Loader2, AlertTriangle } from 'lucide-react';

interface AiSuggestionProps {
  classes: Class[];
}

const AiSuggestion: React.FC<AiSuggestionProps> = ({ classes }) => {
  const [suggestion, setSuggestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGetSuggestion = async () => {
    setIsLoading(true);
    setError('');
    setSuggestion('');
    try {
      const today = new Date().toLocaleString('en-US', { weekday: 'long' });
      const todayClasses = classes.filter(c => c.day === today);

      if (todayClasses.length === 0) {
        setSuggestion("You have no classes today! It's a great day to catch up on assignments or relax.");
        setIsLoading(false);
        return;
      }
      
      const result = await getStudySuggestion(todayClasses);
      setSuggestion(result);
    } catch (err) {
      console.error(err);
      // Fix: Updated error message to not mention API keys, as per @google/genai guidelines.
      setError('Could not get suggestion. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={handleGetSuggestion}
        disabled={isLoading}
        className="flex items-center space-x-2 px-4 py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-semibold text-sm transition disabled:bg-gray-300 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Sparkles size={18} />
        )}
        <span>AI Suggestion</span>
      </button>

      {(suggestion || error) && (
        <div className="absolute top-full right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-lg shadow-xl p-4 z-20 border dark:border-gray-700">
          {error ? (
             <div className="flex items-start space-x-2 text-red-600 dark:text-red-400">
                <AlertTriangle size={20} />
                <p className="text-sm">{error}</p>
             </div>
          ) : (
            <p className="text-sm text-gray-700 dark:text-gray-200">{suggestion}</p>
          )}
           <button onClick={() => {setSuggestion(''); setError('')}} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 mt-2">Close</button>
        </div>
      )}
    </div>
  );
};

export default AiSuggestion;