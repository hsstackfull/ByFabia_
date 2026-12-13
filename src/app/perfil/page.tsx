'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  FileText,
  Heart,
  Ruler,
  CheckCircle2,
  MapPin,
  User,
  LogOut,
  Sparkles,
  Package,
  X,
} from 'lucide-react';

export default function CustomerProfilePage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cpf, setCpf] = useState('');
  const [notes, setNotes] = useState('');

  const [address, setAddress] = useState({
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
  });

  const [measurements, setMeasurements] = useState({
    bust: '88',
    waist: '68',
    hips: '96',
  });

  const [favoriteYarns, setFavoriteYarns] = useState<string[]>(['Algodão Egípcio', 'Seda Pura']);
  const [favoriteColors, setFavoriteColors] = useState<string[]>(['Cru Natural', 'Preto Obsidiana']);
  const [savedNotice, setSavedNotice] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [activeDocModal, setActiveDocModal] = useState<'passport' | 'nfe' | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/user/profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.profile) return;
        const p = data.profile;
        setEmail(p.email || '');

        const prefix = (p.email || '').split('@')[0].toLowerCase();
        const cleanName = (p.name || '').trim();
        setName(cleanName && cleanName.toLowerCase() !== prefix && !cleanName.includes('@') ? cleanName : '');

        setPhone(p.phone || '');
        setCpf(p.cpf || '');
        if (typeof p.notes === 'string') setNotes(p.notes);

        if (p.address) {
          setAddress((prev) => ({
            ...prev,
            cep: p.address.cep || '',
            street: p.address.street || '',
            number: p.address.number || '',
            complement: p.address.complement || '',
            neighborhood: p.address.neighborhood || '',
            city: p.address.city || '',
            state: p.address.state || '',
          }));
        }

        if (p.measurements) {\n          setMeasurements((prev) => ({\n            bust: p.measurements.bust || prev.bust,\n            waist: p.measurements.waist || prev.waist,\n            hips: p.measurements.hips || prev.hips,\n          }));\n        }\n        if (p.preferences) {\n          if (Array.isArray(p.preferences.favoriteYarns)) setFavoriteYarns(p.preferences.favoriteYarns);\n          if (Array.isArray(p.preferences.favoriteColors)) setFavoriteColors(p.preferences.favoriteColors);\n        }\n      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  async function handleCepLookup() {
    const digits = address.cep.replace(/\D/g, '');
    if (digits.length !== 8) return;
    setLoadingCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setAddress((prev) => ({
          ...prev,
          street: data.logradouro || prev.street,
          neighborhood: data.bairro || prev.neighborhood,
          city: data.localidade || prev.city,
          state: (data.uf || prev.state).toUpperCase(),
        }));
      }
    } catch {
      // Silencioso caso a rede do ViaCEP oscile
    } finally {
      setLoadingCep(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);

    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          cpf: cpf.trim(),
          notes: notes.trim(),
          address,\n          measurements,\n          preferences: { favoriteYarns, favoriteColors },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível salvar os dados.');

      setProfileFeedback({ type: 'ok', text: 'CADASTRO E ENDEREÇO ATUALIZADOS' });
      router.refresh();
      setTimeout(() => setProfileFeedback(null), 4000);
    } catch (err: any) {
      setProfileFeedback({ type: 'err', text: err.message || 'Erro ao salvar.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  const persistPreferences = async (nextYarns: string[], nextColors: string[]) => {\n    try {\n      await fetch('/api/user/profile', {\n        method: 'PUT',\n        headers: { 'Content-Type': 'application/json' },\n        body: JSON.stringify({\n          name: name.trim() || 'Cliente',\n          phone: phone.trim(),\n          cpf: cpf.trim(),\n          notes: notes.trim(),\n          address,\n          measurements,\n          preferences: { favoriteYarns: nextYarns, favoriteColors: nextColors },\n        }),\n      });\n    } catch {}\n  };\n\n  const toggleYarn = (yarn: string) => {\n    setFavoriteYarns((prev) => {\n      const next = prev.includes(yarn) ? prev.filter((y) => y !== yarn) : [...prev, yarn];\n      persistPreferences(next, favoriteColors);\n      return next;\n    });\n    setSavedNotice(true);\n    setTimeout(() => setSavedNotice(false), 2500);\n  };

  const toggleColor = (color: string) => {\n    setFavoriteColors((prev) => {\n      const next = prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color];\n      persistPreferences(favoriteYarns, next);\n      return next;\n    });\n    setSavedNotice(true);\n    setTimeout(() => setSavedNotice(false), 2500);\n  };

  const displayFirstName =
    name.trim() && !name.includes('@') ? name.trim().split(/\s+/)[0].toUpperCase() : 'CLIENTE';

  return (
    <div className="min-h-screen bg-prada-cream text-prada-black flex flex-col">
      {/* Faixa Superior */}
      <div className="bg-black text-white text-[10px] tracking-[0.22em] uppercase text-center py-2 px-4">
        ATELIÊ PRIVADO BYFABIA • CADASTRO, MEDIDAS & ACOMPANHAMENTO DE PEÇAS
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-prada-border px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-serif text-xl tracking-[0.3em] uppercase">
            BYFABIA
          </Link>
          <span className="hidden lg:inline text-[10px] uppercase tracking-[0.22em] text-prada-graphite border-l border-prada-border pl-4">
            ÁREA PRIVATIVA • {displayFirstName}
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="border border-prada-border px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] hover:border-black transition-colors"
          >
            Loja
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 bg-black text-white border border-black px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] hover:bg-neutral-800 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Encerrar Sessão</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 md:px-8 py-10 space-y-8 flex-1">
        {/* Resumo Editorial do Cliente */}
        <section className="bg-white border border-prada-border p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-prada-graphite">
              MEMBRO DO ATELIÊ
            </p>
            <h1 className="font-serif text-2xl md:text-3xl tracking-[0.12em] mt-1">
              {name.trim() ? name.trim() : 'Complete seu cadastro'}
            </h1>
            <p className="text-xs text-prada-graphite mt-1">
              {email || 'Sessão ativa'}
              {address.city && address.state ? ` • ${address.city}/${address.state}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.18em]">
            <span className="border border-black px-3 py-1.5 bg-prada-cream">
              {favoriteYarns.length} FIOS FAVORITOS
            </span>
            <span className="border border-black px-3 py-1.5 bg-prada-cream">
              {favoriteColors.length} TONS PREFERIDOS
            </span>
          </div>
        </section>

        {/* Formulário Completo: Nome, Informações & Endereço */}
        <form onSubmit={handleSaveProfile} className="bg-white border border-prada-border p-6 md:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-prada-border pb-4 gap-3">
            <div>
              <h2 className="text-xs uppercase tracking-[0.22em] font-medium flex items-center gap-2">
                <User className="w-4 h-4 stroke-[1.5]" /> DADOS PESSOAIS & ENDEREÇO DE ENTREGA
              </h2>
              <p className="text-[11px] text-prada-graphite mt-1">
                Utilizados para identificação no site, emissão de NF-e e envio segurado.
              </p>
            </div>

            {profileFeedback && (
              <span
                className={`text-[10px] uppercase tracking-[0.16em] px-3 py-1.5 ${
                  profileFeedback.type === 'ok'
                    ? 'bg-black text-white'
                    : 'border border-red-700 text-red-700 bg-red-50'
                }`}
              >
                {profileFeedback.text}
              </span>
            )}
          </div>

          {/* Dados Pessoais */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                NOME COMPLETO *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Digite seu nome completo"
                className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                TELEFONE / WHATSAPP
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(21) 99999-9999"
                className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                CPF (PARA NF-E)
              </label>
              <input
                type="text"
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                placeholder="000.000.000-00"
                className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                OBSERVAÇÕES DE ESTILO OU ATENDIMENTO
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Prefiro peças com caimento mais solto, entregar no horário comercial..."
                className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
              />
            </div>
          </div>

          {/* Endereço */}
          <div className="pt-4 border-t border-prada-border">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[10px] uppercase tracking-[0.2em] font-medium flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 stroke-[1.5]" /> ENDEREÇO COMPLETO
              </h3>
              {loadingCep && (
                <span className="text-[10px] uppercase tracking-[0.16em] text-prada-graphite">
                  BUSCANDO CEP...
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                  CEP
                </label>
                <input
                  type="text"
                  value={address.cep}
                  onChange={(e) => setAddress({ ...address, cep: e.target.value })}
                  onBlur={handleCepLookup}
                  placeholder="00000-000"
                  className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                  LOGRADOURO (RUA / AVENIDA)
                </label>
                <input
                  type="text"
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="Rua, Avenida, Estrada..."
                  className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                  NÚMERO
                </label>
                <input
                  type="text"
                  value={address.number}
                  onChange={(e) => setAddress({ ...address, number: e.target.value })}
                  placeholder="Nº"
                  className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                  COMPLEMENTO
                </label>
                <input
                  type="text"
                  value={address.complement}
                  onChange={(e) => setAddress({ ...address, complement: e.target.value })}
                  placeholder="Apto, Bloco, Casa..."
                  className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                  BAIRRO
                </label>
                <input
                  type="text"
                  value={address.neighborhood}
                  onChange={(e) => setAddress({ ...address, neighborhood: e.target.value })}
                  placeholder="Bairro"
                  className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                  CIDADE
                </label>
                <input
                  type="text"
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  placeholder="Cidade"
                  className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-1.5">
                  ESTADO (UF)
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value.toUpperCase() })}
                  placeholder="RJ"
                  className="w-full h-11 px-3.5 border border-prada-border bg-white focus:border-black focus:outline-none uppercase"
                />
              </div>
            </div>
          </div>

          {/* Medidas Sob Medida + Botão Salvar */}
          <div className="pt-4 border-t border-prada-border flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex-1">
              <h3 className="text-[10px] uppercase tracking-[0.2em] font-medium flex items-center gap-2 mb-3">
                <Ruler className="w-4 h-4 stroke-[1.5]" /> MEDIDAS SOB MEDIDA (ATELIÊ)
              </h3>
              <div className="grid grid-cols-3 gap-3 max-w-md text-xs">
                <div className="border border-prada-border p-3 bg-prada-cream/50">
                  <label className="block text-[9px] uppercase tracking-[0.16em] text-prada-graphite mb-1">
                    BUSTO (CM)
                  </label>
                  <input
                    type="number"
                    value={measurements.bust}
                    onChange={(e) => setMeasurements({ ...measurements, bust: e.target.value })}
                    className="w-full bg-transparent font-semibold text-sm focus:outline-none"
                  />
                </div>
                <div className="border border-prada-border p-3 bg-prada-cream/50">
                  <label className="block text-[9px] uppercase tracking-[0.16em] text-prada-graphite mb-1">
                    CINTURA (CM)
                  </label>
                  <input
                    type="number"
                    value={measurements.waist}
                    onChange={(e) => setMeasurements({ ...measurements, waist: e.target.value })}
                    className="w-full bg-transparent font-semibold text-sm focus:outline-none"
                  />
                </div>
                <div className="border border-prada-border p-3 bg-prada-cream/50">
                  <label className="block text-[9px] uppercase tracking-[0.16em] text-prada-graphite mb-1">
                    QUADRIL (CM)
                  </label>
                  <input
                    type="number"
                    value={measurements.hips}
                    onChange={(e) => setMeasurements({ ...measurements, hips: e.target.value })}
                    className="w-full bg-transparent font-semibold text-sm focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="h-12 px-7 bg-black text-white text-[10px] uppercase tracking-[0.22em] hover:bg-neutral-800 transition-colors shrink-0"
            >
              {savingProfile ? 'SALVANDO...' : 'SALVAR DADOS & ENDEREÇO'}
            </button>
          </div>
        </form>

        {/* Linha do Tempo da Confecção Artesanal */}
        <section className="bg-white border border-prada-border p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-prada-border pb-4 mb-6 gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" /> PEDIDO #1042 • SOB MEDIDA
              </p>
              <h2 className="font-serif text-xl tracking-[0.15em] mt-1">VESTIDO CÁLICE — CRU NATURAL</h2>
            </div>
            <span className="inline-block bg-black text-white text-[10px] uppercase tracking-[0.2em] px-3 py-1.5 w-fit">
              ETAPA ATUAL: EM CONFECÇÃO NO ATELIÊ
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              { step: '01. SELEÇÃO DOS FIOS', done: true, desc: 'Algodão Egípcio certificado separado.' },
              { step: '02. TECELAGEM MANUAL', done: true, desc: 'Pontos geométricos em execução.' },
              { step: '03. REVISÃO ATELIÊ', done: false, desc: 'Controle de medidas e acabamento.' },
              { step: '04. ENVIO & PASSAPORTE', done: false, desc: 'Despacho segurado e NF-e emitida.' },
            ].map((item, i) => (
              <div
                key={i}
                className={`p-4 border ${
                  item.done ? 'border-black bg-prada-cream' : 'border-prada-border opacity-65'
                }`}
              >
                <p className="text-[10px] font-semibold tracking-[0.18em]">{item.step}</p>
                <p className="text-[11px] text-prada-graphite mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t border-prada-border flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setActiveDocModal('passport')}
              className="flex items-center gap-2 border border-black px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-colors"
            >
              <ShieldCheck className="w-4 h-4" /> PASSAPORTE DIGITAL #BF-2026-0042
            </button>
            <button
              type="button"
              onClick={() => setActiveDocModal('nfe')}
              className="flex items-center gap-2 border border-prada-border px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] hover:border-black transition-colors"
            >
              <FileText className="w-4 h-4" /> NOTA FISCAL (SEFAZ / GOV.BR)
            </button>
          </div>
        </section>

        {/* Gostos e Preferências de Curadoria */}
        <section className="bg-white border border-prada-border p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-prada-border pb-4">
            <h2 className="text-xs uppercase tracking-[0.22em] font-medium flex items-center gap-2">
              <Heart className="w-4 h-4 stroke-[1.5]" /> SEUS GOSTOS & CURADORIA PERSONALIZADA
            </h2>
            {savedNotice && (
              <span className="text-[10px] uppercase tracking-widest flex items-center gap-1 text-black">
                <CheckCircle2 className="w-3.5 h-3.5" /> PREFERÊNCIAS SALVAS
              </span>
            )}
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> FIOS DE PREFERÊNCIA
            </p>
            <div className="flex flex-wrap gap-2">
              {['Algodão Egípcio', 'Seda Pura', 'Linho Cru', 'Algodão Mercerizado', 'Viscose Nobre'].map(
                (yarn) => {
                  const active = favoriteYarns.includes(yarn);
                  return (
                    <button
                      type="button"
                      key={yarn}
                      onClick={() => toggleYarn(yarn)}
                      className={`px-4 py-2 text-xs border transition-colors ${
                        active
                          ? 'border-black bg-black text-white'
                          : 'border-prada-border hover:border-black'
                      }`}
                    >
                      {yarn}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-prada-border">
            <p className="text-[10px] uppercase tracking-[0.18em] text-prada-graphite mb-3">
              PALETA & TONS QUE VOCÊ MAIS GOSTA
            </p>
            <div className="flex flex-wrap gap-2">
              {['Cru Natural', 'Off-White', 'Preto Obsidiana', 'Areia Dourada', 'Verde Oliva'].map(
                (color) => {
                  const active = favoriteColors.includes(color);
                  return (
                    <button
                      type="button"
                      key={color}
                      onClick={() => toggleColor(color)}
                      className={`px-4 py-2 text-xs border transition-colors ${
                        active
                          ? 'border-black bg-black text-white'
                          : 'border-prada-border hover:border-black'
                      }`}
                    >
                      {color}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Modal de Passaporte Digital / NF-e */}
      {activeDocModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-black max-w-md w-full p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setActiveDocModal(null)}
              className="absolute top-4 right-4 p-1 hover:opacity-60"
            >
              <X className="w-5 h-5" />
            </button>

            {activeDocModal === 'passport' ? (
              <>
                <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">
                  CERTIFICADO DE AUTENTICIDADE
                </p>
                <h3 className="font-serif text-xl tracking-[0.15em]">PASSAPORTE #BF-2026-0042</h3>
                <div className="border border-prada-border bg-prada-cream p-4 text-xs space-y-2">
                  <p><strong>Peça:</strong> Vestido Cálice — Cru Natural</p>
                  <p><strong>Titular:</strong> {name.trim() || email || 'Cliente Ateliê'}</p>
                  <p><strong>Matéria-prima:</strong> Fio certificado de alta torção</p>
                  <p><strong>Status:</strong> Em confecção manual no ateliê</p>
                </div>
              </>
            ) : (
              <>
                <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">
                  DOCUMENTAÇÃO FISCAL
                </p>
                <h3 className="font-serif text-xl tracking-[0.15em]">NF-E & CONSULTA SEFAZ</h3>
                <p className="text-xs text-prada-graphite leading-relaxed">
                  A Nota Fiscal Eletrônica vinculada ao pedido <strong>#1042</strong> será disponibilizada
                  automaticamente assim que a peça avançar para a etapa de despacho e faturamento.
                </p>
              </>
            )}

            <button
              type="button"
              onClick={() => setActiveDocModal(null)}
              className="w-full h-11 bg-black text-white text-[10px] uppercase tracking-[0.22em]"
            >
              FECHAR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}