import React, { useState, useCallback, useEffect } from 'react';
import PostCard from './components/PostCard';
import PostForm from './components/PostForm';
import LoginScreen from './components/LoginScreen';
import LiveChatModal from './components/LiveChatModal';
import type { Post, ReactionType, User, Comment } from './types';
import { Role } from './types';
import { PlusIcon, SparklesIcon, UserCircleIcon, LogoutIcon } from './components/IconComponents';
import { generateImageForPost } from './services/geminiService';

const initialPosts: Post[] = [
  {
    id: '1',
    author: { name: 'Maria Garcia', role: Role.Teacher, location: 'Madrid, Spain' },
    content: 'Today my students completed their solar system models! We used recycled materials to build planets, and the creativity was out of this world. It was amazing to see them collaborate and teach each other about astronomy.',
    imageUrl: 'https://picsum.photos/seed/classroom1/800/450',
    timestamp: '2 hours ago',
    reactions: { '👍': 12, '❤️': 8, '💡': 5, '🎉': 10 },
    comments: [
      { author: { name: 'Kenji Tanaka', role: Role.Student, location: 'Kyoto, Japan' }, text: 'That sounds so fun! What materials did you use?', timestamp: '1 hour ago' },
      { author: { name: 'Maria Garcia', role: Role.Teacher, location: 'Madrid, Spain' }, text: 'Mostly cardboard, paper mache, and lots of paint!', timestamp: '45 mins ago' }
    ],
  },
  {
    id: '2',
    author: { name: 'Kenji Tanaka', role: Role.Student, location: 'Kyoto, Japan' },
    content: 'We had a cultural exchange day and learned how to write our names in different languages. I learned some German and Spanish. It\'s cool to see how letters can be so different but still mean the same thing.',
    imageUrl: 'https://picsum.photos/seed/classroom2/800/450',
    timestamp: '5 hours ago',
    reactions: { '👍': 25, '❤️': 15, '💡': 3 },
    comments: [],
  },
];

const App: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [liveChatPost, setLiveChatPost] = useState<Post | null>(null);

  useEffect(() => {
    if (currentUser) {
      setPosts(initialPosts);
    }
  }, [currentUser]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setPosts([]);
  };

  const handleReaction = useCallback((postId: string, reaction: ReactionType) => {
    setPosts(prevPosts =>
      prevPosts.map(post => {
        if (post.id === postId) {
          const newReactions = { ...post.reactions };
          newReactions[reaction] = (newReactions[reaction] || 0) + 1;
          return { ...post, reactions: newReactions };
        }
        return post;
      })
    );
  }, []);

  const handleNewComment = useCallback((postId: string, commentText: string) => {
    if (!currentUser) return;

    const newComment: Comment = {
      author: currentUser,
      text: commentText,
      timestamp: 'Just now',
    };

    setPosts(prevPosts =>
      prevPosts.map(post => {
        if (post.id === postId) {
          return { ...post, comments: [...post.comments, newComment] };
        }
        return post;
      })
    );
  }, [currentUser]);

  const handleCreatePost = async (postData: Omit<Post, 'id' | 'timestamp' | 'reactions' | 'comments'> & { shouldGenerateImage?: boolean }) => {
    let finalImageUrl = (postData as any).imageUrl;
    
    if ((postData as any).shouldGenerateImage) {
        const generatedUrl = await generateImageForPost(postData.content);
        if (generatedUrl) {
            finalImageUrl = generatedUrl;
        }
    }
    
    const newPost: Post = {
      id: new Date().toISOString(),
      ...postData,
      imageUrl: finalImageUrl,
      timestamp: 'Just now',
      reactions: {},
      comments: [],
    };
    setPosts(prevPosts => [newPost, ...prevPosts]);
    setShowForm(false);
  };

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }
  
  return (
    <div className="bg-gray-50 min-h-screen">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <SparklesIcon className="h-8 w-8 text-blue-500" />
            <h1 className="text-2xl font-bold text-gray-800">Classroom Connect</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm">
                <UserCircleIcon className="h-6 w-6 text-gray-500" />
                <span className="font-medium text-gray-700">{currentUser.name}</span>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Share Experience
            </button>
            <button onClick={handleLogout} className="p-2 text-gray-500 rounded-full hover:bg-gray-100 hover:text-gray-700" aria-label="Logout">
                <LogoutIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>
      <main className="container mx-auto p-4 md:p-6">
        <div className="grid grid-cols-1 gap-6">
          {posts.map(post => (
            <PostCard 
              key={post.id} 
              post={post} 
              onReaction={handleReaction}
              onNewComment={handleNewComment}
              onStartLiveDiscussion={setLiveChatPost}
            />
          ))}
        </div>
      </main>
      {showForm && <PostForm currentUser={currentUser} onSubmit={handleCreatePost} onClose={() => setShowForm(false)} />}
      {liveChatPost && <LiveChatModal post={liveChatPost} onClose={() => setLiveChatPost(null)} />}
    </div>
  );
};

export default App;