import React, { useState, useEffect } from 'react';
import { PublicPaymentQuote } from '../lib/types';
import { getPublicReceiptLink } from '../lib/calculator';
import { fetchPublicQuoteForPaymentApi } from '../lib/api';
import { BlueprintBackground } from './BlueprintBackground';
import { ReceiptDocument } from './ReceiptDocument';
import {
  Printer as PrintIcon,
  ArrowLeft,
  AlertCircle,
  Clock,
  Zap,
  Link2,
  Check,
} from 'lucide-react';

interface PublicReceiptPageProps {
  quoteId: string;
  onExit: () => void;
  onOpenPayment?: (quoteId: string) => void;
}

export const PublicReceiptPage: React.FC<PublicReceiptPageProps> = ({
  quoteId,
  onExit,
  onOpenPayment,
}) => {
  const [quote, setQuote] = useState<PublicPaymentQuote | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await fetchPublicQuoteForPaymentApi(quoteId);
      if (!active) return;
      if (!res.success || !res.quote) {
        setErrorMessage(res.error || 'Recibo não encontrado.');
      } else {
        setQuote(res.quote);
      }
      setIsLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [quoteId]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getPublicReceiptLink(quoteId));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      console.error('Falha ao copiar link:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#ece5db] text-[#1e1b18] flex flex-col font-sans relative selection:bg-[#1E3E24] selection:text-[#F6F3EC]">
      <BlueprintBackground />

      {/* Topo Compacto */}
      <header className="relative z-20 bg-[#E6E0D2] border-b-2 border-[#7E7162] w-full no-print">
        <div className="max-w-3xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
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
            RECIBO OFICIAL
          </span>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-4">
        {isLoading ? (
          <div className="paper-card p-12 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-[#1E3E24] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-semibold text-[#221E1B]">Carregando recibo do pedido...</p>
          </div>
        ) : errorMessage || !quote ? (
          <div className="paper-card p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 mx-auto flex items-center justify-center border border-amber-300">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-heading text-base font-bold text-[#221E1B]">
              Recibo não localizado
            </h1>
            <p className="text-xs text-[#5C5349] max-w-sm mx-auto">
              {errorMessage || 'Este link de recibo é inválido ou o pedido foi removido.'}
            </p>
            <button
              type="button"
              onClick={onExit}
              className="btn-forest px-4 py-2 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao Portal BagreLab</span>
            </button>
          </div>
        ) : quote.paymentStatus !== 'paid' ? (
          <div className="paper-card p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 mx-auto flex items-center justify-center border border-amber-300">
              <Clock className="w-6 h-6" />
            </div>
            <h1 className="font-heading text-lg font-bold text-[#221E1B]">
              Pagamento Ainda Pendente
            </h1>
            <p className="text-xs sm:text-sm text-[#5C5349] max-w-md mx-auto">
              O pedido <strong>#{quote.quoteNumber}</strong> ({quote.modelTitle}) ainda aguarda confirmação de pagamento. Assim que o pagamento for compensado, o recibo será liberado automaticamente aqui!
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2">
              {onOpenPayment && (
                <button
                  type="button"
                  onClick={() => onOpenPayment(quote.id)}
                  className="btn-forest px-4 py-2.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>Ir para Pagamento Pix</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="btn-paper px-4 py-2.5 text-xs font-semibold cursor-pointer"
              >
                Acessar Portal BagreLab
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Barra de Ações (Não sai na impressão/PDF) */}
            <div className="paper-card p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="text-xs text-[#5C5349]">
                Recibo quitado do pedido <strong className="text-[#221E1B]">#{quote.quoteNumber}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="btn-paper px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Link Copiado!' : 'Copiar Link'}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-forest px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <PrintIcon className="w-3.5 h-3.5" />
                  <span>Imprimir / Salvar PDF</span>
                </button>
              </div>
            </div>

            {/* Folha do Recibo */}
            <ReceiptDocument
              id="printable-receipt"
              quoteNumber={quote.quoteNumber}
              customerName={quote.customerName}
              modelTitle={quote.modelTitle}
              quantity={quote.quantity || 1}
              finalAmount={quote.finalAmount}
              shippingCost={quote.shippingCost || 0}
              paidAt={quote.paidAt}
              date={quote.date}
              paymentId={quote.pixPayment?.paymentId}
              items={quote.items}
              consumables={quote.consumables}
            />

            <div className="text-center pt-1 no-print">
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 text-xs font-mono-tech font-semibold text-[#5C5349] hover:text-[#221E1B] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Acessar portal BagreLab</span>
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
