import React, { useState } from 'react';
import { Role } from '../types';
import type { Post, User } from '../types';
import { XIcon, SparklesIcon } from './IconComponents';
import LoadingSpinner from './LoadingSpinner';

interface PostFormProps {
  onSubmit: (postData: Omit<Post, 'id' | 'timestamp' | 'reactions'>) => Promise<void>;
  onClose: () => void;
  currentUser: User;
}

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const PostForm: React.FC<PostFormProps> = ({ onSubmit, onClose, currentUser }) => {
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [generateImage, setGenerateImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      setGenerateImage(false);
    }
  };

  const handleGenerateImageToggle = () => {
    setGenerateImage(!generateImage);
    if (!generateImage) {
        setImageFile(null);
        setImagePreview(null);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content) {
      alert("Please write your story before sharing.");
      return;
    }
    setIsSubmitting(true);
    let imageUrl: string | undefined = undefined;
    if (imageFile) {
        imageUrl = await fileToBase64(imageFile);
    }
    
    await onSubmit({
        author: currentUser,
        content,
        imageUrl,
        shouldGenerateImage: generateImage
    } as any); // temp any to add shouldGenerateImage
    
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">Share Your Experience</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XIcon className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Your Name</label>
                <input type="text" value={currentUser.name} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-100" disabled />
            </div>
            <div className="flex gap-4">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700">Role</label>
                     <input type="text" value={currentUser.role} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-100" disabled />
                </div>
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700">City, Country</label>
                    <input type="text" value={currentUser.location} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-100" disabled />
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Your Story</label>
                <textarea value={content} onChange={e => setContent(e.target.value)} rows={5} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500" placeholder="Describe a project, a lesson, or a moment from your classroom..." required></textarea>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Add an Image</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                        {imagePreview ? (
                            <img src={imagePreview} alt="Preview" className="mx-auto h-24 w-auto object-contain rounded-md"/>
                        ) : (
                            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                        )}
                        <div className="flex text-sm text-gray-600 justify-center">
                            <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                <span>Upload a file</span>
                                <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleImageChange} accept="image/*" />
                            </label>
                            <p className="pl-1">or drag and drop</p>
                        </div>
                         <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                    </div>
                </div>
            </div>

            <div className="relative flex items-start">
                <div className="flex items-center h-5">
                    <input id="generate-image" name="generate-image" type="checkbox" checked={generateImage} onChange={handleGenerateImageToggle} className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded" />
                </div>
                <div className="ml-3 text-sm">
                    <label htmlFor="generate-image" className="font-medium text-gray-700 flex items-center">
                        <SparklesIcon className="h-5 w-5 mr-1 text-purple-500" />
                        Generate an image with AI instead
                    </label>
                    <p className="text-gray-500">An image will be created based on your story.</p>
                </div>
            </div>

            <div className="pt-4 flex justify-end">
                <button type="button" onClick={onClose} className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" className="ml-3 inline-flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700" disabled={isSubmitting}>
                    {isSubmitting && <LoadingSpinner size="sm" className="mr-2" />}
                    {isSubmitting ? 'Sharing...' : 'Share Experience'}
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default PostForm;
