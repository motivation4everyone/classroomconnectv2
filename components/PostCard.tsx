import React, { useState } from 'react';
// Fix: 'ReactionType' was imported as a type-only import, but it is used as a value. This change updates the import statement to import 'ReactionType' as a value, resolving the error.
import { Role, ReactionType, type Post, type DiscussionTopic, type Comment } from '../types';
import { summarizeText, suggestTopics, translateText } from '../services/geminiService';
import { UserCircleIcon, LocationMarkerIcon, BookOpenIcon, SparklesIcon, TranslateIcon, DocumentTextIcon, ChatBubbleIcon, MicrophoneIcon, PaperAirplaneIcon } from './IconComponents';
import LoadingSpinner from './LoadingSpinner';

interface PostCardProps {
  post: Post;
  onReaction: (postId: string, reaction: ReactionType) => void;
  onNewComment: (postId: string, commentText: string) => void;
  onStartLiveDiscussion: (post: Post) => void;
}

const languageOptions = [
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'ja', name: 'Japanese' },
    { code: 'zh', name: 'Chinese' },
];

const PostCard: React.FC<PostCardProps> = ({ post, onReaction, onNewComment, onStartLiveDiscussion }) => {
  const [summary, setSummary] = useState<string | null>(null);
  const [discussionTopics, setDiscussionTopics] = useState<DiscussionTopic[]>([]);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<string>('es');
  const [newComment, setNewComment] = useState('');

  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isLoadingTopics, setIsLoadingTopics] = useState(false);
  const [isLoadingTranslation, setIsLoadingTranslation] = useState(false);

  const handleSummarize = async () => {
    if (summary) {
      setSummary(null);
      return;
    }
    setIsLoadingSummary(true);
    const result = await summarizeText(post.content);
    setSummary(result);
    setIsLoadingSummary(false);
  };

  const handleSuggestTopics = async () => {
    if (discussionTopics.length > 0) {
        setDiscussionTopics([]);
        return;
    }
    setIsLoadingTopics(true);
    const result = await suggestTopics(post.content);
    setDiscussionTopics(result);
    setIsLoadingTopics(false);
  };

  const handleTranslate = async () => {
    if (translatedContent) {
        setTranslatedContent(null);
        return;
    }
    setIsLoadingTranslation(true);
    const result = await translateText(post.content, languageOptions.find(l => l.code === targetLanguage)?.name || 'Spanish');
    setTranslatedContent(result);
    setIsLoadingTranslation(false);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim()) {
      onNewComment(post.id, newComment.trim());
      setNewComment('');
    }
  };

  const reactionTypes = Object.values(ReactionType);

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden transition-all duration-300 hover:shadow-lg w-full max-w-2xl mx-auto my-4 border border-gray-200">
      {post.imageUrl && <img className="w-full h-56 object-cover" src={post.imageUrl} alt="Classroom experience" />}
      <div className="p-6">
        <div className="flex items-start justify-between">
            <div>
                <div className="flex items-center text-sm text-gray-500 mb-2">
                    <UserCircleIcon className="h-5 w-5 mr-2 text-gray-400" />
                    <p className="font-semibold text-gray-800">{post.author.name}</p>
                    <span className="mx-2">&bull;</span>
                    <BookOpenIcon className={`h-5 w-5 mr-2 ${post.author.role === Role.Teacher ? 'text-blue-500' : 'text-green-500'}`} />
                    <span>{post.author.role}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                    <LocationMarkerIcon className="h-5 w-5 mr-2 text-gray-400" />
                    <span>{post.author.location}</span>
                </div>
            </div>
            <div className="text-xs text-gray-400">{post.timestamp}</div>
        </div>

        <p className="mt-4 text-gray-700 leading-relaxed">{post.content}</p>
        
        {translatedContent && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">{translatedContent}</p>
            </div>
        )}

        <div className="mt-4 border-t pt-4">
            <div className="text-sm font-medium text-gray-600 mb-2">React</div>
            <div className="flex items-center space-x-2">
            {reactionTypes.map((reaction) => (
                <button
                key={reaction}
                onClick={() => onReaction(post.id, reaction)}
                className="flex items-center px-3 py-1 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors duration-200"
                >
                <span>{reaction}</span>
                <span className="ml-2 text-xs font-semibold text-gray-700">{post.reactions[reaction] || 0}</span>
                </button>
            ))}
            </div>
        </div>

        <div className="mt-4 border-t pt-4">
          <h4 className="text-sm font-medium text-gray-800 mb-3">Discussion ({post.comments.length})</h4>
          <div className="space-y-4">
              {post.comments.map((comment, index) => (
                  <div key={index} className="flex items-start space-x-3">
                      <UserCircleIcon className="h-8 w-8 text-gray-400 mt-1 flex-shrink-0" />
                      <div className="flex-1 bg-gray-50 rounded-lg p-3">
                          <div className="flex items-baseline justify-between">
                              <p className="text-sm font-semibold text-gray-800">{comment.author.name}</p>
                              <p className="text-xs text-gray-500">{comment.timestamp}</p>
                          </div>
                          <p className="text-sm text-gray-700 mt-1">{comment.text}</p>
                      </div>
                  </div>
              ))}
          </div>
          <form onSubmit={handleCommentSubmit} className="mt-4 flex items-center space-x-2">
              <UserCircleIcon className="h-8 w-8 text-gray-400" />
              <input 
                  type="text" 
                  value={newComment} 
                  onChange={e => setNewComment(e.target.value)} 
                  placeholder="Add a comment..." 
                  className="flex-1 border-gray-300 rounded-full shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm py-2 px-4"
              />
              <button type="submit" className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:bg-blue-300 transition-colors" disabled={!newComment.trim()}>
                  <PaperAirplaneIcon className="h-5 w-5" />
              </button>
          </form>
        </div>

      </div>
      
      <div className="bg-gray-50 p-4 border-t flex flex-wrap gap-2 justify-start items-center">
        <div className="text-sm font-medium text-gray-600 mr-2 flex items-center">
            <SparklesIcon className="h-5 w-5 mr-1 text-purple-500" />
            AI Tools:
        </div>
        <button onClick={handleSummarize} className="flex items-center text-xs px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
          {isLoadingSummary ? <LoadingSpinner size="sm" /> : <DocumentTextIcon className="h-4 w-4 mr-1"/>}
          {summary ? "Hide Summary" : "Summarize"}
        </button>
        <button onClick={handleSuggestTopics} className="flex items-center text-xs px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
          {isLoadingTopics ? <LoadingSpinner size="sm" /> : <ChatBubbleIcon className="h-4 w-4 mr-1"/>}
          {discussionTopics.length > 0 ? "Hide Topics" : "Discuss"}
        </button>
         <button onClick={() => onStartLiveDiscussion(post)} className="flex items-center text-xs px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
            <MicrophoneIcon className="h-4 w-4 mr-1"/>
            Live Discussion
        </button>
        <div className="flex items-center space-x-2">
            <button onClick={handleTranslate} className="flex items-center text-xs px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
                {isLoadingTranslation ? <LoadingSpinner size="sm" /> : <TranslateIcon className="h-4 w-4 mr-1" />}
                {translatedContent ? "Original" : "Translate"}
            </button>
            <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="text-xs p-1.5 border border-gray-300 rounded-md bg-white focus:ring-blue-500 focus:border-blue-500"
                disabled={isLoadingTranslation}
            >
                {languageOptions.map(lang => <option key={lang.code} value={lang.code}>{lang.name}</option>)}
            </select>
        </div>
      </div>
        {summary && (
            <div className="p-4 bg-yellow-50 border-t">
                <h4 className="text-sm font-semibold text-yellow-800">Summary</h4>
                <p className="text-sm text-yellow-700 mt-1">{summary}</p>
            </div>
        )}
        {discussionTopics.length > 0 && (
            <div className="p-4 bg-green-50 border-t">
                <h4 className="text-sm font-semibold text-green-800">Discussion Topics</h4>
                <ul className="mt-2 space-y-2">
                {discussionTopics.map((topic, index) => (
                    <li key={index} className="text-sm text-green-700">
                        <strong className="block">{topic.question}</strong>
                        <p className="text-xs text-green-600">{topic.description}</p>
                    </li>
                ))}
                </ul>
            </div>
        )}
    </div>
  );
};

export default PostCard;