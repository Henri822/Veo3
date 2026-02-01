
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { GoogleGenAI } from "@google/genai";
import { cleanBase64 } from "../utils";

// Função segura para obter a chave de API, evitando quebra se o process.env estiver instável
const getApiKey = () => {
  if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
    return process.env.API_KEY;
  }
  return "";
};

const getAI = () => {
  const apiKey = getApiKey();
  return new GoogleGenAI({ apiKey });
};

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
    parts.push({ text: `Crie uma imagem contendo o texto "${text}" seguindo exatamente este estilo visual. Detalhes: ${style}. Tipografia: ${typo}. O texto deve estar legível e centralizado.` });
  } else {
    parts.push({ text: `Uma obra-prima cinematográfica de alta resolução mostrando o texto "${text}". Estilo: ${style}. Tipografia: ${typo}. Iluminação perfeita, 8k, centralizado.` });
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
    throw new Error("Não foi possível gerar a imagem. Verifique sua chave de API ou tente outro texto.");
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
  const apiKey = getApiKey();
  const startImage = createBlankImage(1280, 720);
  const prompt = `Revelação cinematográfica: o texto "${text}" emerge da escuridão com efeitos de ${style}. Movimento suave, VFX profissional.`;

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
    "Calculando rebatimento de luz...",
    "Simulando partículas...",
    "Processando movimento...",
    "Compondo camadas visuais...",
    "Finalizando cores...",
    "Quase pronto...",
  ];
  let msgIndex = 0;

  while (!operation.done) {
    await sleep(8000); 
    onProgress?.(loadingMessages[msgIndex % loadingMessages.length]);
    msgIndex++;
    
    try {
      operation = await ai.operations.getVideosOperation({ operation: operation });
    } catch (e) {
      console.warn("Polling retry...");
    }
  }

  if (operation.error) {
    throw new Error(`Erro no servidor de vídeo: ${operation.error.message}`);
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) {
    throw new Error("Link de vídeo não encontrado.");
  }

  // Busca o vídeo usando a chave de API correta
  const response = await fetch(`${downloadLink}&key=${apiKey}`);
  if (!response.ok) throw new Error("Erro ao baixar o arquivo de vídeo.");
  
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};
