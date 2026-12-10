import React from 'react';
import { formatCurrency, numberToBRLWords } from '../lib/calculator';

export interface ReceiptItemRow {
  name: string;
  quantity?: number;
  materialName?: string;
}

export interface ReceiptExtraRow {
  name: string;
  quantity?: number;
}

export interface ReceiptDocumentProps {
  id?: string;
  quoteNumber: string;
  customerName: string;
  modelTitle?: string;
  quantity?: number;
  finalAmount: number;
  shippingCost?: number;
  paidAt?: string | null;
  date?: string;
  paymentId?: string | null;
  items?: ReceiptItemRow[];
  consumables?: ReceiptExtraRow[];
}

export const ReceiptDocument: React.FC<ReceiptDocumentProps> = ({
  id = 'printable-receipt',
  quoteNumber,
  customerName,
  modelTitle,
  quantity = 1,
  finalAmount,
  shippingCost = 0,
  paidAt,
  date,
  paymentId,
  items = [],
  consumables = [],
}) => {
  const receiptNumber = quoteNumber.replace(/^ORC-/i, 'REC-') || `REC-${quoteNumber}`;
  const amountWords = numberToBRLWords(finalAmount);
  const formattedPaidDate = paidAt
    ? new Date(paidAt).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : date || new Date().toLocaleDateString('pt-BR');

  const displayItems: ReceiptItemRow[] =
    items.length > 0
      ? items
      : [{ name: modelTitle || 'Impressão 3D sob encomenda', quantity: quantity || 1 }];

  return (
    <article
      id={id}
      className="rounded-md border-2 border-[#6E6356] shadow-md overflow-hidden bg-[#FAF8F3] text-[#221E1B]"
    >
      {/* Cabeçalho da Oficina (Sem CPF/CNPJ) */}
      <div className="p-5 sm:p-7 border-b-2 border-[#6E6356] bg-[#EFECE4] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src="/bagre-foco-silhueta-preto-transparente.png"
            alt="BagreLab"
            className="h-12 w-auto object-contain shrink-0"
          />
          <div className="space-y-0.5">
            <div
              style={{ fontFamily: "'Unbounded', sans-serif" }}
              className="text-lg sm:text-xl font-extrabold tracking-tight text-[#221E1B]"
            >
              BAGRELAB
            </div>
            <div className="text-xs font-medium text-[#5C5349]">
              Oficina de Impressão 3D • Pampo Tech • Blumenau/SC
            </div>
          </div>
        </div>

        <div className="sm:text-right space-y-1 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded border-2 border-[#1E3E24] bg-[#E3ECE4] text-[#1E3E24] text-xs font-mono-tech font-bold uppercase tracking-wider">
            <span>✓ PAGO / QUITADO</span>
          </div>
          <div className="text-sm font-mono-tech font-bold text-[#221E1B]">
            RECIBO Nº {receiptNumber}
          </div>
          <div className="text-xs font-mono-tech text-[#5C5349]">
            Ref. Pedido: #{quoteNumber}
          </div>
        </div>
      </div>

      {/* Corpo do Recibo */}
      <div className="p-5 sm:p-7 space-y-5">
        {/* Declaração Formal + Valor em Destaque */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
          <div className="sm:col-span-8 p-4 rounded border border-[#BDB2A2] bg-[#F6F3EC] space-y-2">
            <div className="text-[11px] font-mono-tech font-bold uppercase tracking-wider text-[#5C5349]">
              Declaração de Recebimento
            </div>
            <div className="pb-1.5 border-b border-[#D5CBB8]">
              <span className="text-[11px] font-mono-tech uppercase text-[#5C5349] block">
                Pagador / Cliente:
              </span>
              <strong className="text-base font-bold text-[#221E1B]">
                {customerName || 'Cliente'}
              </strong>
            </div>
            <p className="text-sm leading-relaxed text-[#221E1B]">
              Recebemos de <strong>{customerName || 'Cliente'}</strong> a importância de{' '}
              <strong>{formatCurrency(finalAmount)}</strong> (<em>{amountWords}</em>), referente aos serviços e
              itens de impressão 3D discriminados abaixo.
            </p>
          </div>

          <div className="sm:col-span-4 p-4 rounded border-2 border-[#1E3E24] bg-[#E3ECE4] flex flex-col justify-center sm:text-right">
            <span className="text-[11px] font-mono-tech font-bold uppercase tracking-wider text-[#1E3E24]">
              Valor Recebido
            </span>
            <strong className="text-2xl font-black font-mono-tech text-[#1E3E24] mt-1">
              {formatCurrency(finalAmount)}
            </strong>
            <span className="text-xs font-mono-tech text-[#3D352E] mt-1">
              {paymentId ? 'Pago via Pix' : 'Pagamento Confirmado'}
            </span>
          </div>
        </div>

        {/* Tabela de Itens */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono-tech font-bold uppercase tracking-wider text-[#4A4239]">
            Discriminação dos Serviços / Itens
          </div>
          <div className="border border-[#6E6356] rounded overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#DFD6C5] text-[#221E1B] border-b border-[#6E6356] font-mono-tech uppercase">
                <tr>
                  <th className="py-2.5 px-3.5">Descrição</th>
                  <th className="py-2.5 px-3">Categoria / Material</th>
                  <th className="py-2.5 px-3.5 text-right">Qtd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5CBB8] bg-[#FAF8F3]">
                {displayItems.map((item, idx) => (
                  <tr key={`item-${idx}`}>
                    <td className="py-2.5 px-3.5 font-bold text-[#221E1B]">
                      {item.name || `Peça 3D #${idx + 1}`}
                    </td>
                    <td className="py-2.5 px-3 text-[#5C5349]">
                      {item.materialName ? `Impressão 3D • ${item.materialName}` : 'Impressão 3D (FDM)'}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono-tech font-semibold">
                      {item.quantity || 1} un.
                    </td>
                  </tr>
                ))}

                {consumables.map((extra, idx) => (
                  <tr key={`extra-${idx}`} className="bg-[#F6F3EC]">
                    <td className="py-2.5 px-3.5 font-semibold text-[#221E1B]">{extra.name}</td>
                    <td className="py-2.5 px-3 text-[#5C5349]">Acessório / Item não impresso</td>
                    <td className="py-2.5 px-3.5 text-right font-mono-tech font-semibold">
                      {extra.quantity || 1} un.
                    </td>
                  </tr>
                ))}

                {shippingCost > 0 && (
                  <tr className="bg-[#F6F3EC]">
                    <td className="py-2.5 px-3.5 font-semibold text-[#221E1B]">Frete / Envio</td>
                    <td className="py-2.5 px-3 text-[#5C5349]">Logística e entrega</td>
                    <td className="py-2.5 px-3.5 text-right font-mono-tech font-semibold">
                      {formatCurrency(shippingCost)}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="bg-[#EFECE4] border-t border-[#6E6356]">
                <tr>
                  <td colSpan={2} className="py-2.5 px-3.5 text-right font-mono-tech font-bold uppercase text-[#3D352E]">
                    Total Quitado:
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono-tech text-sm font-black text-[#1E3E24]">
                    {formatCurrency(finalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Comprovação do Pagamento & Assinatura */}
        <div className="p-4 rounded border border-dashed border-[#8E8070] bg-[#F6F3EC] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <div className="font-mono-tech font-bold uppercase text-[#5C5349]">
              Comprovação do Pagamento
            </div>
            <div>
              <strong>Forma:</strong> {paymentId ? 'Pix (Mercado Pago)' : 'Pix / Transferência'}
            </div>
            <div>
              <strong>Data da Quitação:</strong> {formattedPaidDate}
            </div>
            {paymentId && (
              <div className="font-mono-tech">
                <strong>ID Transação MP:</strong> {paymentId}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-end sm:items-end pt-3 sm:pt-0">
            <div className="w-full sm:w-56 border-t border-[#4A4239] pt-1.5 text-center">
              <div className="font-bold text-[#221E1B]">BagreLab • Pampo Tech</div>
              <div className="text-[11px] text-[#5C5349]">Blumenau/SC — Comprovante de Quitação</div>
            </div>
          </div>
        </div>

        {/* Rodapé */}
        <div className="pt-3 border-t border-[#D5CBB8] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono-tech text-[#5C5349]">
          <span>BAGRELAB // RECIBO DE PAGAMENTO DE SERVIÇOS 3D</span>
          <span>https://bagrelab.pampo.tech</span>
        </div>
      </div>
    </article>
  );
};
