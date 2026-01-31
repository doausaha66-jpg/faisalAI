import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Plus, 
  MessageSquare, 
  Image as ImageIcon, 
  Trash2, 
  User, 
  Bot, 
  Loader2, 
  Menu, 
  X,
  Paperclip,
  Maximize2,
  Sparkles,
  Zap
} from 'lucide-react';

const API_KEY = ""; // Kunci akan diisi secara otomatis oleh lingkungan
const TEXT_MODEL = "gemini-2.5-flash-preview-09-2025";
const IMAGE_MODEL = "imagen-4.0-generate-001";

const App = () => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Halo! Saya Faisal AI. Saya adalah asisten serba bisa yang siap membantu Anda dalam hal apa pun—mulai dari coding, menulis artikel, analisis data, hingga membuat gambar kreatif. Apa yang bisa saya bantu hari ini?' }
  ]);
  const [input, setInput] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [chatHistory, setChatHistory] = useState([
    { id: 1, title: 'Percakapan Baru' }
  ]);

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fungsi Exponential Backoff untuk API
  const fetchWithRetry = async (url, options, retries = 5, backoff = 1000) => {
    try {
      const response = await fetch(url, options);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, backoff));
        return fetchWithRetry(url, options, retries - 1, backoff * 2);
      }
      throw error;
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result);
        setSelectedImage(reader.result.split(',')[1]); // Base64 saja
      };
      reader.readAsDataURL(file);
    }
  };

  const generateImage = async (prompt) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:predict?key=${API_KEY}`;
    const payload = {
      instances: [{ prompt: prompt }],
      parameters: { sampleCount: 1 }
    };

    try {
      const result = await fetchWithRetry(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return `data:image/png;base64,${result.predictions[0].bytesBase64Encoded}`;
    } catch (error) {
      console.error("Gagal membuat gambar:", error);
      return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() && !selectedImage) return;

    const userMessage = { role: 'user', content: input, image: previewImage };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setPreviewImage(null);
    setIsLoading(true);

    try {
      let aiContent = "";
      
      // Deteksi jika user minta gambar
      const isRequestingImage = input.toLowerCase().includes("buatkan gambar") || input.toLowerCase().includes("generate image");

      if (isRequestingImage) {
        const imageUrl = await generateImage(input);
        if (imageUrl) {
          aiContent = "Tentu, ini adalah gambar yang saya buat berdasarkan permintaan Anda:";
          setMessages(prev => [...prev, { role: 'assistant', content: aiContent, generatedImage: imageUrl }]);
        } else {
          aiContent = "Maaf, saya mengalami kendala saat mencoba membuat gambar tersebut.";
          setMessages(prev => [...prev, { role: 'assistant', content: aiContent }]);
        }
      } else {
        // Teks atau Analisis Gambar
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent?key=${API_KEY}`;
        
        const contents = [{
          role: "user",
          parts: [
            { text: input || "Apa yang ada di gambar ini?" }
          ]
        }];

        if (selectedImage) {
          contents[0].parts.push({
            inlineData: { mimeType: "image/png", data: selectedImage }
          });
        }

        const payload = {
          contents: contents,
          systemInstruction: {
            parts: [{ text: "Nama Anda adalah Faisal AI. Anda adalah asisten AI yang sangat cerdas, serba bisa, dan berpengetahuan luas. Anda mampu membantu dalam segala hal, mulai dari pemrograman, penulisan kreatif, analisis data, hingga percakapan sehari-hari. Berikan jawaban dalam bahasa Indonesia yang ramah namun profesional. Jika diminta membuat gambar, beri tahu pengguna bahwa Anda sedang memprosesnya." }]
          }
        };

        const result = await fetchWithRetry(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        aiContent = result.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, saya tidak mendapatkan respon.";
        setMessages(prev => [...prev, { role: 'assistant', content: aiContent }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Maaf Tuan, terjadi kesalahan pada koneksi server Faisal AI. Mohon coba lagi nanti." }]);
    } finally {
      setIsLoading(false);
      setSelectedImage(null);
    }
  };

  return (
    <div className="flex h-screen bg-[#0d0d0d] text-zinc-100 font-sans overflow-hidden">
      
      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'w-72' : 'w-0'} bg-[#000] border-r border-zinc-800 transition-all duration-300 flex flex-col`}>
        <div className="p-4 flex flex-col h-full">
          <button 
            onClick={() => setMessages([{ role: 'assistant', content: 'Halo! Ada yang bisa Faisal AI bantu?' }])}
            className="flex items-center gap-3 w-full p-3 rounded-xl border border-zinc-700 hover:bg-zinc-800 transition-colors mb-6 font-medium text-sm"
          >
            <Plus size={18} /> Chat Baru
          </button>

          <div className="flex-1 overflow-y-auto space-y-2">
            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 mb-2">Riwayat Sesi</p>
            {chatHistory.map(chat => (
              <div key={chat.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-900 cursor-pointer group text-sm text-zinc-400">
                <MessageSquare size={16} />
                <span className="truncate">{chat.title}</span>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-900/50">
              <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-xs uppercase">TU</div>
              <div className="flex-1 truncate">
                <p className="text-xs font-bold">Akun Faisal AI</p>
                <p className="text-[10px] text-zinc-500">Pro Version</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative min-w-0">
        
        {/* Header */}
        <header className="p-4 flex items-center justify-between border-b border-zinc-800 bg-[#0d0d0d]/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-zinc-800 rounded-lg">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <Zap size={18} className="text-emerald-500 fill-emerald-500" />
              <h2 className="font-black tracking-tighter text-lg uppercase">Faisal AI</h2>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 rounded-full border border-zinc-800">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">V2.5 Online</span>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8">
          <div className="max-w-3xl mx-auto space-y-8">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : ''} animate-in fade-in slide-in-from-bottom-2 duration-500`}>
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 flex-shrink-0 flex items-center justify-center shadow-lg shadow-emerald-900/20">
                    <Bot size={18} className="text-white" />
                  </div>
                )}
                
                <div className={`max-w-[85%] group`}>
                  <div className={`p-4 rounded-2xl leading-relaxed text-[15px] ${
                    msg.role === 'user' 
                    ? 'bg-zinc-800 text-white rounded-tr-none' 
                    : 'bg-zinc-900/50 text-zinc-200 rounded-tl-none border border-zinc-800'
                  }`}>
                    {msg.image && (
                      <img src={msg.image} alt="User Upload" className="rounded-lg mb-3 max-w-full h-auto border border-zinc-700" />
                    )}
                    {msg.content}
                    {msg.generatedImage && (
                      <div className="mt-4 relative group/img">
                        <img src={msg.generatedImage} alt="Generated" className="rounded-xl w-full border border-zinc-700 shadow-2xl" />
                        <button className="absolute top-2 right-2 p-2 bg-black/50 backdrop-blur-md rounded-lg opacity-0 group-hover/img:opacity-100 transition-opacity">
                          <Maximize2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-600 mt-2 px-2 uppercase font-bold tracking-widest">
                    {msg.role === 'user' ? 'Anda' : 'Faisal AI'}
                  </p>
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-zinc-700 flex-shrink-0 flex items-center justify-center font-bold text-xs">
                    TU
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-4 animate-pulse">
                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex-shrink-0 flex items-center justify-center">
                  <Loader2 size={18} className="animate-spin text-zinc-500" />
                </div>
                <div className="h-12 bg-zinc-900/50 border border-zinc-800 w-32 rounded-2xl rounded-tl-none"></div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <footer className="p-4 md:p-8 bg-gradient-to-t from-[#0d0d0d] via-[#0d0d0d] to-transparent">
          <div className="max-w-3xl mx-auto">
            
            {previewImage && (
              <div className="mb-4 relative inline-block">
                <img src={previewImage} className="w-24 h-24 object-cover rounded-xl border-2 border-emerald-500 shadow-xl" />
                <button 
                  onClick={() => {setPreviewImage(null); setSelectedImage(null);}}
                  className="absolute -top-2 -right-2 bg-red-500 p-1 rounded-full text-white shadow-lg"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="relative group">
              <div className="absolute inset-0 bg-emerald-500/5 rounded-2xl blur-xl group-focus-within:bg-emerald-500/10 transition-all duration-500"></div>
              <div className="relative flex items-end gap-2 p-2 bg-zinc-900 border border-zinc-800 rounded-2xl focus-within:border-zinc-600 transition-all shadow-2xl">
                <input 
                  type="file" 
                  hidden 
                  ref={fileInputRef} 
                  accept="image/*" 
                  onChange={handleImageUpload}
                />
                <button 
                  type="button"
                  onClick={() => fileInputRef.current.click()}
                  className="p-3 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-xl transition-all"
                >
                  <Paperclip size={20} />
                </button>
                
                <textarea 
                  rows="1"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } }}
                  placeholder="Kirim pesan atau minta Faisal AI buatkan gambar..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-zinc-200 placeholder-zinc-600 py-3 resize-none max-h-48 scrollbar-hide"
                />

                <button 
                  type="submit"
                  disabled={isLoading || (!input.trim() && !selectedImage)}
                  className="p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 transition-all shadow-lg"
                >
                  {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                </button>
              </div>
            </form>
            <p className="text-[10px] text-center text-zinc-600 mt-4 uppercase tracking-[0.2em] font-black">
              Faisal AI - Powered by Super Intelligence
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
