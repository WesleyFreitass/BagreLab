import { useState, useEffect } from 'react';
import {
  Customer,
  Printer,
  Material,
  WorkshopSettings,
  SavedQuote,
  QuoteItem,
  AuthUser,
} from './lib/types';
import {
  fetchCustomers,
  saveCustomerApi,
  deleteCustomerApi,
  fetchPrinters,
  savePrinterApi,
  deletePrinterApi,
  fetchMaterials,
  saveMaterialApi,
  deleteMaterialApi,
  fetchSettings,
  saveSettingsApi,
  fetchQuotes,
  saveQuoteApi,
  deleteQuoteApi,
  updateQuoteStatusApi,
  checkBackendHealth,
  getStoredAuthUser,
  saveStoredAuthUser,
  isUserMaker,
} from './lib/api';
import { initialCustomers, initialPrinters, initialMaterials, initialWorkshopSettings } from './lib/calculator';
import { BlueprintBackground } from './components/BlueprintBackground';
import { Navbar, TabType } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { CalculatorTab } from './components/CalculatorTab';
import { MakerWorldTab } from './components/MakerWorldTab';
import { ClientRequestsTab } from './components/ClientRequestsTab';
import { MyRequestsTab } from './components/MyRequestsTab';
import { CustomersTab } from './components/CustomersTab';
import { PrintersTab } from './components/PrintersTab';
import { MaterialsTab } from './components/MaterialsTab';
import { SettingsTab } from './components/SettingsTab';
import { QuotesTab } from './components/QuotesTab';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { LocalRoleSwitcher } from './components/LocalRoleSwitcher';
import { PublicPixPage } from './components/PublicPixPage';
import { PublicReceiptPage } from './components/PublicReceiptPage';

export function App() {
  const [publicPayQuoteId, setPublicPayQuoteId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('pagar');
  });
  const [publicReceiptQuoteId, setPublicReceiptQuoteId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('recibo');
  });
  const [currentUser, setCurrentUser] = useState<AuthUser>(getStoredAuthUser);
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    const user = getStoredAuthUser();
    if (!user.email) return 'home';
    return user.role === 'maker' ? 'client_requests' : 'makerworld';
  });
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [printers, setPrinters] = useState<Printer[]>(initialPrinters);
  const [materials, setMaterials] = useState<Material[]>(initialMaterials);
  const [settings, setSettings] = useState<WorkshopSettings>(initialWorkshopSettings);
  const [quotes, setQuotes] = useState<SavedQuote[]>([]);
  const [importedQuoteData, setImportedQuoteData] = useState<{ items?: QuoteItem[]; notes?: string; targetQuote?: SavedQuote } | null>(null);
  const [makerWorldTargetUrl, setMakerWorldTargetUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Periodic health check polling
  useEffect(() => {
    let intervalId: any;
    async function poll() {
      const isOnline = await checkBackendHealth();
      setIsBackendConnected(isOnline);
    }
    poll();
    intervalId = setInterval(poll, 8000);
    return () => clearInterval(intervalId);
  }, []);

  // Load initial data
  useEffect(() => {
    async function init() {
      try {
        const isOnline = await checkBackendHealth();
        setIsBackendConnected(isOnline);

        const [loadedCustomers, loadedPrinters, loadedMaterials, loadedSettings, loadedQuotes] = await Promise.all([
          fetchCustomers(),
          fetchPrinters(),
          fetchMaterials(),
          fetchSettings(),
          fetchQuotes(),
        ]);

        setCustomers(loadedCustomers);
        setPrinters(loadedPrinters);
        setMaterials(loadedMaterials);
        setSettings(loadedSettings);
        setQuotes(loadedQuotes);
      } catch (err) {
        console.warn('Iniciando com dados locais/cache:', err);
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, []);

  // Update stored user - strictly enforce only wesleysirica@gmail.com is Maker
  const handleUpdateCurrentUser = (user: AuthUser) => {
    const isMaker = isUserMaker(user.email);
    const updated: AuthUser = {
      ...user,
      role: isMaker ? 'maker' : 'client',
    };
    setCurrentUser(updated);
    saveStoredAuthUser(updated);

    if (isMaker) {
      setActiveTab('client_requests');
    } else {
      setActiveTab('makerworld');
    }
  };

  const handleLogout = () => {
    const guest: AuthUser = {
      id: '',
      name: 'Visitante',
      email: '',
      phone: '',
      role: 'client',
    };
    handleUpdateCurrentUser(guest);
    setActiveTab('home');
  };

  // Customer handlers
  const handleSaveCustomer = async (customer: Partial<Customer>): Promise<Customer> => {
    const saved = await saveCustomerApi(customer);
    const [updatedCustomers, updatedQuotes] = await Promise.all([
      fetchCustomers(),
      fetchQuotes(),
    ]);
    setCustomers(updatedCustomers);
    setQuotes(updatedQuotes);
    return saved;
  };

  const handleDeleteCustomer = async (id: string) => {
    await deleteCustomerApi(id);
    const updated = await fetchCustomers();
    setCustomers(updated);
  };

  // Handlers for Printers
  const handleSavePrinter = async (printer: Partial<Printer>) => {
    const saved = await savePrinterApi(printer);
    setPrinters((prev) => {
      const idx = prev.findIndex((p) => p.id === saved.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [...prev, saved];
    });
  };

  const handleDeletePrinter = async (id: string) => {
    await deletePrinterApi(id);
    setPrinters((prev) => prev.filter((p) => p.id !== id));
  };

  // Handlers for Materials
  const handleSaveMaterial = async (material: Partial<Material>) => {
    const saved = await saveMaterialApi(material);
    setMaterials((prev) => {
      const idx = prev.findIndex((m) => m.id === saved.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [...prev, saved];
    });
  };

  const handleDeleteMaterial = async (id: string) => {
    await deleteMaterialApi(id);
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  // Handlers for Settings
  const handleSaveSettings = async (newSettings: WorkshopSettings) => {
    const saved = await saveSettingsApi(newSettings);
    setSettings(saved);
  };

  // Handlers for Quotes
  const handleSaveQuote = async (quote: Partial<SavedQuote>): Promise<SavedQuote> => {
    const saved = await saveQuoteApi(quote);
    setQuotes((prev) => {
      const idx = prev.findIndex((q) => q.id === saved.id || (saved._id && q._id === saved._id));
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [saved, ...prev];
    });
    return saved;
  };

  const handleDeleteQuote = async (id: string) => {
    await deleteQuoteApi(id);
    setQuotes((prev) => prev.filter((q) => q.id !== id && q._id !== id));
  };

  const handleUpdateQuoteStatus = async (id: string, status: SavedQuote['status']) => {
    await updateQuoteStatusApi(id, status);
    setQuotes((prev) =>
      prev.map((q) => (q.id === id || q._id === id ? { ...q, status } : q))
    );
  };

  // Sync updated quote returned by Pix generation/polling without extra API PUT
  const handleSyncQuote = (updated: SavedQuote) => {
    const targetId = updated.id || updated._id;
    if (!targetId) return;
    setQuotes((prev) =>
      prev.map((q) => (q.id === targetId || q._id === targetId ? { ...q, ...updated, id: targetId } : q))
    );
  };

  // Handler for Client Submitting Quote Request from MakerWorld
  const handleSubmitClientQuote = async (
    quoteData: Partial<SavedQuote>,
    decision: 'confirm_quote' | 'direct_print'
  ): Promise<SavedQuote> => {
    // 1. Ensure client is saved in customers collection (without duplicating)
    let linkedCustomerId: string | undefined;
    if (currentUser.name && currentUser.phone) {
      const cleanPhone = currentUser.phone.replace(/\D/g, '');
      const existing = customers.find((c) => {
        const cPhone = c.phone ? c.phone.replace(/\D/g, '') : '';
        const matchPhone = cleanPhone && cPhone && (cleanPhone.slice(-8) === cPhone.slice(-8));
        const matchEmail = currentUser.email && c.email && currentUser.email.toLowerCase() === c.email.toLowerCase();
        return matchPhone || matchEmail;
      });

      const customerRecord = await handleSaveCustomer({
        id: existing?.id,
        name: currentUser.name,
        phone: currentUser.phone,
        email: currentUser.email || existing?.email,
        googleId: currentUser.googleId || existing?.googleId,
        avatarUrl: currentUser.avatarUrl || existing?.avatarUrl,
        notes: existing?.notes || `Cliente cadastrado via login com Google / Pedido MakerWorld`,
      });
      linkedCustomerId = customerRecord.id;
    }

    // 2. Save quote
    const saved = await handleSaveQuote({
      ...quoteData,
      quoteNumber: quoteData.quoteNumber || `ORC-${Date.now().toString().slice(-4)}`,
      customerId: linkedCustomerId,
      customerName: currentUser.name || quoteData.customerName || 'Cliente',
      customerPhone: currentUser.phone || quoteData.customerPhone || '',
      customerEmail: currentUser.email || quoteData.customerEmail || '',
      clientDecision: decision,
      status: 'pending_review',
    });

    return saved;
  };

  const handleImportFromMakerWorld = (data: { modelTitle: string; items: QuoteItem[]; notes?: string }) => {
    setImportedQuoteData({ items: data.items, notes: data.notes });
    setActiveTab('calculator');
  };

  // Handlers for Auth
  const handleAuthSuccess = async (authUser: AuthUser) => {
    handleUpdateCurrentUser(authUser);
    setIsAuthModalOpen(false);

    // Automatically save or update customer record in database without duplicating
    if (authUser.name && authUser.phone) {
      const cleanPhone = authUser.phone.replace(/\D/g, '');
      const existing = customers.find((c) => {
        const cPhone = c.phone ? c.phone.replace(/\D/g, '') : '';
        const matchPhone = cleanPhone && cPhone && (cleanPhone.slice(-8) === cPhone.slice(-8));
        const matchEmail = authUser.email && c.email && authUser.email.toLowerCase() === c.email.toLowerCase();
        return matchPhone || matchEmail;
      });

      await handleSaveCustomer({
        id: existing?.id,
        name: authUser.name,
        email: authUser.email || existing?.email,
        phone: authUser.phone,
        googleId: authUser.googleId || existing?.googleId,
        avatarUrl: authUser.avatarUrl || existing?.avatarUrl,
        notes: existing?.notes || `Cadastrado automaticamente via autenticação Google`,
      });
    }
  };

  // Count pending client requests for Maker inbox badge
  const pendingRequestsCount = quotes.filter(
    (q) => q.status === 'pending_review' || (q.clientDecision && q.status !== 'completed' && q.status !== 'cancelled')
  ).length;

  // Checkout público direto via link de WhatsApp (?pagar=<quoteId>)
  if (publicPayQuoteId) {
    return (
      <PublicPixPage
        quoteId={publicPayQuoteId}
        onOpenReceipt={(receiptId) => {
          setPublicPayQuoteId(null);
          setPublicReceiptQuoteId(receiptId);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', `/?recibo=${receiptId}`);
          }
        }}
        onExit={() => {
          setPublicPayQuoteId(null);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', '/');
          }
        }}
      />
    );
  }

  // Recibo público direto via link de WhatsApp (?recibo=<quoteId>)
  if (publicReceiptQuoteId) {
    return (
      <PublicReceiptPage
        quoteId={publicReceiptQuoteId}
        onOpenPayment={(payId) => {
          setPublicReceiptQuoteId(null);
          setPublicPayQuoteId(payId);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', `/?pagar=${payId}`);
          }
        }}
        onExit={() => {
          setPublicReceiptQuoteId(null);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', '/');
          }
        }}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500 font-medium">
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Carregando plataforma BagreLab...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#ece5db] text-[#1e1b18] flex flex-col font-sans relative selection:bg-[#1b3a28] selection:text-white">
      {/* Blueprint & Technical Drawings Background Watermark */}
      <BlueprintBackground />

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isBackendConnected={isBackendConnected}
        currentUser={currentUser}
        pendingRequestsCount={pendingRequestsCount}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        onSwitchUser={handleUpdateCurrentUser}
      />

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-7 pb-20 md:pb-7">
        {/* TELA INICIAL (QUANDO TAB === 'home') */}
        {activeTab === 'home' && (
          <LandingPage
            printers={printers}
            materials={materials}
            settings={settings}
            currentUser={currentUser}
            onOpenLogin={() => setIsAuthModalOpen(true)}
            onSubmitClientQuote={handleSubmitClientQuote}
            onNavigateToMakerWorld={(targetUrl) => {
              if (targetUrl) setMakerWorldTargetUrl(targetUrl);
              setActiveTab('makerworld');
            }}
            onNavigateToMyRequests={() => setActiveTab('my_requests')}
          />
        )}

        {/* MAKER INBOX: SOLICITAÇÕES DE CLIENTES */}
        {currentUser.email && activeTab === 'client_requests' && (
          <ClientRequestsTab
            quotes={quotes}
            materials={materials}
            printers={printers}
            settings={settings}
            customers={customers}
            onUpdateStatus={handleUpdateQuoteStatus}
            onDeleteQuote={handleDeleteQuote}
            onSaveQuote={handleSaveQuote}
            onQuoteUpdated={handleSyncQuote}
            onOpenInCalculator={(quote) => {
              setImportedQuoteData({
                items: quote.items,
                notes: quote.notes,
                targetQuote: quote,
              });
              setActiveTab('calculator');
            }}
          />
        )}

        {/* CLIENT PORTAL: MINHAS SOLICITAÇÕES */}
        {activeTab === 'my_requests' && (
          <MyRequestsTab
            quotes={quotes}
            currentUser={currentUser}
            materials={materials}
            printers={printers}
            customers={customers}
            onOpenMakerWorld={() => setActiveTab('makerworld')}
            onDeleteQuote={handleDeleteQuote}
            onQuoteUpdated={handleSyncQuote}
          />
        )}

        {/* CALCULADORA PRINCIPAL (MAKER) */}
        {currentUser.email && activeTab === 'calculator' && (
          <CalculatorTab
            printers={printers}
            materials={materials}
            settings={settings}
            customers={customers}
            importedData={importedQuoteData}
            onSaveQuote={async (quote) => {
              await handleSaveQuote(quote);
            }}
            onQuickSaveCustomer={handleSaveCustomer}
          />
        )}

        {/* ORÇADOR AUTOMÁTICO MAKERWORLD (AUTHENTICATED OU GUEST) */}
        {activeTab === 'makerworld' && (
          <MakerWorldTab
            printers={printers}
            materials={materials}
            settings={settings}
            currentUser={currentUser}
            initialUrl={makerWorldTargetUrl}
            onRequireAuth={() => setIsAuthModalOpen(true)}
            onSubmitClientQuote={handleSubmitClientQuote}
            onImportToCalculator={handleImportFromMakerWorld}
            onNavigateToMyRequests={() => setActiveTab('my_requests')}
          />
        )}

        {/* GESTÃO DE CLIENTES */}
        {currentUser.email && activeTab === 'customers' && (
          <CustomersTab
            customers={customers}
            quotes={quotes}
            onSaveCustomer={handleSaveCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onSelectCustomerForQuote={() => {
              setActiveTab('calculator');
            }}
          />
        )}

        {/* IMPRESSORAS */}
        {currentUser.email && activeTab === 'printers' && (
          <PrintersTab
            printers={printers}
            onSavePrinter={handleSavePrinter}
            onDeletePrinter={handleDeletePrinter}
          />
        )}

        {/* FILAMENTOS & MATERIAIS */}
        {currentUser.email && activeTab === 'materials' && (
          <MaterialsTab
            materials={materials}
            onSaveMaterial={handleSaveMaterial}
            onDeleteMaterial={handleDeleteMaterial}
          />
        )}

        {/* CONFIGURAÇÕES DA OFICINA */}
        {currentUser.email && activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            onSaveSettings={handleSaveSettings}
          />
        )}

        {/* HISTÓRICO DE ORÇAMENTOS */}
        {currentUser.email && activeTab === 'quotes' && (
          <QuotesTab
            quotes={quotes}
            materials={materials}
            printers={printers}
            customers={customers}
            onDeleteQuote={handleDeleteQuote}
            onQuoteUpdated={handleSyncQuote}
          />
        )}
      </main>

      {/* Google Auth & WhatsApp Modal */}
      <GoogleAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        title="Identifique-se com sua Conta Google"
        subtitle="Informe seu WhatsApp com DDD para o Maker poder entrar em contato e enviar a proposta oficial."
      />

      {/* RODAPÉ COM SELOS DE OFICINA */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-3 sm:py-4 mb-16 md:mb-0 flex flex-col sm:flex-row items-center justify-between text-xs font-mono-tech text-[#5C5349] border-t border-[#C8BFA8] no-print mt-auto gap-2">
        <div className="flex items-center gap-2">
          <img
            src="/bagre-foco-silhueta-preto-transparente.png"
            alt="BagreLab"
            className="h-6 w-auto object-contain opacity-80"
          />
          <div className="flex items-center gap-1.5">
            <span className="font-logo font-bold tracking-wide text-[#221E1B]">BAGRELAB</span>
            <span className="opacity-70">// SISTEMA DE ORÇAMENTO DE IMPRESSÃO 3D</span>
          </div>
        </div>
        <div>
          <span>PAMPO TECH • BLUMENAU/SC</span>
        </div>
      </footer>

      {/* Seletor de Papéis restrito exclusivamente a desenvolvimento local */}
      <LocalRoleSwitcher
        currentUser={currentUser}
        onSwitchUser={handleUpdateCurrentUser}
        setActiveTab={setActiveTab}
      />
    </div>
  );
}
export default App;
