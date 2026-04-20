import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Ticket, 
  Activity, 
  Settings as SettingsIcon, 
  Search, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  TrendingUp, 
  UserPlus,
  ShieldCheck,
  Music,
  LayoutDashboard,
  Loader2,
  Trash2,
  Copy,
  Check,
  Save,
  ShieldAlert
} from 'lucide-react';
import { db, auth } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  collection, 
  query, 
  getDocs, 
  doc, 
  updateDoc, 
  addDoc, 
  deleteDoc, 
  orderBy, 
  limit, 
  where,
  Timestamp,
  onSnapshot
} from 'firebase/firestore';
import { Track, UserProfile } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ActivationRequest {
  id: string;
  userId: string;
  userEmail: string;
  plan: 'premium' | 'creator';
  status: 'pending' | 'completed' | 'rejected';
  createdAt: any;
}

interface ActivationCode {
  id: string;
  code: string;
  plan: 'premium' | 'creator';
  isUsed: boolean;
  usedBy?: string;
  usedAt?: any;
  createdAt: any;
}

export default function Admin() {
  const { isAdmin: isSystemAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'analytics' | 'requests' | 'codes' | 'users' | 'creators' | 'settings'>('analytics');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [requests, setRequests] = useState<ActivationRequest[]>([]);
  const [codes, setCodes] = useState<ActivationCode[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [globalSettings, setGlobalSettings] = useState({
    maintenanceMode: false,
    announcement: '',
    platformName: 'AudioX',
    featuredTrackId: ''
  });
  const [loading, setLoading] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isSystemAdmin) {
      setLoading(false);
      return;
    }
    
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ ...doc.data() } as UserProfile)));
    });

    const unsubRequests = onSnapshot(query(collection(db, 'activationRequests'), orderBy('createdAt', 'desc')), (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivationRequest)));
    });

    const unsubCodes = onSnapshot(query(collection(db, 'activationCodes'), orderBy('createdAt', 'desc')), (snapshot) => {
      setCodes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivationCode)));
    });

    const unsubChannels = onSnapshot(collection(db, 'channels'), (snapshot) => {
      setChannels(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        setGlobalSettings(docSnap.data() as any);
      }
      setLoading(false);
    });

    return () => {
      if (unsubUsers) unsubUsers();
      if (unsubRequests) unsubRequests();
      if (unsubCodes) unsubCodes();
      if (unsubChannels) unsubChannels();
      if (unsubSettings) unsubSettings();
    };
  }, [isSystemAdmin]);

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      await updateDoc(doc(db, 'settings', 'global'), globalSettings);
    } catch (error) {
      console.error("Error saving settings:", error);
      // If doc doesn't exist, create it
      try {
        const { setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'settings', 'global'), globalSettings);
      } catch (innerError) {
        console.error("Failed to create settings doc:", innerError);
      }
    } finally {
      setIsSavingSettings(false);
    }
  };

  const generateCode = async (plan: 'premium' | 'creator') => {
    setIsGenerating(true);
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    try {
      await addDoc(collection(db, 'activationCodes'), {
        code,
        plan,
        isUsed: false,
        createdAt: Timestamp.now()
      });
    } catch (error) {
      console.error("Error generating code:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApproveRequest = async (request: ActivationRequest) => {
    try {
      // 1. Mark request as completed
      await updateDoc(doc(db, 'activationRequests', request.id), {
        status: 'completed'
      });
      
      // 2. Generate a code for them (optional, or just activate directly)
      // The user wants admin to issue codes. So let's just generate a code and maybe the admin copies it to them.
      await generateCode(request.plan);
    } catch (error) {
      console.error("Error approving request:", error);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      await updateDoc(doc(db, 'activationRequests', requestId), {
        status: 'rejected'
      });
    } catch (error) {
      console.error("Error rejecting request:", error);
    }
  };

  const handleDeleteCode = async (codeId: string) => {
    try {
      await deleteDoc(doc(db, 'activationCodes', codeId));
    } catch (error) {
      console.error("Error deleting code:", error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const stats = [
    { label: 'Total Users', value: users.length, icon: Users, color: 'text-blue-500' },
    { label: 'Premium Users', value: users.filter(u => u.isPremium).length, icon: ShieldCheck, color: 'text-accent' },
    { label: 'Pending Requests', value: requests.filter(r => r.status === 'pending').length, icon: Clock, color: 'text-yellow-500' },
    { label: 'Active Codes', value: codes.filter(c => !c.isUsed).length, icon: Ticket, color: 'text-green-500' },
  ];

  if (authLoading || (isSystemAdmin && loading)) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!isSystemAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center max-w-md mx-auto">
        <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
          <ShieldAlert className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-3xl font-black tracking-tighter mb-4">Access Denied</h1>
        <p className="text-gray-400 mb-8">
          This area is restricted to platform administrators only. If you believe this is an error, please contact support.
        </p>
        <button onClick={() => navigate('/')} className="px-10 py-4 bg-white text-black font-black rounded-full hover:scale-105 transition-all">
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 pb-32 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Admin Dashboard</h1>
          <p className="text-gray-400">Manage your platform, users, and activations.</p>
        </div>
        <div className="flex items-center gap-2 bg-secondary p-1 rounded-xl border border-white/5">
          <button 
            onClick={() => setActiveTab('analytics')}
            className={cn("px-4 py-2 text-sm font-bold rounded-lg transition-all", activeTab === 'analytics' ? "bg-accent text-black" : "text-gray-400 hover:text-white")}
          >
            Analytics
          </button>
          <button 
            onClick={() => setActiveTab('requests')}
            className={cn("px-4 py-2 text-sm font-bold rounded-lg transition-all", activeTab === 'requests' ? "bg-accent text-black" : "text-gray-400 hover:text-white")}
          >
            Requests
          </button>
          <button 
            onClick={() => setActiveTab('codes')}
            className={cn("px-4 py-2 text-sm font-bold rounded-lg transition-all", activeTab === 'codes' ? "bg-accent text-black" : "text-gray-400 hover:text-white")}
          >
            Codes
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={cn("px-4 py-2 text-sm font-bold rounded-lg transition-all", activeTab === 'users' ? "bg-accent text-black" : "text-gray-400 hover:text-white")}
          >
            Users
          </button>
          <button 
            onClick={() => setActiveTab('creators')}
            className={cn("px-4 py-2 text-sm font-bold rounded-lg transition-all", activeTab === 'creators' ? "bg-accent text-black" : "text-gray-400 hover:text-white")}
          >
            Creators
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={cn("px-4 py-2 text-sm font-bold rounded-lg transition-all", activeTab === 'settings' ? "bg-accent text-black" : "text-gray-400 hover:text-white")}
          >
            Settings
          </button>
        </div>
      </div>

      {activeTab === 'analytics' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, i) => (
              <motion.div 
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-secondary p-6 rounded-3xl border border-white/5 shadow-xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={cn("p-3 rounded-2xl bg-white/5", stat.color)}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                  <TrendingUp className="w-4 h-4 text-green-500" />
                </div>
                <div className="text-3xl font-black mb-1">{stat.value}</div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">{stat.label}</div>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-secondary p-8 rounded-3xl border border-white/5 shadow-xl">
              <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                <Activity className="w-5 h-5 text-accent" />
                Recent Activity
              </h3>
              <div className="space-y-4">
                {requests.slice(0, 5).map(req => (
                  <div key={req.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                        <UserPlus className="w-5 h-5 text-accent" />
                      </div>
                      <div>
                        <div className="text-sm font-bold">{req.userEmail}</div>
                        <div className="text-xs text-gray-500">Requested {req.plan} plan</div>
                      </div>
                    </div>
                    <div className="text-[10px] font-bold text-gray-500 uppercase">
                      {req.createdAt?.toDate().toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-secondary p-8 rounded-3xl border border-white/5 shadow-xl">
              <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-accent" />
                Platform Health
              </h3>
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span>Server Load</span>
                    <span className="text-green-500">Optimal</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 w-[15%]" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span>Database Usage</span>
                    <span className="text-accent">2.4 GB</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-accent w-[45%]" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span>API Latency</span>
                    <span className="text-blue-500">42ms</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 w-[25%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="bg-secondary rounded-3xl border border-white/5 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-xl font-black">Activation Requests</h3>
            <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">
              {requests.length} Total
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5">
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Plan</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {requests.map(req => (
                  <tr key={req.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold">{req.userEmail}</div>
                      <div className="text-[10px] text-gray-500 font-mono">{req.userId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-tighter",
                        req.plan === 'premium' ? "bg-accent/10 text-accent" : "bg-purple-500/10 text-purple-500"
                      )}>
                        {req.plan}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-400">
                      {req.createdAt?.toDate().toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "flex items-center gap-1.5 text-[10px] font-black uppercase tracking-tighter",
                        req.status === 'pending' ? "text-yellow-500" : 
                        req.status === 'completed' ? "text-green-500" : "text-red-500"
                      )}>
                        {req.status === 'pending' && <Clock className="w-3 h-3" />}
                        {req.status === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                        {req.status === 'rejected' && <XCircle className="w-3 h-3" />}
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {req.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleApproveRequest(req)}
                            className="p-2 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white rounded-lg transition-all"
                            title="Approve & Generate Code"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleRejectRequest(req.id)}
                            className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                            title="Reject"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {requests.length === 0 && (
              <div className="p-12 text-center text-gray-500 italic">No activation requests found.</div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'codes' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black">Activation Codes</h3>
            <div className="flex gap-2">
              <button 
                onClick={() => generateCode('premium')}
                disabled={isGenerating}
                className="px-4 py-2 bg-accent text-black text-xs font-black rounded-xl hover:scale-105 transition-all flex items-center gap-2"
              >
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                New Premium Code
              </button>
              <button 
                onClick={() => generateCode('creator')}
                disabled={isGenerating}
                className="px-4 py-2 bg-purple-500 text-white text-xs font-black rounded-xl hover:scale-105 transition-all flex items-center gap-2"
              >
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                New Creator Code
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {codes.map(code => (
              <motion.div 
                key={code.id}
                layout
                className={cn(
                  "bg-secondary p-6 rounded-3xl border border-white/5 shadow-xl relative overflow-hidden group",
                  code.isUsed && "opacity-60"
                )}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className={cn(
                    "px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-tighter",
                    code.plan === 'premium' ? "bg-accent/10 text-accent" : "bg-purple-500/10 text-purple-500"
                  )}>
                    {code.plan}
                  </span>
                  <button 
                    onClick={() => handleDeleteCode(code.id)}
                    className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="flex items-center justify-between gap-4 bg-black/40 p-4 rounded-2xl border border-white/5 mb-4">
                  <span className="text-2xl font-mono font-black tracking-widest text-white">{code.code}</span>
                  <button 
                    onClick={() => copyToClipboard(code.code)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    {copiedCode === code.code ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5 text-gray-400" />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] font-bold text-gray-500 uppercase">
                  <span>Created {code.createdAt?.toDate().toLocaleDateString()}</span>
                  {code.isUsed ? (
                    <span className="text-red-500">Used by {code.usedBy?.substring(0, 8)}...</span>
                  ) : (
                    <span className="text-green-500">Available</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-secondary rounded-3xl border border-white/5 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-xl font-black">User Management</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input 
                type="text" 
                placeholder="Search users..."
                className="bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-accent transition-all"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5">
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Uploads</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map(user => (
                  <tr key={user.uid} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                        <div>
                          <div className="text-sm font-bold">{user.displayName}</div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {user.isPremium ? (
                        <span className="px-2 py-1 bg-accent/10 text-accent text-[10px] font-black uppercase rounded-md">Premium</span>
                      ) : (
                        <span className="px-2 py-1 bg-white/5 text-gray-500 text-[10px] font-black uppercase rounded-md">Free</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-gray-400 capitalize">{user.role || 'User'}</span>
                    </td>
                    <td className="px-6 py-4 text-xs font-bold">
                      {user.uploadCount || 0}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                        <SettingsIcon className="w-4 h-4 text-gray-400" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'creators' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-secondary rounded-3xl border border-white/5 shadow-xl overflow-hidden">
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                  <h3 className="text-xl font-black">Creator Channels</h3>
                  <span className="text-xs font-bold text-gray-500 uppercase">{channels.length} Channels</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5">
                        <th className="px-6 py-4">Channel</th>
                        <th className="px-6 py-4">Owner</th>
                        <th className="px-6 py-4">Subscribers</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {channels.map(channel => (
                        <tr key={channel.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img src={channel.thumbnail || 'https://picsum.photos/seed/channel/100/100'} className="w-10 h-10 rounded-xl object-cover" />
                              <div className="text-sm font-bold">{channel.name}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-400">
                            {channel.ownerId.substring(0, 12)}...
                          </td>
                          <td className="px-6 py-4 text-xs font-bold">
                            {channel.subscribersCount || 0}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button className="p-2 hover:bg-white/10 rounded-lg text-red-500">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {channels.length === 0 && (
                    <div className="p-12 text-center text-gray-500 italic">No creator channels found.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-accent/10 border border-accent/20 p-6 rounded-3xl">
                <h3 className="text-lg font-black mb-4 flex items-center gap-2 text-accent">
                  <LayoutDashboard className="w-5 h-5" />
                  Architectural Suggestions
                </h3>
                <div className="space-y-4">
                  <div className="p-4 bg-black/40 rounded-2xl border border-white/5">
                    <h4 className="text-sm font-bold mb-1">Categorized Channels</h4>
                    <p className="text-[10px] text-gray-400 leading-relaxed">
                      Implement a tagging system for channels (e.g., "Lo-Fi", "EDM", "Podcast") to allow users to filter by genre.
                    </p>
                  </div>
                  <div className="p-4 bg-black/40 rounded-2xl border border-white/5">
                    <h4 className="text-sm font-bold mb-1">Creator Tiers</h4>
                    <p className="text-[10px] text-gray-400 leading-relaxed">
                      Introduce "Verified" and "Pro" creator badges to highlight high-quality contributors.
                    </p>
                  </div>
                  <div className="p-4 bg-black/40 rounded-2xl border border-white/5">
                    <h4 className="text-sm font-bold mb-1">Revenue Sharing</h4>
                    <p className="text-[10px] text-gray-400 leading-relaxed">
                      Track play counts per channel to implement a future payout system based on listener engagement.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-secondary p-6 rounded-3xl border border-white/5 shadow-xl">
                <h3 className="text-lg font-black mb-4 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-accent" />
                  Quick Actions
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  <button className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold transition-all">
                    Broadcast to Creators
                  </button>
                  <button className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold transition-all">
                    Update Creator Terms
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-2xl space-y-8">
          <div className="bg-secondary p-8 rounded-3xl border border-white/5 shadow-xl space-y-8">
            <h3 className="text-xl font-black flex items-center gap-2">
              <SettingsIcon className="w-5 h-5 text-accent" />
              Global Website Settings
            </h3>

            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                <div>
                  <h4 className="text-sm font-bold">Maintenance Mode</h4>
                  <p className="text-[10px] text-gray-500">Disable all public access to the platform.</p>
                </div>
                <button 
                  onClick={() => setGlobalSettings(prev => ({ ...prev, maintenanceMode: !prev.maintenanceMode }))}
                  className={cn(
                    "w-12 h-6 rounded-full transition-all relative",
                    globalSettings.maintenanceMode ? "bg-red-500" : "bg-gray-600"
                  )}
                >
                  <div className={cn(
                    "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                    globalSettings.maintenanceMode ? "right-1" : "left-1"
                  )} />
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Platform Name</label>
                <input 
                  type="text"
                  value={globalSettings.platformName}
                  onChange={e => setGlobalSettings(prev => ({ ...prev, platformName: e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Global Announcement</label>
                <textarea 
                  value={globalSettings.announcement}
                  onChange={e => setGlobalSettings(prev => ({ ...prev, announcement: e.target.value }))}
                  placeholder="e.g. New premium features are now live!"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-all h-24 resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Featured Track ID (YouTube ID)</label>
                <input 
                  type="text"
                  value={globalSettings.featuredTrackId}
                  onChange={e => setGlobalSettings(prev => ({ ...prev, featuredTrackId: e.target.value }))}
                  placeholder="dQw4w9WgXcQ"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-accent transition-all"
                />
              </div>

              <button 
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="w-full py-4 bg-accent text-black font-black rounded-2xl hover:scale-[1.02] transition-all shadow-xl neon-glow flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSavingSettings ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                Save Global Settings
              </button>
            </div>
          </div>

          <div className="bg-accent/10 border border-accent/20 p-6 rounded-3xl">
            <h3 className="text-sm font-black mb-2 flex items-center gap-2 text-accent">
              <ShieldCheck className="w-4 h-4" />
              Admin Security Note
            </h3>
            <p className="text-[10px] text-gray-400 leading-relaxed">
              Global settings affect all users in real-time. Maintenance mode will prevent anyone except admins from accessing the main application features. Use with caution.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
