import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Bot, X, Send, Sparkles, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import type { Product, Sale, User } from '../types';

interface AiAssistantProps {
  user: User;
  products: Product[];
  sales: Sale[];
}

interface Message {
  id: number;
  sender: 'bot' | 'user';
  text: string;
  engine?: 'gemini' | 'local';
}

export default function AiAssistant({ user }: AiAssistantProps) {
  const initialGreeting = (): Message => ({
    id: 1,
    sender: 'bot',
    text: `¡Hola ${user.nombre}! Soy Navy, tu asistente en Librería Lider. Puedo analizar el balance de hoy, pagos en Efectivo/QR, gastos, stock crítico, clientes y proveedores en tiempo real. ¿En qué te ayudo?`,
  });

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<Message[]>([initialGreeting()]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, isOpen]);

  const sendMessage = async (textToSend: string) => {
    const cleanText = textToSend.trim();
    if (!cleanText || loading) return;

    const userMsg: Message = { id: Date.now(), sender: 'user', text: cleanText };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);

    try {
      const history = updatedMessages
        .slice(1, -1)
        .slice(-6)
        .map((m) => ({
          role: m.sender === 'user' ? ('user' as const) : ('model' as const),
          text: m.text,
        }));

      const res = await api.chatWithNavy({
        message: cleanText,
        history,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: res.reply,
          engine: res.engine,
        },
      ]);
    } catch (err) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : 'No pude conectarme con el servidor en este momento.';
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: `Error: ${errorMsg}`,
          engine: 'local',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([initialGreeting()]);
  };

  const quickPrompts = [
    { label: 'Balance de hoy', prompt: '¿Cuál es el balance de caja de hoy?' },
    { label: 'Stock bajo', prompt: '¿Qué materiales tienen poco stock y a qué proveedor debo pedir?' },
    { label: 'Efectivo vs QR', prompt: 'Muéstrame el desglose de pagos en Efectivo vs QR' },
    { label: 'Top ventas', prompt: '¿Cuáles son los productos más vendidos?' },
    { label: 'Resumen', prompt: 'Dame un resumen ejecutivo de la librería hoy' },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 bg-[#0F172A] hover:bg-[#2563EB] text-white px-4 py-3 rounded-full shadow-xl font-bold text-xs transition transform hover:scale-105 border border-white/10"
        >
          <Bot className="w-4 h-4 text-[#93C5FD]" />
          <span>Navy IA</span>
        </button>
      ) : (
        <div className="bg-white w-80 sm:w-96 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
          {/* Encabezado Navy */}
          <div className="bg-[#0F172A] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#2563EB] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold tracking-tight flex items-center gap-1.5">
                  Navy
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </h3>
                <p className="text-[10px] text-[#93C5FD]">Asistente Inteligente • Librería Lider</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
                title="Reiniciar conversación"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Botones de consulta rápida */}
          <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 flex flex-wrap gap-1.5">
            {quickPrompts.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(item.prompt)}
                className="text-[11px] bg-[#EFF6FF] text-[#2563EB] hover:bg-[#2563EB] hover:text-white font-semibold px-2.5 py-1 rounded-full transition disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Historial de mensajes */}
          <div className="p-3 h-72 overflow-y-auto space-y-2.5 bg-slate-50/50 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#2563EB] text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-[#0F172A] rounded-bl-sm shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.sender === 'bot' && msg.engine && (
                  <span className="text-[9px] text-slate-400 mt-0.5 px-1">
                    {msg.engine === 'gemini' ? 'Navy • Gemini' : 'Navy • Motor Local'}
                  </span>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 text-slate-500 rounded-2xl rounded-bl-sm px-3.5 py-2 text-[11px] italic">
                  Navy está analizando tus datos...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Entrada de texto */}
          <form onSubmit={handleSubmit} className="p-2.5 border-t border-slate-200 bg-white flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Pregúntale algo a Navy..."
              className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-[#2563EB] hover:bg-[#0F172A] text-white p-2 rounded-xl transition disabled:opacity-40"
              title="Enviar mensaje"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}