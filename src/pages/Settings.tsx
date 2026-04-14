import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Shield, LogOut, Trash2, Save, Loader2, Camera, ChevronRight, Bell, CreditCard, Lock, Ticket, AlertCircle, CheckCircle2, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { db } from '../firebase';
import { collection, addDoc, query, where, getDocs, doc, updateDoc, Timestamp } from 'firebase/firestore';

export default function Settings() {
  const { user, profile, updateAccount, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [activationCode, setActivationCode] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  const [formData, setFormData] = useState({
    displayName: user?.displayName || '',
    photoURL: user?.photoURL || ''
  });
  const [activeTab, setActiveTab] = useState<'profile' | 'account' | 'subscription' | 'notifications'>('profile');

  const handleRequestCode = async (plan: 'premium' | 'creator') => {
    if (!user) return;
    setIsRequesting(true);
    setMessage(null);
    try {
      await addDoc(collection(db, 'activationRequests'), {
        userId: user.uid,
        userEmail: user.email,
        plan,
        status: 'pending',
        createdAt: Timestamp.now()
      });
      setMessage({ type: 'success', text: `Request for ${plan} plan sent! Please wait for admin approval.` });
    } catch (error) {
      console.error("Error requesting code:", error);
      setMessage({ type: 'error', text: "Failed to send request. Please try again." });
    } finally {
      setIsRequesting(false);
    }
  };

  const handleActivateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activationCode.trim() || !user) return;
    
    setIsActivating(true);
    setMessage(null);
    try {
      const q = query(collection(db, 'activationCodes'), where('code', '==', activationCode.trim().toUpperCase()), where('isUsed', '==', false));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        setMessage({ type: 'error', text: "Invalid or already used activation code." });
        return;
      }

      const codeDoc = snapshot.docs[0];
      const codeData = codeDoc.data();

      // Update user profile
      const userRef = doc(db, 'users', user.uid);
      const updates: any = {};
      if (codeData.plan === 'premium') updates.isPremium = true;
      if (codeData.plan === 'creator') updates.isCreator = true;
      
      await updateDoc(userRef, updates);

      // Mark code as used
      await updateDoc(doc(db, 'activationCodes', codeDoc.id), {
        isUsed: true,
        usedBy: user.uid,
        usedAt: Timestamp.now()
      });

      setMessage({ type: 'success', text: `Successfully activated ${codeData.plan} plan!` });
      setActivationCode('');
    } catch (error) {
      console.error("Error activating code:", error);
      setMessage({ type: 'error', text: "Activation failed. Please try again." });
    } finally {
      setIsActivating(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateAccount(formData);
    } catch (error) {
      console.error("Error updating profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Please login to access settings</h1>
        <button onClick={() => navigate('/')} className="px-6 py-2 bg-accent text-black font-bold rounded-full">Go Home</button>
      </div>
    );
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'account', label: 'Account', icon: Lock },
    { id: 'subscription', label: 'Subscription', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="p-4 md:p-8 pb-32 max-w-5xl mx-auto">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tighter mb-2">Settings</h1>
          <p className="text-gray-400">Manage your account preferences and profile</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Tabs Sidebar */}
          <div className="lg:w-64 flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap lg:whitespace-normal",
                  activeTab === tab.id 
                    ? "bg-accent text-black shadow-lg shadow-accent/20" 
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                )}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
            <div className="hidden lg:block my-4 border-t border-white/5" />
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-500 hover:bg-red-500/10 transition-all whitespace-nowrap lg:whitespace-normal"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 bg-secondary rounded-3xl border border-white/5 p-6 md:p-8">
            {activeTab === 'profile' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
                  <User className="w-5 h-5 text-accent" /> Profile Settings
                </h2>
                
                <form onSubmit={handleUpdate} className="space-y-8">
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    <div className="relative group">
                      <img 
                        src={formData.photoURL || 'https://picsum.photos/seed/user/200/200'} 
                        alt="Profile" 
                        className="w-32 h-32 rounded-full object-cover border-4 border-white/10 group-hover:border-accent transition-all"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                        <Camera className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <div className="flex-1 w-full space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Display Name</label>
                        <input 
                          type="text"
                          value={formData.displayName}
                          onChange={e => setFormData({...formData, displayName: e.target.value})}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-all"
                          placeholder="Your Name"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Photo URL</label>
                        <input 
                          type="url"
                          value={formData.photoURL}
                          onChange={e => setFormData({...formData, photoURL: e.target.value})}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-all"
                          placeholder="https://example.com/photo.jpg"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/5">
                    <button 
                      type="submit"
                      disabled={loading}
                      className="w-full md:w-auto px-10 py-3 bg-accent text-black font-black rounded-full hover:scale-105 transition-all shadow-xl neon-glow flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'account' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-accent" /> Account Security
                </h2>

                <div className="space-y-4">
                  <div className="p-4 bg-black/20 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                      <p className="font-bold">Email Address</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                    <Shield className="w-5 h-5 text-green-500" />
                  </div>

                  <div className="p-4 bg-black/20 rounded-2xl border border-white/5 flex items-center justify-between group cursor-pointer hover:bg-black/40 transition-all">
                    <div>
                      <p className="font-bold">Change Password</p>
                      <p className="text-sm text-gray-500">Update your account password</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-600 group-hover:text-white transition-colors" />
                  </div>
                </div>

                <div className="pt-8 border-t border-white/5">
                  <h3 className="text-red-500 font-bold mb-4">Danger Zone</h3>
                  <button className="flex items-center gap-2 px-6 py-3 border border-red-500/20 text-red-500 rounded-xl hover:bg-red-500/10 transition-all font-bold text-sm">
                    <Trash2 className="w-4 h-4" />
                    Delete Account
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'subscription' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-accent" /> Subscription Plan
                </h2>

                {message && (
                  <div className={cn(
                    "p-4 rounded-2xl border flex items-start gap-3",
                    message.type === 'success' ? "bg-green-500/10 border-green-500/20 text-green-500" : "bg-red-500/10 border-red-500/20 text-red-500"
                  )}>
                    {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                    <p className="text-sm font-medium">{message.text}</p>
                  </div>
                )}

                <div className="bg-gradient-to-br from-accent/10 to-neon-purple/10 p-8 rounded-3xl border border-accent/20">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-accent font-black uppercase tracking-widest text-xs mb-1">Current Plan</p>
                      <h3 className="text-3xl font-black">{profile?.isPremium ? 'AudioX Premium' : 'AudioX Free'}</h3>
                    </div>
                    <div className="p-4 bg-accent text-black rounded-2xl shadow-xl">
                      <CreditCard className="w-8 h-8" />
                    </div>
                  </div>
                  
                  <ul className="space-y-3 mb-8">
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-accent" /> High Fidelity Audio
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-accent" /> Offline Downloads
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-accent" /> Ad-free Experience
                    </li>
                  </ul>

                  {!profile?.isPremium && (
                    <div className="space-y-4">
                      <button 
                        onClick={() => handleRequestCode('premium')}
                        disabled={isRequesting}
                        className="w-full py-4 bg-accent text-black font-black rounded-2xl hover:scale-[1.02] transition-all shadow-xl neon-glow flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isRequesting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                        Request Premium Activation
                      </button>
                      <p className="text-[10px] text-center text-gray-500 uppercase font-bold tracking-widest">
                        Admin will provide a code after manual payment verification
                      </p>
                    </div>
                  )}
                </div>

                <div className="bg-secondary p-8 rounded-3xl border border-white/5 shadow-xl">
                  <h3 className="text-lg font-black mb-4 flex items-center gap-2">
                    <Ticket className="w-5 h-5 text-accent" />
                    Activate with Code
                  </h3>
                  <form onSubmit={handleActivateCode} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Enter Activation Code</label>
                      <div className="flex gap-3">
                        <input 
                          type="text"
                          value={activationCode}
                          onChange={e => setActivationCode(e.target.value.toUpperCase())}
                          placeholder="XXXX-XXXX"
                          className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono tracking-widest focus:outline-none focus:border-accent transition-all"
                        />
                        <button 
                          type="submit"
                          disabled={isActivating || !activationCode.trim()}
                          className="px-8 py-3 bg-white text-black font-black rounded-xl hover:bg-accent hover:text-black transition-all disabled:opacity-50"
                        >
                          {isActivating ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Activate'}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-accent" /> Notification Preferences
                </h2>

                {[
                  { id: 'new-music', label: 'New Music Alerts', desc: 'Get notified when your favorite artists release new tracks' },
                  { id: 'community', label: 'Community Updates', desc: 'Stay updated with channel activity and community news' },
                  { id: 'marketing', label: 'Marketing Emails', desc: 'Receive special offers and platform updates' }
                ].map(item => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-black/20 rounded-2xl border border-white/5">
                    <div>
                      <p className="font-bold">{item.label}</p>
                      <p className="text-xs text-gray-500">{item.desc}</p>
                    </div>
                    <div className="w-12 h-6 bg-accent rounded-full relative cursor-pointer">
                      <div className="absolute right-1 top-1 w-4 h-4 bg-black rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
