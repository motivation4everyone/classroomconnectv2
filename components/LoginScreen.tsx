import React, { useState } from 'react';
import { Role, User } from '../types';
import { SparklesIcon } from './IconComponents';
import { validateLocation, sendVerificationCode } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

interface LoginScreenProps {
  onLogin: (user: User) => void;
}

const VerificationCodeModal = ({ code, onClose }: { code: string; onClose: () => void; }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4" aria-modal="true" role="dialog">
    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm text-center">
      <h3 className="text-lg font-bold text-gray-800">Your Verification Code</h3>
      <p className="text-sm text-gray-600 mt-2">
        This is a demo application. To simplify login, we're showing the verification code directly instead of sending an email.
      </p>
      <div className="my-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
        <p className="text-3xl font-bold tracking-widest text-blue-600">{code}</p>
      </div>
      <button
        onClick={onClose}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
      >
        Got it
      </button>
    </div>
  </div>
);


const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>(Role.Student);
  const [location, setLocation] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [step, setStep] = useState<'details' | 'verification'>('details');
  const [userCode, setUserCode] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [userData, setUserData] = useState<Omit<User, 'email'> & { email: string } | null>(null);
  const [showCodeModal, setShowCodeModal] = useState(false);


  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name && location && email && password) {
      setIsSubmitting(true);
      setLocationError(null);
      const isValid = await validateLocation(location);
      if (isValid) {
        const currentUserData = { name, role, location, email };
        setUserData(currentUserData);
        
        const code = await sendVerificationCode();
        setVerificationCode(code);
        setShowCodeModal(true);

        setStep('verification');
      } else {
        setLocationError('Please enter a valid city and country.');
      }
      setIsSubmitting(false);
    }
  };

  const handleVerificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationError(null);
    setIsSubmitting(true);

    if (userCode === verificationCode) {
        if (userData) {
            onLogin(userData);
        } else {
            setVerificationError('An unexpected error occurred. Please go back and try again.');
            setIsSubmitting(false);
        }
    } else {
        setVerificationError('Invalid verification code. Please try again.');
        setIsSubmitting(false);
    }
  };

  const handleGoBack = () => {
    setStep('details');
    setUserCode('');
    setVerificationCode('');
    setVerificationError(null);
    setLocationError(null);
    setIsSubmitting(false);
  };


  return (
    <div className="fixed inset-0 bg-gray-50 flex justify-center items-center z-50 p-4">
      {showCodeModal && <VerificationCodeModal code={verificationCode} onClose={() => setShowCodeModal(false)} />}
      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-lg border border-gray-200">
        <div className="text-center mb-8">
            <SparklesIcon className="h-12 w-12 text-blue-500 mx-auto" />
            <h1 className="text-3xl font-bold text-gray-800 mt-2">Classroom Connect</h1>
            <p className="text-gray-500 mt-1">
              {step === 'details' ? 'Sign in to share and discover' : 'Verify your account'}
            </p>
        </div>
        
        {step === 'details' ? (
            <form onSubmit={handleDetailsSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700">Full Name</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 h-10 px-3" required placeholder="e.g., Alex Doe" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Email Address</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 h-10 px-3" required placeholder="you@example.com" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Password</label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 h-10 px-3" required placeholder="••••••••" />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700">Role</label>
                        <select value={role} onChange={e => setRole(e.target.value as Role)} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 h-10">
                            <option value={Role.Student}>Student</option>
                            <option value={Role.Teacher}>Teacher</option>
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700">City, Country</label>
                        <input type="text" value={location} onChange={e => { setLocation(e.target.value); if (locationError) setLocationError(null); }} className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 h-10 px-3 ${locationError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} placeholder="e.g., Tokyo, Japan" required />
                        {locationError && <p className="mt-1 text-xs text-red-600">{locationError}</p>}
                    </div>
                </div>
                <div className="pt-2">
                    <button type="submit" className="w-full inline-flex justify-center items-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-75" disabled={isSubmitting}>
                        {isSubmitting && <LoadingSpinner size="sm" className="mr-2" />}
                        {isSubmitting ? 'Verifying...' : 'Continue'}
                    </button>
                </div>
            </form>
        ) : (
            <form onSubmit={handleVerificationSubmit} className="space-y-4">
                <div className="text-center">
                    <p className="text-sm text-gray-600">
                        Please enter the 6-digit verification code.
                    </p>
                </div>
                <div>
                    <label htmlFor="verification-code" className="block text-sm font-medium text-gray-700 sr-only">Verification Code</label>
                    <input id="verification-code" type="text" value={userCode} onChange={(e) => { setUserCode(e.target.value); if (verificationError) setVerificationError(null); }} className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 h-10 px-3 text-center tracking-[0.5em] ${verificationError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} required placeholder="123456" maxLength={6} />
                    {verificationError && <p className="mt-1 text-xs text-red-600 text-center">{verificationError}</p>}
                </div>
                <div className="pt-2">
                    <button type="submit" className="w-full inline-flex justify-center items-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-75" disabled={isSubmitting}>
                        {isSubmitting && <LoadingSpinner size="sm" className="mr-2" />}
                        {isSubmitting ? 'Checking...' : 'Verify & Login'}
                    </button>
                </div>
                 <div className="text-center">
                    <button type="button" onClick={handleGoBack} className="text-sm font-medium text-blue-600 hover:text-blue-500">
                        Go Back
                    </button>
                </div>
            </form>
        )}
      </div>
    </div>
  );
};

export default LoginScreen;