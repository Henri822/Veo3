
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { GoogleGenAI } from "@google/genai";
import { cleanBase64 } from "../utils";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const createBlankImage = (width: number, height: number): string => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
  }
  return cleanBase64(canvas.toDataURL('image/png'));
};

export const generateStyleSuggestion = async (text: string): Promise<string> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Gere uma descrição visual cinematográfica curta (máx 10 palavras) para o texto "${text}". Foque em materiais, iluminação e ambiente. Forneça APENAS a descrição.`,
    });
    return response.text?.trim() || "";
  } catch (e) {
    console.error("Erro na sugestão:", e);
    return "";
  }
};

export const generateTextImage = async ({ text, style, typographyPrompt, referenceImage }: any): Promise<{ data: string, mimeType: string }> => {
  const ai = getAI();
  const parts: any[] = [];
  const typo = typographyPrompt?.trim() || "Bold, cinematic, high-quality typography.";

  if (referenceImage) {
    const [mimeTypePart, data] = referenceImage.split(';base64,');
    parts.push({
      inlineData: {
        data,
        mimeType: mimeTypePart.replace('data:', '')
      }
    });
    parts.push({ text: `Create an image featuring the text "${text}" in exactly this visual style. Style details: ${style}. Typography style: ${typo}. Ensure text is perfectly legible and centered.` });
  } else {
    parts.push({ text: `A cinematic high-resolution masterpiece showing the text "${text}". Visual style: ${style}. Typography: ${typo}. Perfect lighting, 8k, centered composition.` });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: { parts },
    config: {
      imageConfig: {
        aspectRatio: "16:9",
        imageSize: "1K"
      }
    }
  });

  const imgPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (!imgPart?.inlineData) {
    throw new Error("Não foi possível gerar a imagem. Tente um prompt diferente.");
  }

  return {
    data: imgPart.inlineData.data,
    mimeType: imgPart.inlineData.mimeType || 'image/png'
  };
};

export const generateTextVideo = async (
  text: string, 
  imageBase64: string, 
  imageMimeType: string, 
  style: string,
  onProgress?: (msg: string) => void
): Promise<string> => {
  const ai = getAI();
  const startImage = createBlankImage(1280, 720);
  const prompt = `Cinematic reveal: the text "${text}" emerges from darkness with ${style} effects. Smooth motion, professional VFX.`;

  onProgress?.("Iniciando motor cinematográfico...");
  
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt,
    image: {
      imageBytes: startImage,
      mimeType: 'image/png',
    },
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9',
      lastFrame: {
        imageBytes: cleanBase64(imageBase64),
        mimeType: imageMimeType
      }
    }
  });

  const loadingMessages = [
    "Renderizando rebatimento de luz...",
    "Simulando física de partículas...",
    "Ajustando vetores de movimento...",
    "Compondo camadas...",
    "Aplicando graduação de cor final...",
    "Otimizando para reprodução...",
    "Quase lá, polindo quadros..."
  ];
  let msgIndex = 0;

  while (!operation.done) {
    await sleep(8000); 
    onProgress?.(loadingMessages[msgIndex % loadingMessages.length]);
    msgIndex++;
    
    try {
      operation = await ai.operations.getVideosOperation({ operation: operation });
    } catch (e) {
      console.warn("Erro no polling (tentando novamente):", e);
    }
  }

  if (operation.error) {
    throw new Error(`Erro na geração de vídeo: ${operation.error.message}`);
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) {
    throw new Error("Falha ao recuperar link do vídeo.");
  }

  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  if (!response.ok) throw new Error("Não foi possível baixar o arquivo de vídeo do servidor.");
  
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};
