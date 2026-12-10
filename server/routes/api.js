import express from 'express';
import mongoose from 'mongoose';
import { PrinterModel } from '../models/Printer.js';
import { MaterialModel } from '../models/Material.js';
import { SettingModel } from '../models/Setting.js';
import { QuoteModel } from '../models/Quote.js';
import { CustomerModel } from '../models/Customer.js';

const router = express.Router();

// Fallback imediato se o MongoDB estiver offline (evita buffering de 10s do Mongoose)
router.use((req, res, next) => {
  if (req.path === '/whatsapp/send' || req.path === '/makerworld/parse') return next();
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: 'MongoDB não conectado. Modo offline ativo.' });
  }
  next();
});

// --- IMPRESSORAS ---
router.get('/printers', async (req, res) => {
  try {
    const printers = await PrinterModel.find().sort({ createdAt: 1 });
    res.json(printers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/printers', async (req, res) => {
  try {
    const { name, price, maintenancePercent, lifespanHours, powerKw } = req.body;
    const maintenanceCost = price * (maintenancePercent || 0.25);
    const depreciationPerHour = lifespanHours > 0 ? (price + maintenanceCost) / lifespanHours : 0;

    const printer = new PrinterModel({
      name,
      price,
      maintenancePercent,
      maintenanceCost,
      lifespanHours,
      powerKw,
      depreciationPerHour,
    });
    await printer.save();
    res.status(201).json(printer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/printers/:id', async (req, res) => {
  try {
    const { name, price, maintenancePercent, lifespanHours, powerKw } = req.body;
    const maintenanceCost = price * (maintenancePercent || 0.25);
    const depreciationPerHour = lifespanHours > 0 ? (price + maintenanceCost) / lifespanHours : 0;

    const printer = await PrinterModel.findByIdAndUpdate(
      req.params.id,
      {
        name,
        price,
        maintenancePercent,
        maintenanceCost,
        lifespanHours,
        powerKw,
        depreciationPerHour,
      },
      { new: true }
    );
    res.json(printer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/printers/:id', async (req, res) => {
  try {
    await PrinterModel.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- MATERIAIS ---
router.get('/materials', async (req, res) => {
  try {
    const materials = await MaterialModel.find().sort({ createdAt: 1 });
    res.json(materials);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/materials', async (req, res) => {
  try {
    const { name, brand, costPerSpool, weightSpoolKg, type, color } = req.body;
    const costPerKg = weightSpoolKg > 0 ? costPerSpool / weightSpoolKg : 0;
    const material = new MaterialModel({
      name,
      brand,
      costPerSpool,
      weightSpoolKg,
      costPerKg,
      type,
      color,
    });
    await material.save();
    res.status(201).json(material);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/materials/:id', async (req, res) => {
  try {
    const { name, brand, costPerSpool, weightSpoolKg, type, color } = req.body;
    const costPerKg = weightSpoolKg > 0 ? costPerSpool / weightSpoolKg : 0;
    const material = await MaterialModel.findByIdAndUpdate(
      req.params.id,
      {
        name,
        brand,
        costPerSpool,
        weightSpoolKg,
        costPerKg,
        type,
        color,
      },
      { new: true }
    );
    res.json(material);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/materials/:id', async (req, res) => {
  try {
    await MaterialModel.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- CONFIGURAÇÕES DA OFICINA ---
router.get('/settings', async (req, res) => {
  try {
    let settings = await SettingModel.findOne({ key: 'global' });
    if (!settings) {
      settings = new SettingModel({ key: 'global' });
      await settings.save();
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/settings', async (req, res) => {
  try {
    const settings = await SettingModel.findOneAndUpdate(
      { key: 'global' },
      { ...req.body, key: 'global' },
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- ORÇAMENTOS (HISTÓRICO) ---
router.get('/quotes', async (req, res) => {
  try {
    const quotes = await QuoteModel.find().sort({ createdAt: -1 });
    res.json(quotes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/quotes', async (req, res) => {
  try {
    if (!req.body.quoteNumber) {
      req.body.quoteNumber = `ORC-${Date.now().toString().slice(-4)}`;
    }
    const quote = new QuoteModel(req.body);
    await quote.save();
    res.status(201).json(quote);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/quotes/:id', async (req, res) => {
  try {
    const quote = await QuoteModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(quote);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/quotes/:id', async (req, res) => {
  try {
    await QuoteModel.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- CLIENTES ---
router.get('/customers', async (req, res) => {
  try {
    const customers = await CustomerModel.find().sort({ name: 1 });
    res.json(customers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/customers', async (req, res) => {
  try {
    const { name, phone, email, googleId, avatarUrl, document, city, state, address, notes } = req.body;
    
    // Evita duplicar cliente se j existir pelo telefone ou e-mail
    const cleanPhone = phone ? phone.replace(/\D/g, '') : '';
    let existing = null;
    if (cleanPhone && cleanPhone.length >= 8) {
      existing = await CustomerModel.findOne({
        phone: { $regex: cleanPhone.slice(-8) }
      });
    }
    if (!existing && email) {
      existing = await CustomerModel.findOne({ email: email.toLowerCase() });
    }
    if (!existing && googleId) {
      existing = await CustomerModel.findOne({ googleId });
    }

    if (existing) {
      if (name) existing.name = name;
      if (phone) existing.phone = phone;
      if (email) existing.email = email;
      if (googleId) existing.googleId = googleId;
      if (avatarUrl) existing.avatarUrl = avatarUrl;
      if (notes) existing.notes = notes;
      await existing.save();
      return res.status(200).json(existing);
    }

    const customer = new CustomerModel({
      name,
      phone,
      email,
      googleId,
      avatarUrl,
      document,
      city,
      state,
      address,
      notes,
    });
    await customer.save();
    res.status(201).json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

function escapeRegexChars(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolveCustomerForQuote(quote) {
  if (!quote) return null;
  if (quote.customerId && mongoose.Types.ObjectId.isValid(quote.customerId)) {
    const byId = await CustomerModel.findById(quote.customerId).lean();
    if (byId) return byId;
  }
  if (quote.customerEmail && quote.customerEmail.trim()) {
    const escapedEmail = escapeRegexChars(quote.customerEmail.trim());
    const byEmail = await CustomerModel.findOne({
      email: { $regex: `^${escapedEmail}$`, $options: 'i' },
    }).lean();
    if (byEmail) return byEmail;
  }
  const cleanPhone = (quote.customerPhone || '').replace(/\D/g, '');
  if (cleanPhone.length >= 8) {
    const byPhone = await CustomerModel.findOne({
      phone: { $regex: escapeRegexChars(cleanPhone.slice(-8)) },
    }).lean();
    if (byPhone) return byPhone;
  }
  return null;
}

router.put('/customers/:id', async (req, res) => {
  try {
    const customer = await CustomerModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (customer && customer.name) {
      const orConditions = [{ customerId: customer._id.toString() }];
      if (customer.email && customer.email.trim()) {
        orConditions.push({
          customerEmail: { $regex: `^${escapeRegexChars(customer.email.trim())}$`, $options: 'i' },
        });
      }
      const cleanPhone = (customer.phone || '').replace(/\D/g, '');
      if (cleanPhone.length >= 8) {
        orConditions.push({
          customerPhone: { $regex: escapeRegexChars(cleanPhone.slice(-8)) },
        });
      }
      await QuoteModel.updateMany(
        { $or: orConditions },
        { $set: { customerName: customer.name, customerId: customer._id.toString() } }
      );
    }
    res.json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/customers/:id', async (req, res) => {
  try {
    await CustomerModel.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- DISPARO WHATSAPP ---
router.post('/whatsapp/send', async (req, res) => {
  try {
    const { phone, message, quoteId } = req.body;
    if (!phone || !message) {
      return res.status(400).json({ error: 'Telefone e mensagem são obrigatórios.' });
    }

    // Normaliza telefone brasileiro (garante DDI 55)
    let cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length === 10 || cleanPhone.length === 11) {
      cleanPhone = `55${cleanPhone}`;
    }

    const settings = mongoose.connection.readyState === 1
      ? await SettingModel.findOne({ key: 'global' }).catch(() => null)
      : null;
    
    // Se houver Evolution API ou Gateway configurado na VPS
    if (settings?.whatsappApiUrl) {
      try {
        const payload = {
          number: cleanPhone,
          text: message,
          textMessage: { text: message }
        };

        const headers = { 'Content-Type': 'application/json' };
        if (settings.whatsappApiKey) {
          headers['apikey'] = settings.whatsappApiKey;
          headers['Authorization'] = `Bearer ${settings.whatsappApiKey}`;
        }

        const response = await fetch(settings.whatsappApiUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10000),
        });

        if (response.ok) {
          if (quoteId) {
            await QuoteModel.findByIdAndUpdate(quoteId, { status: 'sent' });
          }
          return res.json({
            success: true,
            mode: 'api',
            message: 'Mensagem enviada com sucesso via WhatsApp API!',
          });
        }
      } catch (apiErr) {
        console.warn('⚠️ Falha ao disparar via WhatsApp API, gerando link alternativo:', apiErr.message);
      }
    }

    // Modo Padrão: Link direto para WhatsApp Web / App
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
    
    if (quoteId) {
      await QuoteModel.findByIdAndUpdate(quoteId, { status: 'sent' });
    }

    return res.json({
      success: true,
      mode: 'link',
      whatsappUrl,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PARSER MAKERWORLD (ORÇAMENTO AUTOMÁTICO) ---
router.post('/makerworld/parse', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'URL do MakerWorld é obrigatória.' });
    }

    // Validação estrita para aceitar somente MakerWorld
    if (!url.toLowerCase().includes('makerworld.com')) {
      return res.status(400).json({
        error: 'Apenas links oficiais da plataforma MakerWorld são aceitos (ex: https://makerworld.com/pt/models/13038-flying-fish).'
      });
    }

    // Extrai o ID numérico do modelo (ex: models/13038)
    const matchId = url.match(/models\/(\d+)/i);
    if (!matchId) {
      return res.status(400).json({
        error: 'Não foi possível identificar o ID do modelo na URL. Formato esperado: makerworld.com/.../models/{id}...'
      });
    }
    const modelId = matchId[1];

    // Extrai o profileId específico do hash se presente (ex: #profileId-83672)
    const matchProfile = url.match(/profileId[-=](\d+)/i);
    const requestedProfileId = matchProfile ? Number(matchProfile[1]) : null;

    // Consulta a API de design oficial da Bambu Lab / MakerWorld
    const apiRes = await fetch(`https://api.bambulab.com/v1/design-service/design/${modelId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json'
      },
      signal: AbortSignal.timeout(10000)
    });

    if (!apiRes.ok) {
      return res.status(apiRes.status).json({
        error: `Modelo nº ${modelId} não encontrado no MakerWorld ou indisponível.`
      });
    }

    const d = await apiRes.json();
    const rawInstances = Array.isArray(d.instances) ? d.instances : [];

    if (rawInstances.length === 0) {
      return res.status(404).json({
        error: 'Nenhum perfil de impressão fatiado encontrado para este modelo no MakerWorld.'
      });
    }

    const instances = rawInstances.map((inst) => {
      const seconds = Number(inst.prediction) || 0;
      const totalHours = seconds / 3600;
      const printDays = Math.floor(totalHours / 24);
      const remainingHours = totalHours % 24;
      const printHours = Math.floor(remainingHours);
      const printMinutes = Math.round((remainingHours - printHours) * 60);

      const filaments = (inst.instanceFilaments || []).map((f) => ({
        type: (f.type || 'PLA').toUpperCase(),
        color: f.color || '#3b82f6',
        usedG: Number(f.usedG) || 0,
        usedM: Number(f.usedM) || 0,
      }));

      const compatList = [];
      if (inst.extention?.modelInfo?.compatibility?.devProductName) {
        compatList.push(inst.extention.modelInfo.compatibility.devProductName);
      }
      if (Array.isArray(inst.extention?.modelInfo?.otherCompatibility)) {
        inst.extention.modelInfo.otherCompatibility.forEach((c) => {
          if (c.devProductName && !compatList.includes(c.devProductName)) {
            compatList.push(c.devProductName);
          }
        });
      }

      return {
        id: inst.id,
        title: inst.title || 'Perfil de Impressão',
        predictionSeconds: seconds,
        totalHours,
        printDays,
        printHours,
        printMinutes,
        weightGrams: Number(inst.weight) || 0,
        platesCount: inst.extention?.modelInfo?.plates?.length || 1,
        nozzleDiameter: inst.extention?.modelInfo?.compatibility?.nozzleDiameter || 0.4,
        compatibilityPrinters: compatList,
        filaments,
        isDefault: Boolean(inst.isDefault || inst.id === d.defaultInstanceId),
      };
    });

    let selectedInstance = null;
    if (requestedProfileId) {
      selectedInstance = instances.find((i) => i.id === requestedProfileId);
    }
    if (!selectedInstance) {
      selectedInstance = instances.find((i) => i.isDefault) || instances[0];
    }

    const result = {
      designId: Number(modelId),
      title: d.title || 'Modelo MakerWorld',
      coverUrl: d.coverUrl || (instances[0]?.cover || ''),
      creatorName: d.designCreator?.name || 'Designer MakerWorld',
      creatorAvatar: d.designCreator?.avatar || '',
      instances,
      selectedInstance,
      sourceUrl: url,
    };

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao consultar MakerWorld: ' + err.message });
  }
});

// --- MERCADO PAGO: INTEGRAÇÃO PIX ---

// 0. Dados públicos e seguros do orçamento para link direto de pagamento (?pagar=<quoteId>)
router.get('/payments/public/:quoteId', async (req, res) => {
  try {
    const { quoteId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(quoteId)) {
      return res.status(404).json({ error: 'Link de pagamento inválido ou orçamento não encontrado.' });
    }

    const quote = await QuoteModel.findById(quoteId);
    if (!quote) {
      return res.status(404).json({ error: 'Orçamento não encontrado.' });
    }

    const linkedCustomer = await resolveCustomerForQuote(quote);
    const resolvedCustomerName = linkedCustomer?.name?.trim() || quote.customerName;

    const allMaterials = await MaterialModel.find().select('_id name type').lean();
    const matMap = new Map(allMaterials.map((m) => [m._id.toString(), m.name || m.type || '']));

    return res.json({
      success: true,
      quote: {
        id: quote._id.toString(),
        quoteNumber: quote.quoteNumber,
        customerName: resolvedCustomerName,
        date: quote.date,
        status: quote.status,
        paymentStatus: quote.paymentStatus,
        paidAt: quote.paidAt,
        quantity: quote.quantity || 1,
        isRevised: !!quote.isRevised,
        revisionNotes: quote.revisionNotes || '',
        shippingCost: Number((quote.calculation?.shippingCost || quote.shippingCost || 0).toFixed(2)),
        finalAmount: Number((quote.calculation?.finalPriceWithShipping || quote.calculation?.salePriceCash || 0).toFixed(2)),
        modelTitle: quote.makerWorldData?.modelTitle || quote.items?.[0]?.name || 'Impressão 3D',
        coverUrl: quote.makerWorldData?.coverUrl || null,
        items: (quote.items || []).map((i) => ({
          name: i.name,
          quantity: i.quantity || 1,
          materialName: i.materialId ? matMap.get(i.materialId) || '' : '',
        })),
        consumables: (quote.consumables || [])
          .filter((c) => c.name?.trim() && (Number(c.cost) || 0) > 0)
          .map((c) => ({
            name: c.name.trim(),
            quantity: c.quantity ?? 1,
          })),
        pixPayment: quote.pixPayment || null,
      },
    });
  } catch (err) {
    console.error('Erro na rota /payments/public:', err);
    return res.status(500).json({ error: 'Erro ao consultar dados de pagamento: ' + err.message });
  }
});

// 1. Criar Cobrança Pix para um Orçamento
router.post('/payments/pix', async (req, res) => {
  try {
    const { quoteId, fromMaker = false, expiresInHours = 24, forceNew = false } = req.body;
    if (!quoteId) {
      return res.status(400).json({ error: 'quoteId é obrigatório' });
    }

    const quote = await QuoteModel.findById(quoteId);
    if (!quote) {
      return res.status(404).json({ error: 'Orçamento não encontrado' });
    }

    // Obter credenciais do Mercado Pago (via settings no banco ou variável de ambiente)
    const settings = await SettingModel.findOne({ key: 'global' });
    const accessToken = settings?.mercadoPagoAccessToken?.trim() || process.env.MP_ACCESS_TOKEN?.trim();

    if (!accessToken) {
      return res.status(400).json({
        error: 'Token do Mercado Pago não configurado. Por favor, adicione seu Access Token na aba Configurações da Oficina.',
        missingConfig: true,
      });
    }

    const amount = Number(
      (quote.calculation?.finalPriceWithShipping || quote.calculation?.salePriceCash || 0).toFixed(2)
    );

    if (amount <= 0) {
      return res.status(400).json({ error: 'Valor do orçamento inválido para gerar Pix' });
    }

    // Bloqueio de segurança: o cliente só pode pagar após o Maker ter revisado ou aprovado o pedido
    const isApprovedOrRevised = quote.isRevised || quote.status === 'awaiting_payment' || quote.status === 'approved';
    if (!fromMaker && !isApprovedOrRevised && quote.status === 'pending_review') {
      return res.status(400).json({
        error: 'Este pedido ainda está em análise técnica pelo Maker. O pagamento só é liberado após a conferência e aprovação do orçamento.',
        blocked: true,
      });
    }

    const safeHours = Math.min(72, Math.max(0.5, Number(expiresInHours) || 24));

    // Se já existe um pagamento Pix pendente com pelo menos 15 min restantes e mesmo valor, reutiliza
    const hasEnoughValidity =
      quote.pixPayment?.expiresAt &&
      new Date(quote.pixPayment.expiresAt) > new Date(Date.now() + 15 * 60 * 1000);
    const hasSameAmount =
      !quote.pixPayment?.amount || Math.abs(Number(quote.pixPayment.amount) - amount) < 0.01;

    if (
      !forceNew &&
      quote.pixPayment?.qrCode &&
      quote.pixPayment?.status === 'pending' &&
      hasEnoughValidity &&
      hasSameAmount
    ) {
      if (fromMaker && (quote.status === 'pending_review' || quote.status === 'draft')) {
        quote.status = 'awaiting_payment';
        await quote.save();
      }
      return res.json({
        success: true,
        reused: true,
        pix: quote.pixPayment,
        quote,
      });
    }

    // Determinar o URL do webhook (Mercado Pago requer HTTPS)
    const webhookUrl = process.env.WEBHOOK_URL || 'https://bagrelab.pampo.tech/api/webhooks/mercadopago';

    const cleanEmail =
      quote.customerEmail && quote.customerEmail.includes('@')
        ? quote.customerEmail.trim()
        : 'pagamentos@bagrelab.com.br';

    const customerParts = (quote.customerName || 'Cliente').trim().split(/\s+/);
    const firstName = customerParts[0] || 'Cliente';
    const lastName = customerParts.length > 1 ? customerParts.slice(1).join(' ') : 'BagreLab';

    // Expiração padrão de 24h (entre 30 min e 72h) para cliente abrir WhatsApp com calma
    const expirationDate = new Date(Date.now() + safeHours * 60 * 60 * 1000).toISOString();

    const mpPayload = {
      transaction_amount: amount,
      description: `BagreLab - Pedido #${quote.quoteNumber}`,
      payment_method_id: 'pix',
      date_of_expiration: expirationDate,
      payer: {
        email: cleanEmail,
        first_name: firstName,
        last_name: lastName,
      },
      notification_url: webhookUrl,
      external_reference: quote.quoteNumber,
    };

    const mpResponse = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `${quote.quoteNumber}-${Date.now()}`,
      },
      body: JSON.stringify(mpPayload),
    });

    const mpData = await mpResponse.json();

    if (!mpResponse.ok) {
      console.error('Erro Mercado Pago API:', mpResponse.status, mpData);
      return res.status(mpResponse.status).json({
        error: mpData.message || 'Erro ao gerar Pix no Mercado Pago',
        details: mpData,
      });
    }

    const pixData = {
      paymentId: mpData.id ? mpData.id.toString() : null,
      amount,
      qrCode: mpData.point_of_interaction?.transaction_data?.qr_code || null,
      qrCodeBase64: mpData.point_of_interaction?.transaction_data?.qr_code_base64 || null,
      ticketUrl: mpData.point_of_interaction?.transaction_data?.ticket_url || null,
      status: mpData.status || 'pending',
      expiresAt: mpData.date_of_expiration || expirationDate,
      createdAt: new Date(),
    };

    quote.pixPayment = pixData;
    // Se o pedido ainda estava em pending_review ou draft, avança para awaiting_payment
    if (quote.status === 'pending_review' || quote.status === 'draft') {
      quote.status = 'awaiting_payment';
    }
    await quote.save();

    res.json({
      success: true,
      pix: pixData,
      quote,
    });
  } catch (err) {
    console.error('Erro na rota /payments/pix:', err);
    res.status(500).json({ error: 'Erro interno ao processar pagamento Pix: ' + err.message });
  }
});

// 2. Consulta de Status do Pagamento (Polling do Frontend)
router.get('/payments/status/:quoteId', async (req, res) => {
  try {
    const quote = await QuoteModel.findById(req.params.quoteId);
    if (!quote) {
      return res.status(404).json({ error: 'Orçamento não encontrado' });
    }

    if (quote.paymentStatus === 'paid') {
      return res.json({
        paid: true,
        paymentStatus: 'paid',
        status: quote.status,
        paidAt: quote.paidAt,
      });
    }

    if (quote.pixPayment?.paymentId) {
      const settings = await SettingModel.findOne({ key: 'global' });
      const accessToken = settings?.mercadoPagoAccessToken?.trim() || process.env.MP_ACCESS_TOKEN?.trim();

      if (accessToken) {
        try {
          const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${quote.pixPayment.paymentId}`, {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
            },
          });

          if (mpRes.ok) {
            const mpPayment = await mpRes.json();
            quote.pixPayment.status = mpPayment.status;

            if (mpPayment.status === 'approved') {
              quote.paymentStatus = 'paid';
              quote.paidAt = new Date(mpPayment.date_approved || Date.now());
              // Avança para a Fila de Impressão apenas se ainda não estiver em produção ou concluído
              if (!['queued', 'in_production', 'completed'].includes(quote.status)) {
                quote.status = 'queued';
              }
              await quote.save();

              return res.json({
                paid: true,
                paymentStatus: 'paid',
                status: quote.status,
                paidAt: quote.paidAt,
                approvedNow: true,
              });
            }
          }
        } catch (mpErr) {
          console.warn('Erro ao consultar Mercado Pago:', mpErr.message);
        }
      }
    }

    res.json({
      paid: quote.paymentStatus === 'paid',
      paymentStatus: quote.paymentStatus,
      status: quote.status,
      paidAt: quote.paidAt,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Webhook do Mercado Pago (Notificações instantâneas de pagamento)
router.post('/webhooks/mercadopago', async (req, res) => {
  try {
    const paymentId = req.body?.data?.id || req.query?.['data.id'] || req.query?.id;
    const type = req.body?.type || req.body?.action || req.query?.topic || req.query?.type;

    console.log(`[Mercado Pago Webhook] Recebido evento: type=${type}, paymentId=${paymentId}`);

    if (paymentId) {
      const settings = await SettingModel.findOne({ key: 'global' });
      const accessToken = settings?.mercadoPagoAccessToken?.trim() || process.env.MP_ACCESS_TOKEN?.trim();

      if (accessToken) {
        const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        });

        if (mpRes.ok) {
          const mpPayment = await mpRes.json();
          console.log(`[Mercado Pago Webhook] Status do pagamento ${paymentId}: ${mpPayment.status}`);

          if (mpPayment.status === 'approved') {
            const extRef = mpPayment.external_reference;
            const quote = await QuoteModel.findOne({
              $or: [
                { quoteNumber: extRef },
                { 'pixPayment.paymentId': paymentId.toString() },
              ],
            });

            if (quote) {
              quote.paymentStatus = 'paid';
              quote.paidAt = new Date(mpPayment.date_approved || Date.now());
              if (!['queued', 'in_production', 'completed'].includes(quote.status)) {
                quote.status = 'queued';
              }
              if (quote.pixPayment) {
                quote.pixPayment.status = 'approved';
              }
              await quote.save();
              console.log(`[Mercado Pago Webhook] Orçamento #${quote.quoteNumber} pago! Etapa atual: ${quote.status}`);
            }
          }
        }
      }
    }

    res.status(200).send('OK');
  } catch (err) {
    console.error('[Mercado Pago Webhook] Erro ao processar:', err);
    res.status(200).send('OK');
  }
});

router.get('/webhooks/mercadopago', (req, res) => {
  res.status(200).send('Mercado Pago Webhook Active');
});

export default router;
