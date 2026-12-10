export interface MakerWorldFilament {
  type: string;
  color: string;
  usedG: number;
  usedM?: number;
}

export interface MakerWorldInstance {
  id: number;
  title: string;
  predictionSeconds: number;
  totalHours: number;
  printDays: number;
  printHours: number;
  printMinutes: number;
  weightGrams: number;
  platesCount: number;
  nozzleDiameter: number;
  compatibilityPrinters: string[];
  filaments: MakerWorldFilament[];
  isDefault: boolean;
}

export interface MakerWorldModelData {
  designId: number;
  title: string;
  coverUrl: string;
  creatorName: string;
  creatorAvatar?: string;
  instances: MakerWorldInstance[];
  selectedInstance: MakerWorldInstance;
  sourceUrl: string;
}

export interface MakerWorldFilamentSlot {
  slotIndex: number;
  originalType: string;
  originalColor: string;
  usedG: number;
  usedM?: number;
  selectedMaterialId: string;
  customColorName?: string;
  customColorHex?: string;
}

export type UserRole = 'maker' | 'client';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string; // WhatsApp com DDD
  avatarUrl?: string;
  role: UserRole;
  googleId?: string;
}

export interface Customer {
  id: string;
  _id?: string;
  name: string;
  phone: string; // WhatsApp com DDD
  email?: string;
  googleId?: string;
  avatarUrl?: string;
  document?: string; // CPF ou CNPJ
  city?: string;
  state?: string;
  address?: string;
  notes?: string;
  createdAt?: string;
}

export interface Printer {
  id: string;
  name: string;
  price: number; // Preço de aquisição (R$)
  maintenancePercent: number; // Padrão 25% (0.25)
  maintenanceCost: number; // price * maintenancePercent
  lifespanHours: number; // Vida útil em horas (ex: 5000)
  powerKw: number; // Consumo em kW (ex: 0.125 = 125W)
  depreciationPerHour: number; // (price + maintenanceCost) / lifespanHours
}

export interface Material {
  id: string;
  name: string;
  brand?: string;
  costPerSpool: number; // R$ por rolo
  weightSpoolKg: number; // Peso por rolo em kg (ex: 1)
  costPerKg: number; // costPerSpool / weightSpoolKg
  type: string; // PLA, PETG, ABS, TPU, Resina
  color?: string; // Hex ou nome da cor
  colorName?: string; // Nome legível da cor (ex: Vermelho, Preto, Dourado)
}

export interface FixedExpenseItem {
  id: string;
  name: string;
  cost: number; // Custo mensal em R$
}

export interface AssetDepreciationItem {
  id: string;
  name: string;
  cost: number; // Preço do bem em R$
  lifespanYears: number; // Vida útil em anos
  monthlyDepreciation: number; // cost / (lifespanYears * 12)
}

export interface WorkshopSettings {
  costPerKwh: number; // R$/kWh (ex: 0.90)
  failureRatePercent: number; // % (ex: 15)
  productivePeople: number; // ex: 1
  dailyHoursPerPerson: number; // ex: 8
  daysPerMonth: number; // ex: 22
  productivityPercent: number; // ex: 85 (0.85)
  // Encargos de comercialização padrão
  taxesPercent: number; // Impostos MEI / Simples (ex: 0%)
  onlinePlatformFeePercent: number; // Taxa marketplace ML/Shopee (ex: 0%)
  cardFeePercent: number; // Taxa de cartão / gateway (ex: 0.99%)
  defaultProfitMarginPercent: number; // Margem padrão (ex: 50%)
  // Integração Mercado Pago Pix
  mercadoPagoAccessToken?: string;
  mercadoPagoPublicKey?: string;
  mercadoPagoWebhookSecret?: string;
  // Integração opcional WhatsApp
  whatsappApiUrl?: string;
  whatsappApiKey?: string;
  whatsappInstance?: string;
  whatsappCustomMessage?: string;
  fixedExpenses: FixedExpenseItem[];
  assets: AssetDepreciationItem[];
}

export interface LaborActivity {
  id: string;
  name: string;
  minutes: number;
}

export interface ConsumableItem {
  id: string;
  name: string;
  quantity?: number;
  cost: number; // Custo unitário em R$
}

export interface QuoteItem {
  id: string;
  name: string;
  materialId: string;
  printerId: string;
  weightGrams: number;
  printDays: number;
  printHours: number;
  printMinutes: number;
  quantity?: number;
}

export interface QuoteCalculationResult {
  totalHours: number;
  materialCost: number;
  depreciationCost: number;
  electricityCost: number;
  machineCost: number;
  directProductionSubtotal: number;
  failureCost: number;
  consumablesCost: number;
  laborMinutes: number;
  hourlyLaborRate: number;
  laborCost: number;
  totalProductionCost: number;
  totalCommercialIndicesPercent: number;
  markupMultiplier: number;
  taxesCost: number;
  platformFeesCost: number;
  cardFeesCost: number;
  profitCost: number;
  salePriceCash: number;
  shippingCost: number;
  finalPriceWithShipping: number;
  breakdown: {
    materialPercent: number;
    depreciationPercent: number;
    electricityPercent: number;
    failurePercent: number;
    laborPercent: number;
    taxesPercent: number;
    feesPercent: number;
    profitPercent: number;
    consumablesPercent?: number;
  };
}

export interface PixPaymentData {
  paymentId?: string;
  amount?: number;
  qrCode?: string;
  qrCodeBase64?: string;
  ticketUrl?: string;
  status?: string;
  expiresAt?: string;
  createdAt?: string;
}

export interface PublicPaymentQuote {
  id: string;
  quoteNumber: string;
  customerName: string;
  date: string;
  status: SavedQuote['status'];
  paymentStatus?: 'pending' | 'paid';
  paidAt?: string;
  quantity?: number;
  isRevised?: boolean;
  revisionNotes?: string;
  shippingCost?: number;
  finalAmount: number;
  modelTitle: string;
  coverUrl?: string | null;
  items?: { name: string; quantity?: number; materialName?: string }[];
  consumables?: { name: string; quantity?: number }[];
  pixPayment?: PixPaymentData | null;
}

export interface SavedQuote {
  _id?: string;
  id?: string;
  quoteNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  customerContact?: string;
  date: string;
  status: 'draft' | 'sent' | 'pending_review' | 'awaiting_payment' | 'queued' | 'revised' | 'approved' | 'in_production' | 'completed' | 'cancelled';
  clientDecision?: 'confirm_quote' | 'direct_print';
  makerWorldData?: {
    designId: number;
    modelTitle: string;
    profileTitle: string;
    sourceUrl: string;
    coverUrl: string;
    filaments: MakerWorldFilamentSlot[];
  };
  items: QuoteItem[];
  laborActivities: LaborActivity[];
  consumables: ConsumableItem[];
  profitMarginPercent: number;
  taxesPercent: number;
  cardFeePercent: number;
  onlinePlatformFeePercent: number;
  shippingCost: number;
  notes?: string;
  calculation: QuoteCalculationResult;
  // Quantidade & Status de Pagamento (baixa exclusiva do Maker)
  quantity?: number;
  paymentStatus?: 'pending' | 'paid';
  paidAt?: string;
  pixPayment?: PixPaymentData;
  // Revisão Técnica do Maker (Valores Reais pós-fatiamento)
  isRevised?: boolean;
  originalPrice?: number;
  revisedPrice?: number;
  revisionNotes?: string;
  revisedAt?: string;
  createdAt?: string;
}
