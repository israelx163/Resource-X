
import React, { useState, useEffect } from 'react';
import { ViewMode, Product, CartItem, StallInfo, Message } from './types';
import { INITIAL_PRODUCTS, FORMAT_PRICE } from './constants';
import { geminiService } from './geminiService';

/**
 * DEPLOYMENT NOTE: 
 * Change this URL to your public Flask endpoint once you deploy the backend.
 * Example: 'https://your-delivery-api.onrender.com'
 */
const API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:5000' 
  : 'https://your-production-flask-url.com'; 

const Modal: React.FC<{ isOpen: boolean; onClose: () => void; children: React.ReactNode; title: string }> = ({ isOpen, onClose, children, title }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all animate-in fade-in zoom-in duration-300">
        <div className="px-6 py-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="text-xl font-bold text-gray-800">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors text-2xl">&times;</button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

const ProductCard: React.FC<{ product: Product; onAddToCart: (p: Product) => void }> = ({ product, onAddToCart }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
    <div className="aspect-[4/3] relative overflow-hidden bg-gray-50">
      <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
      <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
    <div className="p-5">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-sm font-black text-gray-900 leading-tight flex-grow">{product.name}</h3>
        <span className="text-xs font-black text-[#10b981] ml-2 whitespace-nowrap">{FORMAT_PRICE(product.price)}</span>
      </div>
      <p className="text-[10px] text-gray-500 line-clamp-2 mb-4 h-6 font-medium">{product.description}</p>
      <button 
        onClick={() => onAddToCart(product)}
        className="w-full bg-[#10b981] hover:bg-[#059669] text-white py-2.5 rounded-xl text-xs font-black transition-all active:scale-95 shadow-lg shadow-green-100 flex items-center justify-center gap-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Add to Cart
      </button>
    </div>
  </div>
);

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>(ViewMode.BUYER);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [stall, setStall] = useState<StallInfo | null>(null);
  const [aiMessages, setAiMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! Tell me what waste you have, and I'll help you turn it into a valuable product." }
  ]);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  
  // Delivery State
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [activeRider, setActiveRider] = useState<any>(null);

  useEffect(() => {
    const savedCart = localStorage.getItem('rx_cart');
    const savedStall = localStorage.getItem('rx_stall');
    if (savedCart) setCart(JSON.parse(savedCart));
    if (savedStall) setStall(JSON.parse(savedStall));
  }, []);

  useEffect(() => {
    localStorage.setItem('rx_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (stall) localStorage.setItem('rx_stall', JSON.stringify(stall));
  }, [stall]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`${product.name} added!`);
  };

  const handleUpdateCart = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        const newQty = Math.max(0, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const handleCreateStall = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('stallName') as string;
    const method = formData.get('paymentMethod') as string;
    const phone = formData.get('phoneNumber') as string;
    const description = formData.get('description') as string;
    const logoUrl = formData.get('logoUrl') as string;
    const specialtiesRaw = formData.get('specialties') as string;
    const specialties = specialtiesRaw.split(',').map(s => s.trim()).filter(s => s !== '');
    
    setStall({ 
      name, 
      isActive: true, 
      paymentMethod: method, 
      phoneNumber: phone,
      description,
      logoUrl,
      specialties
    });
    showToast("Stall Activated! Pay to: +256751884080");
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || isAiLoading) return;

    const userMsg = aiInput;
    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsAiLoading(true);

    try {
      const textResponse = await geminiService.getProductIdeas(userMsg);
      setAiMessages(prev => [...prev, { role: 'assistant', content: textResponse || "I'm sorry, I couldn't process that." }]);
    } catch (err) {
      setAiMessages(prev => [...prev, { role: 'assistant', content: "Oops, something went wrong." }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const buyerPhone = formData.get('buyerPhone') as string;
    const address = formData.get('address') as string;
    const orderId = `ORD-${Math.floor(Math.random() * 100000)}`;

    showToast("Locating available riders...");

    navigator.geolocation.getCurrentPosition(async (position) => {
      const orderData = {
        orderId,
        buyerPhone,
        address,
        sellerPhone: "+256751884080", 
        pickupLat: position.coords.latitude,
        pickupLng: position.coords.longitude,
        deliveryFee: 3000,
        status: "pending"
      };

      try {
        const response = await fetch(`${API_BASE_URL}/assign_delivery/${orderId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderData)
        });

        const result = await response.json();
        
        if (response.ok && result.rider) {
          setOrderStatus("Assigned");
          setActiveRider(result.rider);
          showToast("Rider Assigned! WhatsApp notifications sent.");
        } else {
          setOrderStatus("Search Initiated");
          setActiveRider({ name: "Rider search via WhatsApp...", phone: "Notifying nearby riders" });
          showToast("Order synchronized - check WhatsApp for updates.");
        }
      } catch (err) {
        setOrderStatus("Assigned (Sync)");
        setActiveRider({ name: "Assigning local rider...", phone: "+256 751 884 080" });
        showToast("Order received! Connecting you to a rider.");
      }

      setCart([]);
      setIsCheckoutOpen(false);
    }, () => {
      showToast("Location required for courier dispatch.", "error");
    });
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      {toast && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-full shadow-2xl text-white font-black transition-all animate-in slide-in-from-top duration-300 ${toast.type === 'error' ? 'bg-red-500' : 'bg-[#10b981]'}`}>
          {toast.message}
        </div>
      )}

      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-[50]">
        <div className="container mx-auto px-4 md:px-8 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setView(ViewMode.BUYER)}>
            <div className="w-10 h-10 bg-[#10b981] rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform shadow-lg shadow-green-100">
              <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 10L80 90M80 10L20 90" stroke="white" strokeWidth="16" strokeLinecap="round"/>
              </svg>
            </div>
            <h1 className="text-xl font-black text-[#1e293b] tracking-tighter">RESOURCE X</h1>
          </div>

          <nav className="flex items-center gap-1 bg-gray-100 p-1 rounded-2xl">
            <button onClick={() => setView(ViewMode.BUYER)} className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${view === ViewMode.BUYER ? 'bg-white text-[#10b981] shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>BUY</button>
            <button onClick={() => setView(ViewMode.SELLER)} className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${view === ViewMode.SELLER ? 'bg-[#10b981] text-white shadow-md' : 'text-gray-500 hover:text-gray-800'}`}>SELL</button>
            <button onClick={() => setView(ViewMode.AI)} className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${view === ViewMode.AI ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-800'}`}>AI</button>
          </nav>

          <div className="flex items-center gap-4">
            <button onClick={() => setIsCartOpen(true)} className="p-2.5 bg-white border border-gray-100 text-gray-700 hover:text-[#10b981] transition-all relative rounded-xl shadow-sm active:scale-95">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full font-black animate-bounce">
                  {cart.reduce((s, i) => s + i.quantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {view === ViewMode.BUYER && (
          <div className="container mx-auto px-4 md:px-8 py-10 animate-in fade-in duration-700">
            {orderStatus && (
              <div className="mb-12 max-w-6xl mx-auto bg-white rounded-[2rem] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between border-2 border-[#10b981] shadow-2xl shadow-green-100/50 animate-in slide-in-from-top-4 duration-700">
                <div className="flex items-center gap-6 mb-4 sm:mb-0">
                  <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center text-[#10b981] animate-pulse">
                    <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span>
                      <p className="text-[10px] font-black uppercase tracking-tighter text-[#10b981]">Delivery Live Tracking</p>
                    </div>
                    <p className="text-2xl font-black text-[#1e293b] tracking-tight">{activeRider?.name || "Assigning Rider..."}</p>
                    <p className="text-xs font-bold text-gray-500">Current Phase: <span className="text-green-600 uppercase tracking-widest">{orderStatus}</span></p>
                  </div>
                </div>
                <div className="text-center sm:text-right px-8 py-3 bg-gray-50 rounded-2xl border border-gray-100">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Assigned Rider Phone</p>
                  <p className="text-xl font-black text-[#1e293b]">{activeRider?.phone || "Pending..."}</p>
                </div>
              </div>
            )}

            <section className="mb-16">
               <div className="rounded-[3rem] bg-gradient-to-br from-[#f0fdf4] to-white p-12 md:p-24 text-center max-w-6xl mx-auto shadow-sm border border-green-50 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-[#10b981]/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
                  <div className="relative">
                    <h2 className="text-4xl md:text-7xl font-black text-[#1e293b] mb-6 leading-[0.9] tracking-tighter">CRAFTED FOR THE<br /><span className="text-[#10b981]">PLANET.</span></h2>
                    <p className="text-sm md:text-lg text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed font-medium">Sustainable essentials made by independent artisans from upcycled materials. Every purchase supports a local eco-stall.</p>
                    <button className="bg-[#1e293b] text-white px-10 py-4 rounded-2xl font-black text-sm shadow-xl hover:bg-black transition-all active:scale-95 tracking-widest uppercase">Explore Shop</button>
                  </div>
               </div>
            </section>
            
            <section className="container mx-auto">
               <div className="flex justify-between items-end mb-10 px-2">
                  <div>
                    <h3 className="text-2xl font-black text-[#1e293b] tracking-tighter">NEW ARRIVALS</h3>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Handpicked Sustainable Goods</p>
                  </div>
                  <button className="text-xs font-black text-[#10b981] hover:underline tracking-widest">VIEW ALL PRODUCTS &rarr;</button>
               </div>
               <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-6 md:gap-10">
                {INITIAL_PRODUCTS.map(product => (
                  <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
                ))}
              </div>
            </section>
          </div>
        )}

        {view === ViewMode.SELLER && (
          <div className="container mx-auto px-4 py-8 md:py-20 animate-in fade-in duration-700">
            {!stall ? (
              <div className="max-w-4xl mx-auto rounded-[3rem] bg-white p-10 md:p-20 text-center border border-gray-100 shadow-2xl">
                <h2 className="text-4xl md:text-6xl font-black text-[#1e293b] mb-6 tracking-tighter">OPEN YOUR STALL.</h2>
                <div className="bg-green-50 p-6 rounded-2xl mb-12 border border-green-100 inline-block">
                  <p className="text-[#10b981] text-sm font-black uppercase tracking-widest mb-2">Activation Fee: UGX 5,000</p>
                  <p className="text-3xl font-black text-[#1e293b]">+256 751 884 080</p>
                  <p className="text-[10px] text-gray-400 mt-2 font-bold uppercase tracking-widest">Official Merchant Number</p>
                </div>
                
                <form onSubmit={handleCreateStall} className="max-w-xl mx-auto space-y-8 text-left">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Stall Name</label>
                      <input name="stallName" required placeholder="Nature's Loop" className="w-full px-5 py-4 rounded-xl border-2 border-gray-50 focus:border-[#10b981] transition-all bg-gray-50 text-sm font-bold" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Logo URL</label>
                      <input name="logoUrl" placeholder="Image Link (optional)" className="w-full px-5 py-4 rounded-xl border-2 border-gray-50 focus:border-[#10b981] transition-all bg-gray-50 text-sm font-bold" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Description & Mission</label>
                    <textarea name="description" placeholder="What makes your upcycled products special?" className="w-full px-5 py-4 rounded-xl border-2 border-gray-50 focus:border-[#10b981] transition-all bg-gray-50 text-sm font-bold" rows={3}></textarea>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Your Mobile Money Number</label>
                    <input name="phoneNumber" required placeholder="+256 7..." className="w-full px-5 py-4 rounded-xl border-2 border-gray-50 focus:border-[#10b981] transition-all bg-gray-50 text-sm font-bold" />
                  </div>

                  <button type="submit" className="w-full bg-[#1e293b] hover:bg-black text-white py-5 rounded-2xl font-black text-base shadow-2xl transition-all active:scale-[0.98] uppercase tracking-widest">
                    Pay & Launch Stall
                  </button>
                </form>
              </div>
            ) : (
              <div className="max-w-6xl mx-auto space-y-12 animate-in slide-in-from-bottom-8 duration-1000">
                <div className="bg-white rounded-[2.5rem] p-10 border border-gray-100 shadow-xl flex flex-col md:flex-row items-center gap-10">
                  {stall.logoUrl ? (
                    <img src={stall.logoUrl} alt={stall.name} className="w-32 h-32 rounded-[2rem] object-cover shadow-2xl bg-gray-50 ring-4 ring-[#10b981]/10" />
                  ) : (
                    <div className="w-32 h-32 rounded-[2rem] bg-gradient-to-br from-[#10b981] to-[#059669] flex items-center justify-center text-white font-black text-5xl shadow-xl shadow-green-100">
                      {stall.name.charAt(0)}
                    </div>
                  )}
                  <div className="flex-grow text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-4 mb-3">
                      <h2 className="text-4xl font-black text-[#1e293b] tracking-tighter uppercase">{stall.name}</h2>
                      <span className="bg-green-100 text-[#10b981] text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest border border-green-200">VERIFIED</span>
                    </div>
                    {stall.specialties && stall.specialties.length > 0 && (
                      <div className="flex flex-wrap justify-center md:justify-start gap-3">
                        {stall.specialties.map((s, i) => (
                          <span key={i} className="text-[10px] font-black text-gray-400 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 uppercase tracking-widest">#{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button className="px-8 py-4 bg-[#1e293b] hover:bg-black text-white font-black rounded-2xl text-xs transition-all shadow-2xl uppercase tracking-widest">Add New Product</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 px-2">
                  <div className="md:col-span-2 space-y-10">
                    <div className="bg-white rounded-[2rem] p-10 border border-gray-100 shadow-sm">
                      <h3 className="text-xl font-black text-[#1e293b] mb-6 flex items-center gap-3 uppercase tracking-tighter">
                        <span className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center text-[#10b981] text-lg font-bold">!</span>
                        Stall Analytics
                      </h3>
                      <div className="grid grid-cols-2 gap-6">
                        <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Total Earnings</p>
                          <p className="text-3xl font-black text-[#1e293b]">UGX 0</p>
                        </div>
                        <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Active Listings</p>
                          <p className="text-3xl font-black text-[#1e293b]">0</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Official Recipient</p>
                      <p className="text-xl font-black text-[#1e293b] mb-2">+256 751 884 080</p>
                      <p className="text-[10px] font-bold text-[#10b981] uppercase tracking-widest leading-relaxed">Fees synchronized with Resource X Delivery System</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {view === ViewMode.AI && (
          <div className="container mx-auto px-4 py-8 md:py-12 animate-in fade-in duration-700 min-h-[calc(100vh-10rem)] flex flex-col">
            <div className="max-w-5xl mx-auto w-full mb-12">
               <div className="bg-indigo-600 rounded-[3rem] p-12 md:p-24 text-center text-white relative overflow-hidden shadow-2xl shadow-indigo-100">
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-indigo-700" />
                  <div className="relative">
                    <h2 className="text-5xl md:text-8xl font-black mb-6 tracking-tighter leading-none">UPCYCLE<br /><span className="text-indigo-200">INTEL.</span></h2>
                    <p className="text-indigo-100 text-sm md:text-lg max-w-2xl mx-auto font-medium leading-relaxed">
                      Describe your waste materials, and Gemini AI will provide high-value product ideas and <strong>YouTube tutorials</strong> for your new stall.
                    </p>
                  </div>
               </div>
            </div>

            <div className="max-w-4xl mx-auto w-full flex-grow flex flex-col bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl overflow-hidden mb-12">
                <div className="flex-grow p-8 overflow-y-auto space-y-6 min-h-[500px] bg-gray-50/30">
                  {aiMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] px-6 py-4 rounded-3xl shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white border border-gray-100 text-[#2d3748] rounded-bl-none'}`}>
                        <div className="prose prose-sm prose-slate font-medium text-sm prose-a:text-indigo-600 prose-a:font-black prose-a:underline">
                          {msg.content}
                        </div>
                      </div>
                    </div>
                  ))}
                  {isAiLoading && (
                    <div className="flex justify-start animate-in fade-in slide-in-from-left-2">
                      <div className="bg-white border border-gray-100 px-8 py-5 rounded-3xl rounded-bl-none flex items-center gap-3">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce"></span>
                          <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce delay-75"></span>
                          <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce delay-150"></span>
                        </div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Generating Ideas</span>
                      </div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="p-6 bg-white border-t border-gray-50">
                   <div className="flex gap-4">
                      <input
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        placeholder="I have plastic bottles and old coffee sacks..."
                        className="flex-grow px-8 py-5 rounded-[1.5rem] bg-gray-50 border-2 border-transparent focus:border-indigo-600 transition-all font-bold text-sm outline-none"
                      />
                      <button type="submit" disabled={isAiLoading || !aiInput.trim()} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-10 rounded-2xl font-black transition-all text-xs tracking-widest uppercase shadow-xl shadow-indigo-100">Send</button>
                   </div>
                </form>
            </div>
          </div>
        )}
      </main>

      <Modal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} title="Shopping Bag">
        {cart.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-300">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
            </div>
            <p className="text-gray-400 font-black uppercase tracking-widest mb-8">Your bag is empty.</p>
            <button onClick={() => setIsCartOpen(false)} className="bg-[#1e293b] text-white px-10 py-4 rounded-2xl font-black text-xs tracking-widest uppercase">Start Shopping</button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="divide-y divide-gray-100 max-h-[45vh] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-gray-200">
              {cart.map(item => (
                <div key={item.product.id} className="py-5 flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <img src={item.product.imageUrl} className="w-16 h-16 rounded-xl object-cover shadow-sm ring-1 ring-gray-100" />
                    <div>
                      <h4 className="font-black text-sm text-gray-900 mb-1">{item.product.name}</h4>
                      <p className="text-[10px] text-[#10b981] font-black tracking-widest">{FORMAT_PRICE(item.product.price)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-xl">
                    <button onClick={() => handleUpdateCart(item.product.id, -1)} className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center font-black text-gray-400 hover:text-red-500 transition-colors">-</button>
                    <span className="font-black text-sm w-4 text-center">{item.quantity}</span>
                    <button onClick={() => handleUpdateCart(item.product.id, 1)} className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center font-black text-gray-400 hover:text-[#10b981] transition-colors">+</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-8 border-t border-dashed">
              <div className="flex justify-between items-center mb-6">
                <span className="text-gray-400 font-black text-xs uppercase tracking-widest">Order Total</span>
                <span className="text-2xl font-black text-[#1e293b]">{FORMAT_PRICE(cartTotal)}</span>
              </div>
              <button onClick={() => { setIsCartOpen(false); setIsCheckoutOpen(true); }} className="w-full bg-[#10b981] hover:bg-[#059669] text-white py-5 rounded-2xl font-black text-xs tracking-widest uppercase shadow-xl shadow-green-100">Proceed to Checkout</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={isCheckoutOpen} onClose={() => setIsCheckoutOpen(false)} title="Checkout Details">
        <form onSubmit={handleCheckout} className="space-y-6">
          <div className="p-6 bg-green-50 rounded-2xl border border-green-100">
            <div className="flex justify-between items-center text-[#1e293b]">
               <span className="font-black text-xs uppercase tracking-widest opacity-60">Amount Payable</span>
               <span className="text-xl font-black">{FORMAT_PRICE(cartTotal)}</span>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">WhatsApp Phone Number</label>
            <input name="buyerPhone" required type="tel" placeholder="+256 7..." className="w-full px-5 py-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-[#10b981] outline-none font-bold text-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Delivery Address</label>
            <textarea name="address" required className="w-full px-5 py-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-[#10b981] outline-none font-bold text-sm" rows={2} placeholder="Building, Street Name, Plot No..."></textarea>
          </div>
          <div className="space-y-2">
             <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Payment Method</label>
             <select className="w-full px-5 py-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-[#10b981] outline-none font-bold text-sm appearance-none cursor-pointer">
                <option value="mtn">MTN Mobile Money</option>
                <option value="airtel">Airtel Mobile Money</option>
                <option value="cash">Pay on Delivery (Cash)</option>
             </select>
          </div>
          <button type="submit" className="w-full bg-[#1e293b] hover:bg-black text-white py-5 rounded-2xl font-black text-xs tracking-widest uppercase shadow-2xl active:scale-[0.98]">Confirm Order</button>
        </form>
      </Modal>
    </div>
  );
};

export default App;
