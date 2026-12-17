import mongoose, { Schema, models } from 'mongoose';

const OrderSchema = new Schema({
  orderNumber: { type: String, required: true, unique: true },
  customerEmail: { type: String, required: true },
  customerName: { type: String, required: true },
  customerCpf: { type: String, required: true },
  items: [{
    productId: String,
    name: String,
    price: Number,
    quantity: Number,
    size: String,
    color: String,
    customMeasurements: {
      bust: Number,
      waist: Number,
      hips: Number,
    },
    digitalPassportCode: String, // Passaporte Digital Único
  }],
  shipping: {
    cep: String,
    address: String,
    cost: Number,
    isFreeShipping: Boolean,
    mercadoLivreShipmentId: String,
  },
  totalAmount: { type: Number, required: true },
  // Linha do Tempo da Confecção Artesanal
  productionStage: {
    type: String,
    enum: ['SELECAO_FIOS', 'EM_CONFECCAO', 'REVISAO_ATELIE', 'ENVIADO', 'ENTREGUE'],
    default: 'SELECAO_FIOS',
  },
  paymentStatus: { type: String, enum: ['PENDENTE', 'APROVADO', 'ESTORNADO'], default: 'PENDENTE' },
  mercadoLivrePaymentId: { type: String },
  mercadoPagoPreferenceId: { type: String },
  mercadoPagoPaymentId: { type: String },
  // Nota Fiscal Autenticada SEFAZ / Gov.br
  invoice: {
    status: { type: String, enum: ['AGUARDANDO_PAGAMENTO', 'EMITIDA', 'ERRO'], default: 'AGUARDANDO_PAGAMENTO' },
    nfeNumber: String,
    accessKey: String,
    pdfUrl: String,
  },
  termsAcceptedAt: { type: Date, required: true },
}, { timestamps: true });

export default models.Order || mongoose.model('Order', OrderSchema);
