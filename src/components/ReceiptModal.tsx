import React, { useState, useEffect } from 'react';
import { X, Printer as PrintIcon, Send, Link2, Check, Save, User } from 'lucide-react';
import { SavedQuote, Material } from '../lib/types';
import {
  buildWhatsAppUrl,
  formatWhatsAppReceiptMessage,
  getPublicReceiptLink,
} from '../lib/calculator';
import { ReceiptDocument } from './ReceiptDocument';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  quote: SavedQuote | null;
  materials: Material[];
  isMakerView?: boolean;
  onSaveCustomerName?: (quote: SavedQuote, fullName: string) => Promise<void>;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  quote,
  materials,
  isMakerView = false,
  onSaveCustomerName,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [receiptCustomerName, setReceiptCustomerName] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameSavedFeedback, setNameSavedFeedback] = useState(false);

  useEffect(() => {
    setReceiptCustomerName(quote?.customerName || '');
    setNameSavedFeedback(false);
  }, [isOpen, quote?.id, quote?._id, quote?.customerName]);

  if (!isOpen || !quote) return null;

  const quoteId = quote.id || quote._id || '';
  const effectiveCustomerName = receiptCustomerName.trim() || quote.customerName || 'Cliente';
  const hasNameChanged = receiptCustomerName.trim().length > 0 && receiptCustomerName.trim() !== (quote.customerName || '').trim();
  const isSingleWordName = !effectiveCustomerName.includes(' ');
  const finalAmount =
    quote.calculation?.finalPriceWithShipping || quote.calculation?.salePriceCash || 0;
  const shippingCost = quote.calculation?.shippingCost || quote.shippingCost || 0;
  const modelTitle = quote.makerWorldData?.modelTitle || quote.items?.[0]?.name || 'Impressão 3D';

  const mappedItems = (quote.items || []).map((item) => {
    const mat = materials.find((m) => m.id === item.materialId);
    return {
      name: item.name || modelTitle,
      quantity: item.quantity || quote.quantity || 1,
      materialName: mat ? `${mat.name} (${mat.type})` : undefined,
    };
  });

  const mappedExtras = (quote.consumables || [])
    .filter((c) => c.name?.trim() && (Number(c.cost) || 0) > 0)
    .map((c) => ({
      name: c.name.trim(),
      quantity: c.quantity ?? 1,
    }));

  const handlePrint = () => {
    document.body.classList.add('printing-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-receipt');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  const handleSaveCustomerName = async () => {
    const trimmed = receiptCustomerName.trim();
    if (!trimmed || !onSaveCustomerName) return;
    setIsSavingName(true);
    try {
      await onSaveCustomerName(quote, trimmed);
      setNameSavedFeedback(true);
      setTimeout(() => setNameSavedFeedback(false), 2500);
    } catch (err) {
      console.error('Erro ao salvar nome completo:', err);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleCopyLink = async () => {
    if (!quoteId) return;
    try {
      if (hasNameChanged && onSaveCustomerName) {
        await handleSaveCustomerName();
      }
      await navigator.clipboard.writeText(getPublicReceiptLink(quoteId));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      console.error('Falha ao copiar link do recibo:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#EFECE4] rounded-2xl shadow-2xl border-2 border-[#6E6356] w-full max-w-3xl overflow-hidden flex flex-col my-4">
        {/* Barra de Ações */}
        <div className="bg-[#DFD6C5] border-b-2 border-[#7E7162] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#221E1B] uppercase tracking-wider font-mono-tech">
              Recibo de Pagamento
            </span>
            <span className="text-xs text-[#5C5349] font-mono-tech">#{quote.quoteNumber}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isMakerView && quoteId && (
              <>
                <a
                  href={buildWhatsAppUrl(
                    quote.customerPhone,
                    formatWhatsAppReceiptMessage({
                      quoteId,
                      quoteNumber: quote.quoteNumber,
                      customerName: effectiveCustomerName,
                      modelTitle,
                      finalPrice: finalAmount,
                    })
                  )}
                  onClick={() => {
                    if (hasNameChanged && onSaveCustomerName) {
                      void handleSaveCustomerName();
                    }
                  }}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#1E8E3E] hover:bg-[#177332] shadow-xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar Recibo no WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    copiedLink
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-[#221E1B] border-[#8E8070] hover:bg-[#F6F3EC]'
                  }`}
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Link Copiado!' : 'Copiar Link'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="btn-forest flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <PrintIcon className="w-3.5 h-3.5" />
              <span>Imprimir / Salvar PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#5C5349] hover:text-[#221E1B] hover:bg-[#C8BFA8]/50 cursor-pointer transition-colors"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Edição rápida do Nome Completo no Recibo (apenas Maker) */}
        {isMakerView && (
          <div className="bg-[#F6F3EC] border-b border-[#C8BFA8] px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 no-print">
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
              <label className="text-[11px] font-mono-tech font-bold uppercase text-[#4A4239] flex items-center gap-1.5 shrink-0">
                <User className="w-3.5 h-3.5 text-[#1E3E24]" />
                <span>Nome completo do cliente no recibo:</span>
              </label>
              <input
                type="text"
                value={receiptCustomerName}
                onChange={(e) => setReceiptCustomerName(e.target.value)}
                placeholder="Digite o nome completo do cliente..."
                className="flex-1 bg-white border border-[#8E8070] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#221E1B] focus:outline-none focus:border-[#1E3E24]"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isSingleWordName && (
                <span className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-1 rounded">
                  Informe nome e sobrenome
                </span>
              )}
              {onSaveCustomerName && (
                <button
                  type="button"
                  disabled={!hasNameChanged || isSavingName}
                  onClick={handleSaveCustomerName}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    nameSavedFeedback
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#1E3E24] hover:bg-[#152D19] text-white'
                  }`}
                >
                  {nameSavedFeedback ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                  <span>
                    {nameSavedFeedback ? 'Nome Salvo!' : isSavingName ? 'Salvando...' : 'Salvar Nome'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Corpo do Recibo */}
        <div className="p-3 sm:p-6 overflow-y-auto max-h-[82vh]">
          <ReceiptDocument
            id="printable-receipt"
            quoteNumber={quote.quoteNumber}
            customerName={effectiveCustomerName}
            modelTitle={modelTitle}
            quantity={quote.quantity || 1}
            finalAmount={finalAmount}
            shippingCost={shippingCost}
            paidAt={quote.paidAt}
            date={quote.date}
            paymentId={quote.pixPayment?.paymentId}
            items={mappedItems}
            consumables={mappedExtras}
          />
        </div>
      </div>
    </div>
  );
};
