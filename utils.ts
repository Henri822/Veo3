
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

// @ts-ignore
import { GIFEncoder, quantize, applyPalette } from 'gifenc';

export const getRandomStyle = (): string => {
  const styles = [
    "formado por nuvens brancas fofas em um céu de verão azul profundo",
    "escrito em constelações brilhantes contra uma galáxia de nebulosa escura",
    "arranjado usando folhas coloridas de outono na grama verde úmida",
    "refletido em poças neon cyberpunk em uma rua chuvosa",
    "desenhado com espuma de latte art em uma xícara de café de cerâmica",
    "brilhando como runas mágicas antigas esculpidas em uma parede de caverna escura",
    "exibido em uma interface holográfica translúcida futurista",
    "esculpido em ouro surrealista derretido em uma paisagem desértica",
    "arranjado com engrenagens mecânicas intrincadas e maquinário steampunk",
    "formado por águas-vivas bioluminescentes no oceano profundo",
    "composto por fumaça colorida vibrante girando em um quarto escuro",
    "esculpido na casca de um carvalho antigo coberto de musgo",
    "feito de diamantes brilhantes espalhados em veludo preto"
  ];
  return styles[Math.floor(Math.random() * styles.length)];
};

export const cleanBase64 = (data: string): string => {
  return data.replace(/^data:.*,/, '');
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export const createGifFromVideo = async (videoUrl: string): Promise<Blob> => {
  if (typeof GIFEncoder !== 'function') {
    throw new Error("A biblioteca de GIF falhou ao carregar. Por favor, atualize a página.");
  }

  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = "anonymous";
    video.src = videoUrl;
    video.muted = true;
    
    video.onloadedmetadata = async () => {
      try {
        const duration = video.duration || 5; 
        const width = 400;
        let height = Math.floor((video.videoHeight / video.videoWidth) * width);
        if (height % 2 !== 0) height -= 1;

        const fps = 10;
        const totalFrames = Math.floor(duration * fps);
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        
        if (!ctx) throw new Error("Não foi possível obter o contexto do canvas");

        const gif = GIFEncoder();
        
        for (let i = 0; i < totalFrames; i++) {
          await new Promise(r => setTimeout(r, 0));

          const time = i / fps;
          video.currentTime = time;
          
          await new Promise<void>((r) => {
             const timeout = setTimeout(() => {
                video.removeEventListener('seeked', seekHandler);
                r();
             }, 1000);

             const seekHandler = () => {
               clearTimeout(timeout);
               video.removeEventListener('seeked', seekHandler);
               r();
             };
             video.addEventListener('seeked', seekHandler);
          });
          
          ctx.drawImage(video, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const { data } = imageData;
          
          const palette = quantize(data, 256);
          const index = applyPalette(data, palette);
          
          gif.writeFrame(index, width, height, { palette, delay: 1000 / fps });
        }
        
        gif.finish();
        const buffer = gif.bytes();
        resolve(new Blob([buffer], { type: 'image/gif' }));
      } catch (e) {
        console.error("Erro na geração do GIF:", e);
        reject(e);
      }
    };
    
    video.onerror = () => reject(new Error("Falha ao carregar vídeo"));
    video.load(); 
  });
};

export const TYPOGRAPHY_SUGGESTIONS = [
  { id: 'cinematic-3d', label: '3D Cinematográfico', prompt: 'Bold, dimensional 3D text with realistic lighting and shadows' },
  { id: 'neon-cyber', label: 'Neon Cyber', prompt: 'Glowing neon tube typography, cyberpunk aesthetic, vibrant bloom' },
  { id: 'elegant-serif', label: 'Serifa Elegante', prompt: 'Refined, high-contrast serif typography, luxury editorial look' },
  { id: 'bold-sans', label: 'Sans Negrito', prompt: 'Massive, heavy sans-serif typography, geometric and impactful' },
  { id: 'handwritten', label: 'Manuscrito', prompt: 'Organic, flowing handwritten brush script, artistic and personal' },
  { id: 'retro-80s', label: 'Retrô Anos 80', prompt: 'Chrome-plated, synthwave style typography with horizon lines and sparkles' },
  { id: 'liquid-metal', label: 'Metal Líquido', prompt: 'Fluid, melting chrome typography, surreal and reflective' },
  { id: 'botanical', label: 'Botânico', prompt: 'Typography intertwined with vines, flowers, and organic nature elements' },
];
