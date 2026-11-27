import { ExtractedProductInfo } from './scraper';
import { RoomType, ProductPriority } from '../types';

/**
 * Converts a browser File/Blob to a base64 string without data prefix
 */
export async function fileToBase64(file: File | Blob): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const match = result.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        resolve({ mimeType: match[1], base64: match[2] });
      } else {
        resolve({ mimeType: file.type || 'image/jpeg', base64: result });
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts product details from one or more screenshots/images using Gemini 1.5 Flash Vision.
 */
export async function extractProductFromImages(
  images: (File | Blob)[],
  apiKey: string
): Promise<ExtractedProductInfo> {
  if (!apiKey || apiKey.trim().length < 10) {
    throw new Error('Para a IA analisar seus prints, insira sua chave da API do Gemini nas Configurações (é gratuita no Google AI Studio).');
  }

  if (!images || images.length === 0) {
    throw new Error('Nenhuma imagem enviada para análise.');
  }

  // Convert all images to Gemini inlineData parts
  const imageParts = await Promise.all(
    images.map(async (img) => {
      const { base64, mimeType } = await fileToBase64(img);
      return {
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: base64
        }
      };
    })
  );

  const promptText = `Você é um assistente especializado em montagem de casa nova e compras para noivos.
Analise com atenção a(s) imagem(ns) / prints anexados (que podem ser prints de lojas, anúncios, fichas técnicas, tabelas de medidas ou fotos de etiquetas).

Se houver mais de uma imagem (ex: um print com o preço e outro print com as especificações técnicas), CONSOLIDE todas as informações em um único produto.

Extraia as seguintes informações e responda ESTRITAMENTE em formato JSON com este schema:
{
  "name": "Nome limpo e amigável do produto (ex: Smart TV 55' Samsung Neo QLED 4K, Geladeira Frost Free Inverse 443L Brastemp)",
  "brand": "Nome da marca/fabricante (ex: Samsung, LG, Brastemp, Electrolux)",
  "estimatedPrice": número com o preço à vista ou principal encontrado na imagem (ou null se não houver preço no print),
  "room": "Sala de Estar" ou "Cozinha" ou "Quarto do Casal" ou "Banheiro" ou "Área de Serviço" ou "Escritório / Varanda" ou "Geral / Outros",
  "priority": "Essencial" ou "Alta" ou "Média" ou "Baixa",
  "specs": "Resumo das principais características técnicas em pontos separados por ' • ' (ex: 55 polegadas • 120Hz • Painel Neo QLED • 4x HDMI 2.1 • Voltagem 110V • Medidas 122x70cm)"
}

Regras:
1. "room": deduza pelo tipo do produto (TV/sofá -> Sala de Estar; geladeira/fogão/airfryer -> Cozinha; cama/armário -> Quarto do Casal; máquina de lavar -> Área de Serviço).
2. "priority": itens cruciais para morar (geladeira, fogão, cama, máquina de lavar) devem ser "Essencial".
3. "specs": seja conciso e foque no que mais importa para o casal (medidas, capacidade, voltagem, tecnologias).`;

  const contents = [
    {
      parts: [
        { text: promptText },
        ...imageParts
      ]
    }
  ];

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey.trim()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json"
      }
    })
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error('Erro na chamada Gemini Vision:', errorBody);
    throw new Error(`Falha na análise dos prints (${res.status}). Verifique se sua chave do Gemini é válida.`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('A IA não conseguiu interpretar as imagens enviadas.');
  }

  const parsed = JSON.parse(text);

  return {
    name: parsed.name || 'Produto Identificado',
    brand: parsed.brand || undefined,
    estimatedPrice: typeof parsed.estimatedPrice === 'number' ? parsed.estimatedPrice : undefined,
    room: (parsed.room as RoomType) || 'Sala de Estar',
    priority: (parsed.priority as ProductPriority) || 'Alta',
    specs: parsed.specs || undefined
  };
}
