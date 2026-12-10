import React, { useState, useEffect, useRef } from 'react';
import { PublicPaymentQuote, PixPaymentData } from '../lib/types';
import { formatCurrency } from '../lib/calculator';
import {
  fetchPublicQuoteForPaymentApi,
  createPixPaymentApi,
  checkPixPaymentStatusApi,
} from '../lib/api';
import { BlueprintBackground } from './BlueprintBackground';
import {
  QrCode,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  Zap,
  ExternalLink,
  ArrowLeft,
  MessageSquare,
  FileText,
} from 'lucide-react';

interface PublicPixPageProps {
  quoteId: string;
  onExit: () => void;
  onOpenReceipt?: (quoteId: string) => void;
}

export const PublicPixPage: React.FC<PublicPixPageProps> = ({ quoteId, onExit, onOpenReceipt }) => {
  const [quote, setQuote] = useState<PublicPaymentQuote | null>(null);
  const [pixData, setPixData] = useState<PixPaymentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingPix, setIsGeneratingPix] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const loadPaymentData = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    const res = await fetchPublicQuoteForPaymentApi(quoteId);
    if (!res.success || !res.quote) {
      setErrorMessage(res.error || 'Link de pagamento inválido ou pedido não encontrado.');
      setIsLoading(false);
      return;
    }

    const q = res.quote;
    setQuote(q);

    if (q.paymentStatus === 'paid') {
      setIsPaid(true);
      setIsLoading(false);
      return;
    }

    if (q.status === 'pending_review' && !q.isRevised) {
      setIsLoading(false);
      return;
    }

    const expiresMs = q.pixPayment?.expiresAt ? new Date(q.pixPayment.expiresAt).getTime() : 0;
    const hasEnoughValidity = expiresMs > Date.now() + 15 * 60 * 1000;
    const hasSameAmount =
      !q.pixPayment?.amount || Math.abs(Number(q.pixPayment.amount) - q.finalAmount) < 0.01;

    if (
      q.pixPayment?.qrCodeBase64 &&
      q.pixPayment.status !== 'approved' &&
      hasEnoughValidity &&
      hasSameAmount
    ) {
      setPixData(q.pixPayment);
      setIsLoading(false);
      return;
    }

    // Caso o Pix ainda não tenha sido gerado ou esteja perto de expirar, gera um novo na hora
    setIsLoading(false);
    setIsGeneratingPix(true);
    const pixRes = await createPixPaymentApi(q.id);
    if (pixRes.success && pixRes.pix) {
      setPixData(pixRes.pix);
    } else {
      setErrorMessage(pixRes.error || 'Não foi possível gerar o código Pix neste momento.');
    }
    setIsGeneratingPix(false);
  };

  useEffect(() => {
    loadPaymentData();
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [quoteId]);

  // Polling em tempo real para confirmar pagamento assim que o cliente pagar no app do banco
  useEffect(() => {
    if (!quote || isPaid || !pixData) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      return;
    }

    const poll = async () => {
      try {
        const res = await checkPixPaymentStatusApi(quote.id);
        if (res.paid || res.approvedNow) {
          setIsPaid(true);
          if (pollingRef.current) clearInterval(pollingRef.current);
        }
      } catch {
        // ignora erro temporário de rede
      }
    };

    pollingRef.current = setInterval(poll, 3500);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [quote?.id, isPaid, pixData]);

  const handleCopyCode = async () => {
    if (!pixData?.qrCode) return;
    try {
      await navigator.clipboard.writeText(pixData.qrCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Falha ao copiar:', err);
    }
  };

  const handleWhatsAppHelp = () => {
    const label = quote ? `#${quote.quoteNumber} (${quote.modelTitle})` : 'meu pedido';
    const msg = `Olá! Estou com uma dúvida sobre o pagamento Pix de ${label} na BagreLab.`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#ece5db] text-[#1e1b18] flex flex-col font-sans relative selection:bg-[#1E3E24] selection:text-[#F6F3EC]">
      <BlueprintBackground />

      {/* Topo Compacto */}
      <header className="relative z-20 bg-[#E6E0D2] border-b-2 border-[#7E7162] w-full">
        <div className="max-w-3xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-2.5 group cursor-pointer text-left"
          >
            <img
              src="/bagre-foco-silhueta-preto-transparente.png"
              alt="BagreLab Ícone"
              className="h-9 sm:h-11 w-auto object-contain"
            />
            <span
              style={{ fontFamily: "'Unbounded', sans-serif" }}
              className="text-lg sm:text-xl font-extrabold tracking-tight text-[#221E1B]"
            >
              BagreLab
            </span>
          </button>

          <span className="stamp-badge text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded">
            CHECKOUT PIX
          </span>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-lg w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 flex flex-col justify-center">
        <div className="paper-card overflow-hidden">
          {/* Barra Superior do Card */}
          <div className="p-4 sm:p-5 bg-[#1E3E24] text-[#F6F3EC] flex items-center justify-between gap-3 border-b-2 border-[#112615]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded bg-[#2D5735] border border-[#5A8561] flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h1 className="font-heading font-bold text-sm sm:text-base leading-tight">
                  Pagamento Instantâneo via Pix
                </h1>
                <span className="font-mono-tech text-[11px] text-[#CBE0CF]">
                  {quote ? `Pedido #${quote.quoteNumber}` : 'Oficina BagreLab'}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            {isLoading ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-8 h-8 border-3 border-[#1E3E24] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-[#221E1B]">
                  Carregando dados do seu pedido...
                </p>
              </div>
            ) : errorMessage ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 mx-auto flex items-center justify-center border border-amber-300">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h2 className="font-heading text-base font-bold text-[#221E1B]">
                  Não foi possível abrir a cobrança
                </h2>
                <p className="text-xs text-[#5C5349] max-w-sm mx-auto">{errorMessage}</p>
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={loadPaymentData}
                    className="btn-forest px-4 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    Tentar Novamente
                  </button>
                  <button
                    type="button"
                    onClick={handleWhatsAppHelp}
                    className="btn-paper px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Falar com o Maker no WhatsApp</span>
                  </button>
                </div>
              </div>
            ) : quote && isPaid ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center border border-emerald-300">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h2 className="font-heading text-xl font-bold text-[#1E3E24]">
                  Pagamento Confirmado! 🎉
                </h2>
                <p className="text-xs sm:text-sm text-[#5C5349] max-w-sm mx-auto">
                  {quote.status === 'completed' ? (
                    <>
                      Recebemos seu Pix para o pedido <strong>#{quote.quoteNumber}</strong> ({quote.modelTitle}). Sua peça já está pronta para <strong>entrega ou retirada</strong>!
                    </>
                  ) : quote.status === 'in_production' ? (
                    <>
                      Recebemos seu Pix para o pedido <strong>#{quote.quoteNumber}</strong> ({quote.modelTitle}). Sua peça continua <strong>em produção</strong> na oficina!
                    </>
                  ) : (
                    <>
                      Recebemos seu Pix para o pedido <strong>#{quote.quoteNumber}</strong> ({quote.modelTitle}). Sua peça já está liberada na <strong>Fila de Impressão</strong> da bancada!
                    </>
                  )}
                </p>
                <div className="metric-box inline-block px-4 py-2 text-xs font-mono-tech font-bold text-[#1E3E24]">
                  Valor Pago: {formatCurrency(quote.finalAmount)}
                </div>
                <div className="pt-3 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenReceipt) {
                        onOpenReceipt(quote.id);
                      } else if (typeof window !== 'undefined') {
                        window.location.href = `/?recibo=${quote.id}`;
                      }
                    }}
                    className="btn-forest px-5 py-2.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Ver / Baixar Recibo (PDF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="btn-paper px-4 py-2.5 text-xs font-semibold cursor-pointer"
                  >
                    Acessar Portal BagreLab
                  </button>
                </div>
              </div>
            ) : quote && quote.status === 'pending_review' && !quote.isRevised ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#EFECE4] text-[#5C5349] mx-auto flex items-center justify-center border border-[#8E8070]">
                  <Clock className="w-6 h-6" />
                </div>
                <h2 className="font-heading text-base font-bold text-[#221E1B]">
                  Pedido em Análise Técnica
                </h2>
                <p className="text-xs text-[#5C5349] max-w-sm mx-auto">
                  O pedido <strong>#{quote.quoteNumber}</strong> ainda está em conferência no fatiador pelo Maker. Assim que for aprovado, este mesmo link liberará o Pix na hora!
                </p>
              </div>
            ) : quote ? (
              <>
                {/* Resumo da Peça */}
                <div className="metric-box p-3 flex items-center gap-3">
                  {quote.coverUrl && (
                    <img
                      src={quote.coverUrl}
                      alt={quote.modelTitle}
                      className="w-14 h-14 rounded object-cover border border-[#8E8070] shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-mono-tech text-[10px] uppercase text-[#5C5349]">
                      Cliente: {quote.customerName} {(quote.quantity || 1) > 1 ? `• ${quote.quantity} un.` : ''}
                    </div>
                    <div className="font-heading font-bold text-sm text-[#221E1B] truncate">
                      {quote.modelTitle}
                    </div>
                  </div>
                </div>

                {/* Valor em Destaque */}
                <div className="price-inset p-3.5 text-center">
                  <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#5C5349] block">
                    Total a Pagar via Pix
                  </span>
                  <div className="font-heading text-3xl font-extrabold text-[#1E3E24] mt-0.5">
                    {formatCurrency(quote.finalAmount)}
                  </div>
                  <span className="text-[11px] text-[#1E3E24] font-medium flex items-center justify-center gap-1 mt-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Baixa automática instantânea após o pagamento</span>
                  </span>
                </div>

                {isGeneratingPix ? (
                  <div className="py-10 text-center space-y-2">
                    <div className="w-8 h-8 border-3 border-[#1E3E24] border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs font-semibold text-[#221E1B]">
                      Gerando QR Code Pix no Mercado Pago...
                    </p>
                  </div>
                ) : pixData ? (
                  <>
                    {/* QR Code */}
                    <div className="bg-white border border-[#8E8070] rounded p-4 flex flex-col items-center justify-center">
                      {pixData.qrCodeBase64 ? (
                        <img
                          src={`data:image/png;base64,${pixData.qrCodeBase64}`}
                          alt="QR Code Pix"
                          className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                        />
                      ) : (
                        <div className="w-44 h-44 bg-slate-100 flex items-center justify-center text-slate-400 rounded">
                          <QrCode className="w-12 h-12" />
                        </div>
                      )}
                      <span className="text-[11px] text-[#5C5349] mt-2 text-center">
                        Aponte a câmera no app do seu banco ou copie o código abaixo.
                      </span>
                    </div>

                    {/* Botão Principal Copia e Cola */}
                    <div className="space-y-2">
                      <label className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#4A4239] block">
                        Pix Copia e Cola:
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={pixData.qrCode || ''}
                        className="w-full bg-[#EFECE4] border border-[#8E8070] rounded px-3 py-2 font-mono-tech text-[11px] text-[#221E1B] focus:outline-none select-all"
                      />
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className={`w-full py-3 px-4 font-heading font-bold text-sm cursor-pointer flex items-center justify-center gap-2 transition-all rounded ${
                          copied
                            ? 'bg-emerald-700 text-white border border-emerald-900'
                            : 'btn-forest'
                        }`}
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        <span>{copied ? 'Código Pix Copiado!' : 'Copiar Código Pix (Copia e Cola)'}</span>
                      </button>
                    </div>

                    {/* Polling Status + Validade */}
                    <div className="flex items-center justify-between text-[11px] text-[#5C5349] pt-2 border-t border-[#D5CBB8] gap-2">
                      <div className="flex flex-col">
                        <span className="flex items-center gap-1.5 text-amber-800 font-semibold">
                          <Clock className="w-3.5 h-3.5 animate-pulse" />
                          <span>Aguardando pagamento...</span>
                        </span>
                        {pixData.expiresAt && (
                          <span className="text-[10px] opacity-80 pl-5">
                            Válido até{' '}
                            {new Date(pixData.expiresAt).toLocaleString('pt-BR', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>

                      {pixData.ticketUrl && (
                        <a
                          href={pixData.ticketUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#1E3E24] font-semibold hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <span>Comprovante MP</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </>
                ) : null}
              </>
            ) : null}
          </div>
        </div>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs font-mono-tech font-semibold text-[#5C5349] hover:text-[#221E1B] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Acessar portal BagreLab</span>
          </button>
        </div>
      </main>
    </div>
  );
};
