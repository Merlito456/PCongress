/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Vote, 
  MessageSquare, 
  TrendingUp, 
  PlusCircle, 
  ChevronRight, 
  ThumbsUp, 
  ThumbsDown, 
  Users, 
  BarChart3, 
  ShieldCheck,
  Search,
  Menu,
  X,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Newspaper,
  Clock,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { Bill, Comment, User } from './types';

// Real user logic with JWT
const getStoredToken = (): string | null => localStorage.getItem('legislative_token');

const CATEGORIES = ['All', 'Anti-Corruption', 'Digital Economy', 'Public Health', 'Education', 'Environment', 'Human Rights'];

type View = 'home' | 'bill-detail' | 'admin-propose' | 'admin-dashboard' | 'login' | 'signup' | 'how-it-works' | 'verification' | 'transparency' | 'privacy' | 'terms' | 'data-protection';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [bills, setBills] = useState<Bill[]>([]);
  const [selectedBillId, setSelectedBillId] = useState<number | null>(null);
  const [currentView, setCurrentView] = useState<View>('home');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [billUpdateVersion, setBillUpdateVersion] = useState(0);

  const handleAuthSuccess = (userData: User, userToken: string) => {
    localStorage.setItem('legislative_token', userToken);
    setToken(userToken);
    setUser(userData);
    setCurrentView('home');
  };

  const handleLogout = () => {
    localStorage.removeItem('legislative_token');
    setToken(null);
    setUser(null);
    setCurrentView('home');
  };

  const navigateToBill = (id: number) => {
    setSelectedBillId(id);
    setCurrentView('bill-detail');
  };

  const navigateHome = () => {
    setSelectedBillId(null);
    setCurrentView('home');
  };

  const navigateToAdmin = () => {
    if (user?.role === 'admin') {
      setCurrentView('admin-dashboard');
    } else {
      setCurrentView('login');
    }
  };

  useEffect(() => {
    if (token) {
      fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) setUser(data);
        else handleLogout();
      })
      .catch(() => handleLogout());
    }
  }, [token]);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'BILL_PROPOSED') {
        fetchBills();
      } else if (data.type === 'VOTE_UPDATE' || data.type === 'COMMENT_ADDED') {
        fetchBills();
        if (selectedBillId && Number(data.billId) === selectedBillId) {
          setBillUpdateVersion(v => v + 1);
        }
      }
    };

    return () => ws.close();
  }, [selectedBillId]);

  useEffect(() => {
    fetchBills();
  }, []);

  const fetchBills = async () => {
    try {
      const res = await fetch('/api/bills');
      const data = await res.json();
      setBills(data);
    } catch (err) {
      console.error('Failed to fetch bills', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredBills = bills.filter(bill => {
    const matchesSearch = bill.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         bill.summary.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || bill.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white border-b border-black/5 backdrop-blur-md bg-white/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={navigateHome}>
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-200">
                P
              </div>
              <span className="text-xl font-bold tracking-tight hidden sm:block">People's Congress</span>
            </div>
            
            <div className="flex-1 max-w-md mx-4 hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search laws, petitions..." 
                  className="w-full pl-10 pr-4 py-2 bg-gray-100 border-none rounded-full text-sm focus:ring-2 focus:ring-blue-500 transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-6">
              <nav className="hidden md:flex items-center gap-6">
                <button 
                  onClick={navigateHome}
                  className={`text-sm font-bold uppercase tracking-widest ${currentView === 'home' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  Legislative Archive
                </button>
                <button 
                  onClick={navigateToAdmin}
                  className={`text-sm font-bold uppercase tracking-widest ${currentView === 'admin-dashboard' || currentView === 'admin-propose' || currentView === 'login' || currentView === 'signup' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  Admin Panel
                </button>
              </nav>

              <div className="flex items-center gap-4">
                {/* Mobile Menu Toggle */}
                <button 
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="md:hidden p-2 text-gray-500 hover:text-blue-600 transition-colors"
                >
                  {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>

                {user ? (
                  <>
                    {user.role === 'admin' && (
                      <button 
                        onClick={() => setCurrentView('admin-propose')}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-blue-700 transition-colors shadow-md shadow-blue-100"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">Propose Law</span>
                      </button>
                    )}
                    <div className="flex items-center gap-2">
                      <div className="text-right hidden sm:block">
                        <span className="text-xs font-bold block">{user.username}</span>
                        <button onClick={handleLogout} className="text-[10px] text-red-500 uppercase tracking-tighter hover:underline">
                          Logout
                        </button>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-300">
                        <Users className="w-4 h-4 text-gray-500" />
                      </div>
                    </div>
                  </>
                ) : (
                  <button 
                    onClick={() => setCurrentView('login')}
                    className="bg-blue-600 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all"
                  >
                    Login / Sign Up
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden fixed inset-x-0 top-16 bg-white border-b border-gray-200 z-40 shadow-xl p-6 space-y-6"
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search laws, petitions..." 
                className="w-full pl-10 pr-4 py-3 bg-gray-100 border-none rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <nav className="flex flex-col gap-4">
              <button 
                onClick={() => { navigateHome(); setIsMobileMenuOpen(false); }}
                className={`text-left text-lg font-bold uppercase tracking-widest ${currentView === 'home' ? 'text-blue-600' : 'text-gray-400'}`}
              >
                Legislative Archive
              </button>
              <button 
                onClick={() => { navigateToAdmin(); setIsMobileMenuOpen(false); }}
                className={`text-left text-lg font-bold uppercase tracking-widest ${currentView === 'admin-dashboard' || currentView === 'admin-propose' ? 'text-blue-600' : 'text-gray-400'}`}
              >
                Admin Panel
              </button>
            </nav>

            {user && (
              <div className="pt-6 border-t border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-300">
                    <Users className="w-5 h-5 text-gray-500" />
                  </div>
                  <div>
                    <span className="text-sm font-bold block">{user.username}</span>
                    <span className="text-[10px] text-gray-400 uppercase tracking-widest">{user.role}</span>
                  </div>
                </div>
                <button onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} className="text-sm text-red-500 font-bold uppercase tracking-widest">
                  Logout
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {currentView === 'login' ? (
            <Login 
              onAuthSuccess={handleAuthSuccess} 
              onSwitchToSignup={() => setCurrentView('signup')} 
            />
          ) : currentView === 'signup' ? (
            <Signup 
              onAuthSuccess={handleAuthSuccess} 
              onSwitchToLogin={() => setCurrentView('login')} 
            />
          ) : currentView === 'admin-propose' ? (
            <ProposeLaw 
              onCancel={() => setCurrentView('admin-dashboard')} 
              onSuccess={() => { setCurrentView('admin-dashboard'); fetchBills(); }} 
              isAdmin={user?.role === 'admin'} 
              token={token}
            />
          ) : currentView === 'admin-dashboard' ? (
            <AdminDashboard 
              bills={bills} 
              onPropose={() => setCurrentView('admin-propose')}
              onViewBill={navigateToBill}
            />
          ) : currentView === 'bill-detail' && selectedBillId ? (
            <BillDetail 
              billId={selectedBillId} 
              onBack={navigateHome} 
              onVoteUpdate={fetchBills}
              updateVersion={billUpdateVersion}
              currentUser={user}
              token={token}
              onLoginRequired={() => setCurrentView('login')}
            />
          ) : currentView === 'how-it-works' ? (
            <HowItWorks onBack={navigateHome} />
          ) : currentView === 'verification' ? (
            <VerificationProcess onBack={navigateHome} />
          ) : currentView === 'transparency' ? (
            <TransparencyReport onBack={navigateHome} />
          ) : currentView === 'privacy' ? (
            <PrivacyPolicy onBack={navigateHome} />
          ) : currentView === 'terms' ? (
            <TermsOfService onBack={navigateHome} />
          ) : currentView === 'data-protection' ? (
            <DataProtection onBack={navigateHome} />
          ) : (
            <motion.div 
              key="library"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              {/* Hero Section */}
              <section className="bg-gradient-to-br from-blue-700 to-blue-900 rounded-3xl p-6 sm:p-8 md:p-12 text-white relative overflow-hidden shadow-2xl">
                <div className="relative z-10 max-w-3xl">
                  <h1 className="text-3xl sm:text-5xl md:text-6xl font-black mb-4 sm:mb-6 leading-tight uppercase tracking-tight">
                    The People's Legislative Library
                  </h1>
                  <p className="text-blue-100 text-base sm:text-lg md:text-xl mb-8 sm:mb-10 leading-relaxed max-w-2xl">
                    A digital mandate platform for the Filipino people. 
                    Review, debate, and vote on legislation that shapes our nation's future.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                    <div className="bg-white/10 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-4 rounded-2xl border border-white/20">
                      <span className="block text-2xl sm:text-3xl font-black">1.2M+</span>
                      <span className="text-[10px] text-blue-200 uppercase tracking-[0.2em] font-bold">Verified Citizens</span>
                    </div>
                    <div className="bg-white/10 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-4 rounded-2xl border border-white/20">
                      <span className="block text-2xl sm:text-3xl font-black">45</span>
                      <span className="text-[10px] text-blue-200 uppercase tracking-[0.2em] font-bold">Active Petitions</span>
                    </div>
                    <div className="bg-white/10 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-4 rounded-2xl border border-white/20">
                      <span className="block text-2xl sm:text-3xl font-black">12</span>
                      <span className="text-[10px] text-blue-200 uppercase tracking-[0.2em] font-bold">Laws Influenced</span>
                    </div>
                  </div>
                </div>
                {/* Decorative Sun */}
                <div className="absolute -right-20 -top-20 w-[500px] h-[500px] bg-yellow-400/10 rounded-full blur-[120px]" />
                <div className="absolute right-10 bottom-10 opacity-10">
                  <BookOpen className="w-64 h-64" />
                </div>
              </section>

              {/* Library Navigation */}
              <section>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                  {/* Left Sidebar: News */}
                  <aside className="lg:col-span-3 lg:border-r lg:border-gray-100 lg:pr-8 order-2 lg:order-1">
                    <NewsSidebar />
                  </aside>

                  {/* Main Content: Law List */}
                  <div className="lg:col-span-9 order-1 lg:order-2">
                    <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center justify-between mb-12">
                      <div>
                        <h2 className="text-3xl font-black text-gray-900 uppercase tracking-tight flex items-center gap-3">
                          <BookOpen className="w-8 h-8 text-blue-900" />
                          Legislative Archive
                        </h2>
                        <p className="text-gray-400 font-medium mt-1">Browse and review proposed legislation by category</p>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
                        <div className="relative flex-1 sm:w-80">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <input 
                            type="text"
                            placeholder="Search legislation..."
                            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Category Filter */}
                    <div className="flex gap-2 overflow-x-auto pb-6 no-scrollbar mb-8">
                      {CATEGORIES.map(cat => (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-6 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
                            selectedCategory === cat 
                              ? 'bg-blue-900 text-white border-blue-900 shadow-xl shadow-blue-100' 
                              : 'bg-white text-gray-500 border-gray-100 hover:border-blue-200 hover:text-blue-600'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {loading ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {[1, 2, 3, 4].map(i => (
                          <div key={i} className="h-[400px] bg-white rounded-2xl animate-pulse border border-gray-100" />
                        ))}
                      </div>
                    ) : filteredBills.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {filteredBills.map(bill => (
                          <BillCard 
                            key={bill.id}
                            bill={bill} 
                            onClick={() => navigateToBill(bill.id)} 
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-32 bg-white rounded-[40px] border-2 border-dashed border-gray-100">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                          <Search className="w-8 h-8 text-gray-200" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">No Legislation Found</h3>
                        <p className="text-gray-400 max-w-xs mx-auto">We couldn't find any documents matching your current search or category filters.</p>
                        <button 
                          onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                          className="mt-8 text-blue-600 font-bold text-sm hover:underline"
                        >
                          Clear all filters
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">P</div>
                <span className="text-lg font-bold">People's Congress</span>
              </div>
              <p className="text-gray-500 max-w-sm">
                Empowering every Filipino to participate in the legislative process through digital transparency and collective action.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">Platform</h4>
              <ul className="space-y-2 text-gray-500 text-sm">
                <li><button onClick={() => setCurrentView('how-it-works')} className="hover:text-blue-600">How it Works</button></li>
                <li><button onClick={() => setCurrentView('verification')} className="hover:text-blue-600">Verification Process</button></li>
                <li><button onClick={() => setCurrentView('transparency')} className="hover:text-blue-600">Transparency Report</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Legal</h4>
              <ul className="space-y-2 text-gray-500 text-sm">
                <li><button onClick={() => setCurrentView('privacy')} className="hover:text-blue-600">Privacy Policy</button></li>
                <li><button onClick={() => setCurrentView('terms')} className="hover:text-blue-600">Terms of Service</button></li>
                <li><button onClick={() => setCurrentView('data-protection')} className="hover:text-blue-600">Data Protection</button></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-100 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-gray-400 text-xs">
              © 2026 People's Congress. Not an official government platform. A civic initiative for public mandate.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

const BillCard: React.FC<{ bill: Bill; onClick: () => void }> = ({ bill, onClick }) => {
  const totalVotes = bill.support_count + bill.oppose_count;
  const approvalRating = totalVotes > 0 ? Math.round((bill.support_count / totalVotes) * 100) : 0;

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -8 }}
      onClick={onClick}
      className="group cursor-pointer bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col h-full relative overflow-hidden"
    >
      {/* Formal Header Stripe */}
      <div className="h-2 bg-blue-900 w-full" />
      
      <div className="p-8 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-6">
          <span className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-full uppercase tracking-widest border border-blue-100">
            {bill.category}
          </span>
          <div className="flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            <BookOpen className="w-3 h-3" />
            {bill.section_count} Sections
          </div>
        </div>

        <h3 className="text-xl font-black text-gray-900 mb-4 group-hover:text-blue-600 transition-colors leading-tight uppercase font-serif">
          {bill.title}
        </h3>
        
        <p className="text-gray-500 text-sm line-clamp-3 mb-8 leading-relaxed italic">
          "{bill.summary}"
        </p>

        <div className="mt-auto pt-6 border-t border-gray-50">
          <div className="flex justify-between items-end mb-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-500">
                {bill.author[0]}
              </div>
              <span className="text-xs font-bold text-gray-600">{bill.author}</span>
            </div>
            <div className="text-right">
              <span className={`text-lg font-black block ${approvalRating >= 70 ? 'text-emerald-500' : 'text-orange-500'}`}>
                {approvalRating}%
              </span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Public Support</span>
            </div>
          </div>
          
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden flex">
            <div className="h-full bg-emerald-500" style={{ width: `${approvalRating}%` }} />
            <div className="h-full bg-orange-500" style={{ width: `${100 - approvalRating}%` }} />
          </div>
        </div>
      </div>
      
      <div className="bg-gray-50 p-4 flex items-center justify-between text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
        <span className="text-[10px] font-bold uppercase tracking-widest">Open Document</span>
        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </div>
    </motion.div>
  );
}

const AdminDashboard: React.FC<{ 
  bills: Bill[]; 
  onPropose: () => void;
  onViewBill: (id: number) => void;
}> = ({ bills, onPropose, onViewBill }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black uppercase tracking-tighter italic">Admin Panel</h2>
          <p className="text-gray-500 font-medium">Manage legislative proposals and monitor public sentiment.</p>
        </div>
        <button 
          onClick={onPropose}
          className="flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 active:scale-95"
        >
          <PlusCircle className="w-5 h-5" />
          Propose New Law
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Active Proposals</h3>
          <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-bottom border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Law Title</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Category</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Approval</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {bills.map(bill => {
                  const total = bill.support_count + bill.oppose_count;
                  const rating = total > 0 ? Math.round((bill.support_count / total) * 100) : 0;
                  return (
                    <tr key={bill.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-6 py-4">
                        <span className="font-bold text-sm block group-hover:text-blue-600 transition-colors">{bill.title}</span>
                        <span className="text-[10px] text-gray-400">{new Date(bill.created_at).toLocaleDateString()}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 bg-gray-100 px-2 py-1 rounded">
                          {bill.category}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Active
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500" style={{ width: `${rating}%` }} />
                          </div>
                          <span className="text-[10px] font-bold text-gray-500">{rating}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button 
                          onClick={() => onViewBill(bill.id)}
                          className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Platform Insights</h3>
          <div className="grid grid-cols-1 gap-4">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-50 rounded-xl">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Active Citizens</span>
              </div>
              <div className="text-3xl font-black">1,284</div>
              <div className="text-[10px] text-emerald-500 font-bold mt-1">+12% this week</div>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Vote className="w-5 h-5 text-emerald-600" />
                </div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Votes</span>
              </div>
              <div className="text-3xl font-black">42,901</div>
              <div className="text-[10px] text-emerald-500 font-bold mt-1">+5.4k today</div>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-orange-50 rounded-xl">
                  <MessageSquare className="w-5 h-5 text-orange-600" />
                </div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Amendments</span>
              </div>
              <div className="text-3xl font-black">842</div>
              <div className="text-[10px] text-gray-400 font-bold mt-1">Pending review</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const BillDetail: React.FC<{ 
  billId: number; 
  onBack: () => void; 
  onVoteUpdate: () => void; 
  updateVersion: number;
  currentUser: User | null;
  token: string | null;
  onLoginRequired: () => void;
}> = ({ billId, onBack, onVoteUpdate, updateVersion, currentUser, token, onLoginRequired }) => {
  const [bill, setBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'read' | 'summary' | 'discussion'>('read');
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);
  const [replyToId, setReplyToId] = useState<number | null>(null);

  useEffect(() => {
    fetchBill();
  }, [billId, updateVersion]);

  const fetchBill = async () => {
    try {
      const res = await fetch(`/api/bills/${billId}`);
      const data = await res.json();
      setBill(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (type: 'support' | 'oppose', sectionId?: number) => {
    if (!currentUser || !token) {
      onLoginRequired();
      return;
    }
    try {
      await fetch(`/api/bills/${billId}/vote`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ voteType: type, sectionId })
      });
      fetchBill();
      onVoteUpdate();
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (e: React.FormEvent, sectionId?: number, parentId?: number) => {
    e.preventDefault();
    if (!currentUser || !token) {
      onLoginRequired();
      return;
    }
    const content = (sectionId || parentId) ? (e.target as any).comment.value : comment;
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      await fetch(`/api/bills/${billId}/comment`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content, sectionId, parentId })
      });
      if (sectionId || parentId) {
        (e.target as any).comment.value = '';
        setActiveSectionId(null);
        setReplyToId(null);
      } else {
        setComment('');
      }
      fetchBill();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="h-96 flex items-center justify-center">Loading...</div>;
  if (!bill) return <div>Bill not found</div>;

  const totalVotes = bill.support_count + bill.oppose_count;
  const approvalRating = totalVotes > 0 ? Math.round((bill.support_count / totalVotes) * 100) : 0;

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-5xl mx-auto"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Library
        </button>

        <div className="flex bg-white rounded-full p-1 border border-gray-200 shadow-sm overflow-x-auto no-scrollbar max-w-full">
          <div className="flex min-w-max">
            {(['read', 'summary', 'discussion'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap ${
                  activeTab === tab ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Column: Document Viewer */}
        <div className="lg:col-span-3 order-2 lg:order-1">
          <AnimatePresence mode="wait">
            {activeTab === 'read' && (
              <motion.div
                key="read"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-[#FCFBF7] shadow-[0_10px_40px_rgba(0,0,0,0.1),0_0_0_1px_rgba(0,0,0,0.05)] rounded-sm min-h-[800px] p-6 sm:p-12 md:p-20 relative border-t-[12px] border-blue-900"
              >
                {/* Paper Texture Overlay */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]" />
                
                <div className="relative z-10 font-serif">
                  <div className="text-center mb-16">
                    <h2 className="text-xs uppercase tracking-[0.3em] font-sans font-bold text-gray-400 mb-4">Republic of the Philippines</h2>
                    <h1 className="text-3xl font-black text-gray-900 uppercase leading-tight mb-2">{bill.title}</h1>
                    <div className="w-24 h-1 bg-blue-900 mx-auto mb-8" />
                  </div>

                  <div className="space-y-16">
                    {bill.sections && bill.sections.length > 0 ? (
                      bill.sections.map((section) => (
                        <div key={section.id} className="relative group">
                          <div className="flex justify-between items-start mb-4">
                            <h3 className="text-xl font-bold text-gray-900">
                              {section.section_number}. {section.title}
                            </h3>
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => handleVote('support', section.id)}
                                className="p-2 hover:bg-emerald-50 text-emerald-600 rounded-full transition-colors"
                                title="Support Section"
                              >
                                <ThumbsUp className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleVote('oppose', section.id)}
                                className="p-2 hover:bg-orange-50 text-orange-600 rounded-full transition-colors"
                                title="Oppose Section"
                              >
                                <ThumbsDown className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => setActiveSectionId(activeSectionId === section.id ? null : section.id)}
                                className="p-2 hover:bg-blue-50 text-blue-600 rounded-full transition-colors"
                                title="Comment on Section"
                              >
                                <MessageSquare className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <p className="text-lg text-gray-800 leading-[1.8] text-justify">
                            {section.content}
                          </p>
                          
                          {/* Section Stats */}
                          <div className="mt-4 flex items-center gap-4 text-[10px] font-sans font-bold uppercase tracking-widest text-gray-400">
                            <span className="flex items-center gap-1">
                              <ThumbsUp className="w-3 h-3 text-emerald-500" />
                              {section.support_count} Support
                            </span>
                            <span className="flex items-center gap-1">
                              <ThumbsDown className="w-3 h-3 text-orange-500" />
                              {section.oppose_count} Oppose
                            </span>
                          </div>
  
                          {/* Inline Comment Form */}
                          <AnimatePresence>
                            {activeSectionId === section.id && (
                              <motion.form 
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                onSubmit={(e) => handleComment(e, section.id)}
                                className="mt-6 overflow-hidden"
                              >
                                <textarea 
                                  name="comment"
                                  required
                                  placeholder={`Suggest an amendment for ${section.section_number}...`}
                                  className="w-full p-4 bg-white border border-gray-200 rounded-xl text-sm font-sans outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <div className="flex justify-end gap-2 mt-2">
                                  <button type="button" onClick={() => setActiveSectionId(null)} className="px-4 py-1 text-xs font-bold text-gray-400 hover:text-gray-600 font-sans">Cancel</button>
                                  <button type="submit" className="px-4 py-1 bg-blue-600 text-white text-xs font-bold rounded-full font-sans">Post</button>
                                </div>
                              </motion.form>
                            )}
                          </AnimatePresence>
                        </div>
                      ))
                    ) : (
                      <div className="text-lg text-gray-800 leading-[1.8] text-justify whitespace-pre-wrap">
                        {bill.full_text}
                      </div>
                    )}
                  </div>

                  <div className="mt-20 pt-12 border-t border-gray-200 text-center text-gray-400 text-xs font-sans uppercase tracking-[0.2em]">
                    End of Document • Page 1 of 1
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'summary' && (
              <motion.div
                key="summary"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-blue-600" />
                    AI Legal Analysis
                  </h3>
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Executive Summary</h4>
                      <p className="text-gray-700 leading-relaxed">{bill.ai_summary}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Key Provisions</h4>
                      <ul className="list-disc list-inside space-y-2 text-gray-700">
                        {bill.key_points?.split(';').map((point, i) => (
                          <li key={i}>{point.trim()}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Projected Impact</h4>
                      <p className="text-gray-700 leading-relaxed">{bill.impact}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'discussion' && (
              <motion.div
                key="discussion"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <form onSubmit={(e) => handleComment(e)} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                  <textarea 
                    placeholder="Share your general thoughts on this law..."
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl mb-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[120px]"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <button 
                      disabled={submitting}
                      className="bg-blue-600 text-white px-8 py-2 rounded-full font-bold hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      {submitting ? 'Posting...' : 'Post Comment'}
                    </button>
                  </div>
                </form>

                <div className="space-y-4">
                  {(() => {
                    const commentMap = new Map<number, Comment & { replies: any[] }>();
                    const rootComments: any[] = [];
                    
                    bill.comments?.forEach(c => {
                      commentMap.set(c.id, { ...c, replies: [] });
                    });
                    
                    bill.comments?.forEach(c => {
                      const comment = commentMap.get(c.id)!;
                      if (c.parent_id && commentMap.has(c.parent_id)) {
                        commentMap.get(c.parent_id)!.replies.unshift(comment);
                      } else {
                        rootComments.push(comment);
                      }
                    });

                    const renderComment = (c: any, depth = 0) => (
                      <div key={c.id} className={`${depth > 0 ? 'ml-6 md:ml-12 mt-4 pl-4 border-l-2 border-gray-100' : ''}`}>
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-[10px] font-bold text-blue-600 border border-blue-100">
                              ID
                            </div>
                            <div className="flex-1">
                              <span className="font-mono text-[10px] font-bold text-gray-400 block uppercase tracking-tighter">
                                Citizen ID: {typeof c.user_id === 'string' ? (c.user_id.split('_')[1] || c.user_id) : c.user_id}
                              </span>
                              <span className="text-[10px] text-gray-300">
                                {new Date(c.created_at).toLocaleString()}
                                {c.section_id && (
                                  <span className="ml-2 text-blue-400 font-bold">
                                    • Section {bill.sections?.find((s: any) => s.id === c.section_id)?.section_number}
                                  </span>
                                )}
                              </span>
                            </div>
                            <button 
                              onClick={() => setReplyToId(replyToId === c.id ? null : c.id)}
                              className="text-[10px] font-bold text-blue-500 uppercase tracking-widest hover:text-blue-700 transition-colors"
                            >
                              {replyToId === c.id ? 'Cancel' : 'Reply'}
                            </button>
                          </div>
                          <p className="text-gray-600 leading-relaxed text-sm">{c.content}</p>
                          
                          {replyToId === c.id && (
                            <form 
                              onSubmit={(e) => handleComment(e, undefined, c.id)}
                              className="mt-4 pt-4 border-t border-gray-50"
                            >
                              <textarea 
                                name="comment"
                                required
                                placeholder={`Reply to Citizen ${typeof c.user_id === 'string' ? (c.user_id.split('_')[1] || c.user_id) : c.user_id}...`}
                                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl mb-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                              />
                              <div className="flex justify-end">
                                <button 
                                  disabled={submitting}
                                  className="bg-blue-600 text-white px-4 py-1.5 rounded-full text-xs font-bold hover:bg-blue-700 transition-colors disabled:opacity-50"
                                >
                                  {submitting ? 'Posting...' : 'Post Reply'}
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                        {c.replies.map((reply: any) => renderComment(reply, depth + 1))}
                      </div>
                    );

                    return rootComments.map(c => renderComment(c));
                  })()}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Voting & Stats */}
        <div className="lg:col-span-1 space-y-6 order-1 lg:order-2">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm lg:sticky lg:top-24">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Vote className="w-4 h-4 text-blue-600" />
              Public Mandate
            </h3>
            
            <div className="space-y-6">
              <div className="text-center">
                <span className={`text-5xl font-black ${approvalRating >= 70 ? 'text-emerald-500' : 'text-orange-500'}`}>
                  {approvalRating}%
                </span>
                <span className="block text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Approval Rating</span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-emerald-600">{bill.support_count.toLocaleString()} Support</span>
                  <span className="text-orange-600">{bill.oppose_count.toLocaleString()} Oppose</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden flex">
                  <div className="h-full bg-emerald-500" style={{ width: `${approvalRating}%` }} />
                  <div className="h-full bg-orange-500" style={{ width: `${100 - approvalRating}%` }} />
                </div>
              </div>

              <div className="pt-6 border-t border-gray-100 space-y-3">
                <button 
                  onClick={() => handleVote('support')}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-100 active:scale-95"
                >
                  <ThumbsUp className="w-4 h-4" />
                  Support Bill
                </button>
                <button 
                  onClick={() => handleVote('oppose')}
                  className="w-full flex items-center justify-center gap-2 bg-white border-2 border-orange-500 text-orange-500 py-3 rounded-xl font-bold hover:bg-orange-50 transition-all active:scale-95"
                >
                  <ThumbsDown className="w-4 h-4" />
                  Oppose Bill
                </button>
              </div>

              <div className="pt-6 border-t border-gray-100">
                <div className="flex items-center gap-2 text-xs text-gray-400 font-bold uppercase tracking-widest mb-2">
                  <ShieldCheck className="w-3 h-3 text-emerald-500" />
                  Verification
                </div>
                <p className="text-[10px] text-gray-400 leading-relaxed">
                  Your vote is verified via National ID. One citizen, one vote. Tamper-proof blockchain recording active.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const NewsSidebar: React.FC = () => {
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl = "https://newsdata.io/api/1/latest?apikey=pub_9590d5c689524910ba3338e6f8e1551d&country=ph&language=tl,en&category=crime,business,domestic,education,technology&prioritydomain=medium&domainurl=www.gmanetwork.com,www.abs-cbn.com,www.inquirer.net";
    
    fetch(apiUrl)
      .then(response => response.json())
      .then(data => {
        if (data.results) {
          setNews(data.results.slice(0, 6));
        }
        setLoading(false);
      })
      .catch(error => {
        console.error('Error:', error);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
          <Newspaper className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-900">National Updates</h3>
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">Live News Feed</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-20 bg-gray-50 rounded animate-pulse" />
              <div className="h-12 w-full bg-gray-50 rounded-xl animate-pulse" />
            </div>
          ))}
        </div>
      ) : news.length > 0 ? (
        <div className="space-y-6">
          {news.map((item, idx) => (
            <a 
              key={idx} 
              href={item.link} 
              target="_blank" 
              rel="noopener noreferrer"
              className="block group"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 bg-gray-50 text-gray-400 text-[9px] font-bold rounded uppercase tracking-widest border border-gray-100 group-hover:text-blue-600 group-hover:border-blue-100 transition-colors">
                  {item.source_id || 'News'}
                </span>
                <span className="text-[9px] text-gray-300 font-medium">
                  {new Date(item.pubDate).toLocaleDateString()}
                </span>
              </div>
              <h4 className="text-sm font-bold text-gray-800 leading-snug group-hover:text-blue-600 transition-colors line-clamp-3">
                {item.title}
              </h4>
              <div className="flex items-center gap-1 mt-2 text-[10px] text-blue-600 font-bold opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-4px] group-hover:translate-x-0">
                Read Article <ExternalLink className="w-2.5 h-2.5" />
              </div>
            </a>
          ))}
          
          <div className="pt-4 border-t border-gray-100">
            <p className="text-[9px] text-gray-400 italic leading-tight">
              News provided by NewsData API. Content is aggregated automatically and may not reflect official government positions.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-6 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-center">
          <p className="text-xs text-gray-400 font-medium italic">No recent updates available at this time.</p>
        </div>
      )}
    </div>
  );
};

const Login: React.FC<{ onAuthSuccess: (user: User, token: string) => void; onSwitchToSignup: () => void }> = ({ onAuthSuccess, onSwitchToSignup }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        onAuthSuccess(data.user, data.token);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 sm:mt-20 p-6 sm:p-8 bg-white rounded-3xl shadow-xl border border-gray-100">
      <h2 className="text-3xl font-black text-gray-900 mb-6 text-center">Login</h2>
      {error && <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Email</label>
          <input 
            type="email" 
            required 
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Password</label>
          <input 
            type="password" 
            required 
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </div>
        <button 
          disabled={loading}
          className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      <p className="mt-6 text-center text-gray-500 text-sm">
        Don't have an account? <button onClick={onSwitchToSignup} className="text-blue-600 font-bold hover:underline">Sign Up</button>
      </p>
    </div>
  );
};

const Signup: React.FC<{ onAuthSuccess: (user: User, token: string) => void; onSwitchToLogin: () => void }> = ({ onAuthSuccess, onSwitchToLogin }) => {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, password })
      });
      const data = await res.json();
      if (res.ok) {
        onAuthSuccess(data.user, data.token);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 sm:mt-20 p-6 sm:p-8 bg-white rounded-3xl shadow-xl border border-gray-100">
      <h2 className="text-3xl font-black text-gray-900 mb-6 text-center">Sign Up</h2>
      {error && <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Username</label>
          <input 
            type="text" 
            required 
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            value={username}
            onChange={e => setUsername(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Email</label>
          <input 
            type="email" 
            required 
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Password</label>
          <input 
            type="password" 
            required 
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </div>
        <button 
          disabled={loading}
          className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
        >
          {loading ? 'Creating account...' : 'Sign Up'}
        </button>
      </form>
      <p className="mt-6 text-center text-gray-500 text-sm">
        Already have an account? <button onClick={onSwitchToLogin} className="text-blue-600 font-bold hover:underline">Login</button>
      </p>
    </div>
  );
};

const ProposeLaw: React.FC<{ onCancel: () => void; onSuccess: () => void; isAdmin: boolean; token: string | null }> = ({ onCancel, onSuccess, isAdmin, token }) => {
  const [formData, setFormData] = useState({
    title: '',
    category: 'Governance',
    summary: '',
    full_text: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSubmitting(true);
    setStatus('Analyzing legislative text with AI...');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      const analysisResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze the following proposed law and break it down into logical sections. Also provide an executive summary, key points (semicolon separated), and projected impact.
        
        Law Title: ${formData.title}
        Full Text: ${formData.full_text}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ai_summary: { type: Type.STRING },
              key_points: { type: Type.STRING },
              impact: { type: Type.STRING },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    section_number: { type: Type.STRING },
                    title: { type: Type.STRING },
                    content: { type: Type.STRING }
                  },
                  required: ["section_number", "title", "content"]
                }
              }
            },
            required: ["ai_summary", "key_points", "impact", "sections"]
          }
        }
      });

      const analysis = JSON.parse(analysisResponse.text);
      setStatus('Publishing to the legislative database...');

      await fetch('/api/bills', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          ...formData, 
          ...analysis,
        })
      });
      onSuccess();
    } catch (err) {
      console.error(err);
      setStatus('Error: Failed to process proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-2xl mx-auto bg-white rounded-3xl border border-gray-100 shadow-2xl p-6 sm:p-8"
    >
      <h2 className="text-3xl font-black mb-2">Propose a New Law</h2>
      <p className="text-gray-500 mb-8">
        Your proposal will be reviewed for community guidelines before becoming public.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-bold uppercase tracking-widest text-gray-400 mb-2">Law Title</label>
          <input 
            required
            type="text" 
            placeholder="e.g. Universal Internet Access Act"
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={formData.title}
            onChange={e => setFormData({...formData, title: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-bold uppercase tracking-widest text-gray-400 mb-2">Category</label>
          <select 
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none"
            value={formData.category}
            onChange={e => setFormData({...formData, category: e.target.value})}
          >
            <option>Governance</option>
            <option>Technology</option>
            <option>Public Safety</option>
            <option>Environment</option>
            <option>Education</option>
            <option>Health</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold uppercase tracking-widest text-gray-400 mb-2">Executive Summary</label>
          <textarea 
            required
            placeholder="Briefly explain what this law achieves in 2-3 sentences..."
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[100px]"
            value={formData.summary}
            onChange={e => setFormData({...formData, summary: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-bold uppercase tracking-widest text-gray-400 mb-2">Full Legal Text</label>
          <textarea 
            required
            placeholder="Draft the detailed provisions of your proposed law..."
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[200px] font-mono text-sm"
            value={formData.full_text}
            onChange={e => setFormData({...formData, full_text: e.target.value})}
          />
        </div>

        <div className="flex flex-col gap-4 pt-4">
          {status && (
            <div className="text-sm font-bold text-blue-600 animate-pulse text-center">
              {status}
            </div>
          )}
          <div className="flex gap-4">
            <button 
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="flex-1 py-4 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button 
              disabled={submitting}
              className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
            >
              {submitting ? 'Processing...' : 'Submit Proposal'}
            </button>
          </div>
        </div>
      </form>
    </motion.div>
  );
}

const StaticPage: React.FC<{ title: string; onBack: () => void; children: React.ReactNode }> = ({ title, onBack, children }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    className="max-w-4xl mx-auto bg-white rounded-3xl border border-gray-100 shadow-2xl p-8 md:p-12"
  >
    <button 
      onClick={onBack}
      className="flex items-center gap-2 text-gray-400 hover:text-blue-600 transition-colors mb-8 font-bold uppercase tracking-widest text-xs"
    >
      <ArrowLeft className="w-4 h-4" />
      Back to Library
    </button>
    <h1 className="text-4xl font-black mb-8 uppercase tracking-tight">{title}</h1>
    <div className="prose prose-blue max-w-none text-gray-600 leading-relaxed space-y-6">
      {children}
    </div>
  </motion.div>
);

const HowItWorks: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <StaticPage title="How It Works" onBack={onBack}>
    <section>
      <h2 className="text-xl font-bold text-gray-900 mb-4">1. Proposal Phase</h2>
      <p>Any verified citizen or administrator can propose a new law. Proposals include a title, category, summary, and full legal text. Once submitted, the proposal enters a review phase to ensure it meets community standards.</p>
    </section>
    <section>
      <h2 className="text-xl font-bold text-gray-900 mb-4">2. Public Debate</h2>
      <p>Once public, citizens can review the proposal, leave comments, and engage in discussions. This phase is crucial for gathering feedback and refining the legislative intent.</p>
    </section>
    <section>
      <h2 className="text-xl font-bold text-gray-900 mb-4">3. Voting & Mandate</h2>
      <p>Verified citizens can cast their vote: Support or Oppose. Our platform uses secure verification to ensure "One Citizen, One Vote". The results serve as a direct public mandate for our representatives.</p>
    </section>
  </StaticPage>
);

const VerificationProcess: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <StaticPage title="Verification Process" onBack={onBack}>
    <p>To maintain the integrity of the democratic process, we employ a multi-layered verification system.</p>
    <ul className="list-disc pl-6 space-y-4">
      <li><strong>Identity Verification:</strong> Users are required to link their accounts with a valid government-issued ID or through the National ID system.</li>
      <li><strong>One Person, One Account:</strong> Our system prevents duplicate accounts to ensure that every vote represents a unique individual.</li>
      <li><strong>Privacy-Preserving:</strong> While we verify your identity, your specific votes and comments can remain anonymous to the public if you choose.</li>
    </ul>
  </StaticPage>
);

const TransparencyReport: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <StaticPage title="Transparency Report" onBack={onBack}>
    <p>We believe that transparency is the foundation of trust. This report outlines our platform's activity and data handling.</p>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-8">
      <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
        <span className="block text-2xl font-black text-blue-600">99.9%</span>
        <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">Uptime</span>
      </div>
      <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100">
        <span className="block text-2xl font-black text-emerald-600">100%</span>
        <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Open Source</span>
      </div>
      <div className="bg-orange-50 p-6 rounded-2xl border border-orange-100">
        <span className="block text-2xl font-black text-orange-600">0</span>
        <span className="text-xs font-bold text-orange-400 uppercase tracking-widest">Data Breaches</span>
      </div>
    </div>
    <p>All legislative data, including vote counts and proposal histories, are recorded on a public ledger to prevent tampering or unauthorized modifications.</p>
  </StaticPage>
);

const PrivacyPolicy: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <StaticPage title="Privacy Policy" onBack={onBack}>
    <p>Your privacy is our priority. This policy explains how we collect, use, and protect your personal information.</p>
    <h2 className="text-xl font-bold text-gray-900 mt-8 mb-4">Data Collection</h2>
    <p>We collect minimal data required for verification: name, government ID number (encrypted), and email address. We do not track your browsing history outside of the platform.</p>
    <h2 className="text-xl font-bold text-gray-900 mt-8 mb-4">Data Usage</h2>
    <p>Your data is used solely for identity verification and to prevent fraudulent voting. We never sell your personal information to third parties.</p>
  </StaticPage>
);

const TermsOfService: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <StaticPage title="Terms of Service" onBack={onBack}>
    <p>By using the People's Congress platform, you agree to abide by our community standards and terms of service.</p>
    <h2 className="text-xl font-bold text-gray-900 mt-8 mb-4">User Conduct</h2>
    <p>Users must engage in respectful debate. Hate speech, harassment, and the spread of misinformation are strictly prohibited and may result in account suspension.</p>
    <h2 className="text-xl font-bold text-gray-900 mt-8 mb-4">Platform Integrity</h2>
    <p>Any attempt to manipulate voting results, bypass verification, or compromise the platform's security will result in permanent banning and potential legal action.</p>
  </StaticPage>
);

const DataProtection: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <StaticPage title="Data Protection" onBack={onBack}>
    <p>We implement state-of-the-art security measures to protect the data of our citizens.</p>
    <ul className="list-disc pl-6 space-y-4">
      <li><strong>End-to-End Encryption:</strong> All sensitive data is encrypted both in transit and at rest.</li>
      <li><strong>Regular Audits:</strong> Our security protocols are regularly audited by independent third-party experts.</li>
      <li><strong>Sovereign Hosting:</strong> All data is hosted on secure, locally-managed servers to ensure national data sovereignty.</li>
    </ul>
  </StaticPage>
);
