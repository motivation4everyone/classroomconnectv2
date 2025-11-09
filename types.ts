
export enum Role {
  Student = 'Student',
  Teacher = 'Teacher',
}

export enum ReactionType {
  Like = '👍',
  Love = '❤️',
  Insightful = '💡',
  Celebrate = '🎉',
}

export interface User {
  name: string;
  email?: string;
  role: Role;
  location: string;
}

export interface Comment {
  author: User;
  text: string;
  timestamp: string;
}

export interface Post {
  id: string;
  author: User;
  content: string;
  imageUrl?: string;
  timestamp: string;
  reactions: { [key in ReactionType]?: number };
  comments: Comment[];
}

export interface DiscussionTopic {
  question: string;
  description: string;
}