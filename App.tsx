
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from './types';
import { generateTextImage, generateTextVideo, generateStyleSuggestion } from './services/geminiService';
import { getRandomStyle, fileToBase64, TYPOGRAPHY_SUGGESTIONS, createGifFromVideo } from './utils';
import { Loader2, Paintbrush, Play, Type, Sparkles, Image as ImageIcon, X, Upload, Download, FileType, Wand2, Volume2, VolumeX, ChevronLeft, ChevronRight, ArrowLeft, Video as VideoIcon, Key } from 'lucide-react';

interface Video {
  id: string;
  title: string;
  videoUrl: string;
  description: string;
}

const staticFilesUrl = 'https://www.gstatic.com/aistudio/starter-apps/type-motion/';

export const MOCK_VIDEOS: Video[] = [
  {
    id: '1',
    title: "Formações de Nuvens",
    videoUrl: staticFilesUrl + 'clouds_v2.mp4',
    description: "Texto formado por nuvens brancas fofas em um céu azul profundo de verão.",
  },
  {
    id: '2',
    title: "Fogo Elemental",
    videoUrl: staticFilesUrl + 'fire_v2.mp4',
    description: "Chamas irrompem em texto em um ambiente árido e seco.",
  },
  {
    id: '3',
    title: "Fumaça Mística",
    videoUrl: staticFilesUrl + 'smoke_v2.mp4',
    description: "Uma onda repentina de fumaça girando para revelar o texto.",
  },
  {
    id: '4',
    title: "Explosão de Água",
    videoUrl: staticFilesUrl + 'water_v2.mp4',
    description: "Uma parede de água perfurando o texto com poder.",
  },
];

const ApiKeyDialog: React.FC<{ isOpen: boolean; onClose: () => void; onSelect: () => void }> = ({ isOpen, onClose, onSelect }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-stone-100 dark:border-zinc-800 animate-in zoom-in-95 duration-300">
        <div className="p-6">
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center mb-4">
            <Key className="text-amber-600 dark:text-amber-500" size={24} />
          </div>
          <h2 className="text-xl font-bold text-stone-900 dark:text-white mb-2">Chave de API Paga Necessária</h2>
          <p className="text-stone-500 dark:text-stone-400 text-sm leading-relaxed mb-6">
            Para usar os modelos de geração de vídeo cinematográfico (como o Veo), você deve selecionar uma chave de API de um projeto do Google Cloud com 
            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-stone-900 dark:text-stone-100 underline decoration-stone-300 hover:decoration-stone-900 font-medium ml-1">faturamento ativado</a>. 
          </p>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 px-4 rounded-xl text-sm font-bold text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors">Cancelar</button>
            <button onClick={onSelect} className="flex-1 py-3 px-4 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-sm font-bold shadow-lg hover:bg-stone-800 dark:hover:bg-white transition-all flex items-center justify-center gap-2">Selecionar Chave</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const HeroCarousel: React.FC<{ forceMute: boolean }> = ({ forceMute }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const video = MOCK_VIDEOS[currentIndex];

  useEffect(() => { if (forceMute) setIsMuted(true); }, [forceMute]);

  const handleNext = useCallback(() => setCurrentIndex((prev) => (prev + 1) % MOCK_VIDEOS.length), []);
  const handlePrev = useCallback(() => setCurrentIndex((prev) => (prev - 1 + MOCK_VIDEOS.length) % MOCK_VIDEOS.length), []);

  return (
    <div className="absolute inset-0 bg-black group">
      <video key={video.id} src={video.videoUrl} className="w-full h-full object-cover" autoPlay muted={isMuted} playsInline onEnded={handleNext} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 p-8 w-full text-white pointer-events-none">
        <div className="animate-in slide-in-from-bottom-2 fade-in duration-700">
          <h3 className="text-xl md:text-2xl font-bold mb-2">{video.title}</h3>
          <p className="text-xs md:text-sm text-stone-300 opacity-90">{video.description}</p>
        </div>
      </div>
      <button onClick={() => setIsMuted(!isMuted)} className="absolute top-6 right-6 p-3 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 z-20 transition-all">
        {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>
      <div className="absolute inset-y-0 left-0 flex items-center px-4 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={handlePrev} className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-white hover:text-black transition-all">
          <ChevronLeft size={28} />
        </button>
      </div>
      <div className="absolute inset-y-0 right-0 flex items-center px-4 opacity-0 group-hover:opacity-100 transition-opacity">
         <button onClick={handleNext} className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-white hover:text-black transition-all">
          <ChevronRight size={28} />
        </button>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [viewMode, setViewMode] = useState<'gallery' | 'create'>('gallery');
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [inputText, setInputText] = useState("");
  const [inputStyle, setInputStyle] = useState("");
  const [typographyPrompt, setTypographyPrompt] = useState("");
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isGifGenerating, setIsGifGenerating] = useState(false);
  const [isSuggestingStyle, setIsSuggestingStyle] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state === AppState.GENERATING_IMAGE || state === AppState.GENERATING_VIDEO || state === AppState.PLAYING) {
      setViewMode('create');
    }
  }, [state]);

  const handleSelectKey = async () => {
    setShowKeyDialog(false);
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      if (viewMode === 'gallery') setViewMode('create');
    }
  };

  const handleMainCta = async () => {
    const isKeySelected = await window.aistudio?.hasSelectedApiKey?.();
    if (!isKeySelected && window.aistudio) {
      setShowKeyDialog(true);
    } else {
      setViewMode('create');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const startProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const keySelected = await window.aistudio?.hasSelectedApiKey?.();
    if (!keySelected && window.aistudio) {
      setShowKeyDialog(true);
      return;
    }

    setState(AppState.GENERATING_IMAGE);
    setIsGifGenerating(false);
    if (videoSrc?.startsWith('blob:')) URL.revokeObjectURL(videoSrc);
    setVideoSrc(null);
    setImageSrc(null);
    
    const styleToUse = inputStyle.trim() || getRandomStyle();
    setStatusMessage(`Desenhando "${inputText}"...`);

    try {
      const { data: b64Image, mimeType } = await generateTextImage({
        text: inputText, 
        style: styleToUse,
        typographyPrompt: typographyPrompt,
        referenceImage: referenceImage || undefined
      });

      setImageSrc(`data:${mimeType};base64,${b64Image}`);
      setState(AppState.GENERATING_VIDEO);
      
      const videoUrl = await generateTextVideo(
        inputText, 
        b64Image, 
        mimeType, 
        styleToUse,
        (msg) => setStatusMessage(msg)
      );
      
      setVideoSrc(videoUrl);
      setState(AppState.PLAYING);
    } catch (err: any) {
      console.error("Erro no processo:", err);
      const msg = err.message || "";
      if (msg.includes("Requested entity was not found") || msg.includes("404") || msg.includes("permission")) {
        setShowKeyDialog(true);
        setState(AppState.IDLE);
      } else {
        setStatusMessage(msg || "Algo deu errado.");
        setState(AppState.ERROR);
      }
    }
  };

  const renderAppContent = () => {
    if (state === AppState.ERROR) {
       return (
        <div className="flex flex-col items-center justify-center space-y-6 h-full p-8 text-center animate-in zoom-in-95">
          <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-6 py-4 rounded-xl border border-red-100 dark:border-red-900/30 max-w-md shadow-sm">
            <p className="font-medium">Falha na Geração</p>
            <p className="text-sm mt-1">{statusMessage}</p>
          </div>
          <button onClick={() => setState(AppState.IDLE)} className="px-8 py-3 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-medium rounded-full shadow-lg">Tentar Novamente</button>
        </div>
      );
    }

    if (state === AppState.GENERATING_IMAGE || state === AppState.GENERATING_VIDEO || state === AppState.PLAYING) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 md:p-8 bg-stone-50 dark:bg-zinc-950">
          <div className={`flex items-center gap-3 px-5 py-2 rounded-full mb-6 transition-all duration-500 ${state === AppState.PLAYING ? 'opacity-0 h-0 mb-0 overflow-hidden' : 'bg-white dark:bg-zinc-900 shadow-sm border dark:border-zinc-800'}`}>
             <Loader2 size={16} className="animate-spin text-stone-400" />
             <span className="text-sm font-medium text-stone-600 dark:text-stone-300 uppercase tracking-wide">{statusMessage}</span>
          </div>
          <div className="relative w-full max-w-6xl aspect-video bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl ring-1 ring-stone-900/5 dark:ring-white/10 group">
            {state === AppState.GENERATING_IMAGE && !imageSrc && (
              <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
                 <Loader2 size={32} className="animate-spin text-stone-300" />
                 <p className="text-stone-400 text-sm">Desenhando Tipografia...</p>
              </div>
            )}
            {imageSrc && !videoSrc && <img src={imageSrc} className="w-full h-full object-cover animate-in fade-in duration-1000" />}
            {videoSrc && <video src={videoSrc} autoPlay loop playsInline controls className="w-full h-full object-cover animate-in fade-in duration-1000" />}
          </div>
          {state === AppState.PLAYING && (
            <div className="w-full max-w-6xl mt-6 flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom-4">
              <button onClick={() => setState(AppState.IDLE)} className="flex items-center gap-2 px-6 py-3 text-stone-500 hover:text-stone-900 dark:hover:text-white transition-all font-bold text-sm uppercase tracking-wide group">
                <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" /> Criar Outro
              </button>
              <div className="flex gap-3">
               <button onClick={async () => {
                 if (!videoSrc) return;
                 setIsGifGenerating(true);
                 try {
                   const blob = await createGifFromVideo(videoSrc);
                   const url = URL.createObjectURL(blob);
                   const a = document.createElement('a'); a.href = url; a.download = `typemotion-${Date.now()}.gif`; a.click();
                   URL.revokeObjectURL(url);
                 } finally { setIsGifGenerating(false); }
               }} disabled={isGifGenerating} className="px-5 py-3 bg-white dark:bg-zinc-900 border dark:border-zinc-700 font-bold rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50 text-sm">
                {isGifGenerating ? <Loader2 size={16} className="animate-spin" /> : <FileType size={16} />} GIF
              </button>
               <button onClick={() => {
                 if (!videoSrc) return;
                 const a = document.createElement('a'); a.href = videoSrc; a.download = `typemotion-${Date.now()}.mp4`; a.click();
               }} className="px-6 py-3 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-bold rounded-xl shadow-xl flex items-center gap-2 text-sm">
                <Download size={16} /> Baixar MP4
              </button>
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="h-full overflow-y-auto p-6 md:p-8 bg-white dark:bg-zinc-950 custom-scrollbar">
        <h2 className="text-2xl font-bold text-stone-900 dark:text-white mb-6">Criar Novo</h2>
        <form onSubmit={startProcess} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-stone-400 uppercase tracking-wider flex items-center gap-2"><Type size={14} /> Conteúdo</label>
                <input type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="Digite o texto..." maxLength={40} className="w-full bg-stone-50 dark:bg-zinc-900 border dark:border-zinc-800 rounded-xl px-4 py-3 text-lg font-medium focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-100 transition-all text-stone-900 dark:text-white" required />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-wider flex items-center gap-2"><Wand2 size={14} /> Direção de Arte</label>
                  <button type="button" onClick={async () => {
                    setIsSuggestingStyle(true);
                    const suggestion = await generateStyleSuggestion(inputText);
                    if (suggestion) setInputStyle(suggestion);
                    setIsSuggestingStyle(false);
                  }} disabled={!inputText.trim() || isSuggestingStyle} className="text-xs font-medium text-stone-500 hover:text-stone-900 flex items-center gap-1 disabled:opacity-50 transition-colors">
                      {isSuggestingStyle ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} {isSuggestingStyle ? 'Pensando...' : 'Sugerir'}
                  </button>
                </div>
                <textarea value={inputStyle} onChange={(e) => setInputStyle(e.target.value)} placeholder="ex: 'Feito de nuvens em um céu azul'..." className="w-full bg-stone-50 dark:bg-zinc-900 border dark:border-zinc-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-stone-900 resize-none h-24 text-stone-900 dark:text-white" />
              </div>
            </div>
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-stone-400 uppercase tracking-wider flex items-center gap-2"><Paintbrush size={14} /> Tipografia</label>
                <textarea value={typographyPrompt} onChange={(e) => setTypographyPrompt(e.target.value)} placeholder="Estilo da fonte..." className="w-full bg-stone-50 dark:bg-zinc-900 border dark:border-zinc-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-stone-900 resize-none h-24 text-stone-900 dark:text-white" />
                <div className="flex flex-wrap gap-1.5">
                  {TYPOGRAPHY_SUGGESTIONS.slice(0, 4).map((opt) => (
                    <button key={opt.id} type="button" onClick={() => setTypographyPrompt(opt.prompt)} className="px-2 py-1 bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 text-stone-600 dark:text-stone-300 text-[10px] font-medium rounded-md border dark:border-zinc-700">{opt.label}</button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-stone-400 uppercase tracking-wider flex items-center gap-2"><ImageIcon size={14} /> Imagem de Ref.</label>
                <div className="flex items-center gap-3">
                   <button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 border border-dashed dark:border-zinc-700 rounded-xl h-10 flex items-center justify-center gap-2 text-stone-500 hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer text-xs transition-all"><Upload size={14} /> Enviar</button>
                  <input type="file" ref={fileInputRef} onChange={async (e) => { const file = e.target.files?.[0]; if (file) setReferenceImage(await fileToBase64(file)); }} accept="image/*" className="sr-only" />
                   {referenceImage && (
                    <div className="h-10 w-10 relative rounded overflow-hidden border dark:border-zinc-700 group">
                       <img src={referenceImage} className="w-full h-full object-cover" />
                       <button type="button" onClick={() => setReferenceImage(null)} className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><X size={12} className="text-white" /></button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <button type="submit" disabled={!inputText.trim() || state !== AppState.IDLE} className="w-full py-4 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-bold rounded-xl shadow-xl hover:bg-stone-800 dark:hover:bg-white transition-all active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-50">
            <Play size={18} className="fill-current" /> GERAR
          </button>
        </form>
      </div>
    );
  };

  const isFlip = viewMode === 'create';

  return (
    <div className="min-h-screen w-full flex flex-col bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-stone-100 font-sans transition-colors duration-500 overflow-x-hidden">
      <ApiKeyDialog isOpen={showKeyDialog} onClose={() => setShowKeyDialog(false)} onSelect={handleSelectKey} />
      <div className="flex-1 flex items-center justify-center p-4 lg:p-6 overflow-hidden">
        <div className={`transition-all duration-1000 w-full flex flex-col lg:flex-row items-center justify-center ${isFlip ? 'max-w-6xl' : 'max-w-7xl gap-8 lg:gap-16'}`}>
          <div className={`flex flex-col justify-center space-y-6 lg:space-y-8 z-10 transition-all duration-1000 ${isFlip ? 'max-h-0 opacity-0 lg:w-0' : 'max-h-[1000px] opacity-100 lg:w-5/12'}`}>
             <div className="min-w-[300px] lg:w-[480px]">
                <div className="space-y-4">
                  <div className="font-bold text-xl tracking-tight text-stone-900 dark:text-white flex items-center gap-2">
                      <div className="w-8 h-8 bg-stone-900 dark:bg-white rounded-lg flex items-center justify-center"><span className="text-white dark:text-stone-900 text-xs font-serif italic">T</span></div> TypeMotion
                  </div>
                  <h1 className="text-4xl lg:text-5xl font-bold tracking-tight leading-tight">Tipografia <br/> <span className="text-stone-400 dark:text-zinc-600">Cinematográfica</span></h1>
                  <p className="text-lg text-stone-500 dark:text-stone-400 leading-relaxed max-w-md">Crie animações de texto 3D deslumbrantes usando inteligência artificial. Transforme palavras simples em obras-primas.</p>
               </div>
               <div className="pt-8">
                  <button onClick={handleMainCta} className="px-8 py-4 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-lg font-bold rounded-xl shadow-xl hover:bg-stone-800 dark:hover:bg-white transition-all active:scale-95 flex items-center gap-3"><VideoIcon size={20} /> Crie o seu</button>
               </div>
             </div>
          </div>
          <div className={`relative z-20 [perspective:2000px] transition-all duration-1000 ${isFlip ? 'w-full h-[80vh]' : 'w-full lg:w-7/12 h-[500px] lg:h-[600px]'}`}>
             <div className={`relative w-full h-full transition-all duration-1000 [transform-style:preserve-3d] shadow-2xl rounded-3xl ${isFlip ? '[transform:rotateY(180deg)]' : ''}`}>
                <div className="absolute inset-0 w-full h-full [backface-visibility:hidden] bg-black rounded-3xl overflow-hidden"><HeroCarousel forceMute={isFlip} /></div>
                <div className="absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] bg-white dark:bg-zinc-950 rounded-3xl overflow-hidden">
                   <button onClick={() => setViewMode('gallery')} className="absolute top-4 right-4 z-50 p-2 bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 text-stone-500 rounded-full transition-colors"><X size={20} /></button>
                   {renderAppContent()}
                </div>
             </div>
          </div>
        </div>
      </div>
      <footer className="w-full py-6 text-center text-xs text-stone-400 dark:text-zinc-600 font-medium">
        <a href="https://x.com/_henri_vinicius_" target="_blank" rel="noopener noreferrer" className="hover:text-stone-600 dark:hover:text-stone-300 transition-colors">Criado por @_henri_vinicius_</a>
      </footer>
    </div>
  );
};

export default App;
