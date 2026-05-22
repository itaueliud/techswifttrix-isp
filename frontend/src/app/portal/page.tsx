'use client';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { portalApi, paymentsApi } from '@/lib/api';
import { Wifi, Clock, Zap, Database, Phone, CheckCircle, Loader2, ArrowLeft, RefreshCw, Shield, Ticket } from 'lucide-react';

type Step = 'plans' | 'auth' | 'payment' | 'processing' | 'success' | 'voucher';

function PlanCard({ plan, selected, onSelect }: any) {
  const dur = (m: number) => { if (!m) return 'Unlimited'; if (m<60) return `${m} Min`; if (m<1440) return `${m/60} Hour${m/60>1?'s':''}`; if (m<10080) return `${Math.round(m/1440)} Day${Math.round(m/1440)>1?'s':''}`; if (m<43200) return `${Math.round(m/10080)} Week${Math.round(m/10080)>1?'s':''}`; return `${Math.round(m/43200)} Month`; };
  const spd = (k: number) => k ? `${(k/1024).toFixed(0)} Mbps` : '∞';
  return (
    <button onClick={() => onSelect(plan)} className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-200 ${selected?.id===plan.id ? 'border-brand-500 bg-brand-500/15 shadow-[0_0_20px_#14b86e30]' : 'border-white/10 bg-white/5 hover:border-brand-500/50 hover:bg-brand-500/5'} ${plan.isFeatured?'ring-1 ring-amber-400/30':''}`}>
      {plan.isFeatured && <div className="inline-flex items-center gap-1 bg-amber-400/20 text-amber-400 text-xs font-semibold px-2 py-0.5 rounded-full mb-2">⭐ Popular</div>}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-white text-base leading-tight">{plan.name}</h3>
          {plan.description && <p className="text-white/50 text-xs mt-0.5">{plan.description}</p>}
        </div>
        <div className="text-right shrink-0">
          <p className="text-2xl font-black text-brand-400">{plan.price}</p>
          <p className="text-white/50 text-xs">KES</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        {plan.durationMinutes && <span className="flex items-center gap-1 text-xs text-white/70 bg-white/10 px-2 py-1 rounded-full"><Clock className="w-3 h-3"/>{dur(plan.durationMinutes)}</span>}
        {plan.downloadSpeedKbps && <span className="flex items-center gap-1 text-xs text-white/70 bg-white/10 px-2 py-1 rounded-full"><Zap className="w-3 h-3"/>{spd(plan.downloadSpeedKbps)}</span>}
        {plan.dataLimitMb && <span className="flex items-center gap-1 text-xs text-white/70 bg-white/10 px-2 py-1 rounded-full"><Database className="w-3 h-3"/>{plan.dataLimitMb}MB</span>}
        {plan.deviceLimit > 1 && <span className="flex items-center gap-1 text-xs text-white/70 bg-white/10 px-2 py-1 rounded-full">📱 {plan.deviceLimit} devices</span>}
      </div>
    </button>
  );
}

function PortalContent() {
  const params = useSearchParams();
  const routerId = params?.get('router') || params?.get('chilli_url') || 'demo-router';
  const mac = params?.get('mac') || params?.get('chilli_mac') || '';
  const ip = params?.get('ip') || params?.get('chilli_ip') || '';

  const [step, setStep] = useState<Step>('plans');
  const [portalData, setPortalData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [paymentId, setPaymentId] = useState('');
  const [processing, setProcessing] = useState(false);
  const [pollCount, setPollCount] = useState(0);
  const [voucherCode, setVoucherCode] = useState('');
  const [error, setError] = useState('');

  const loadPortal = useCallback(async () => {
    try {
      const { data } = await portalApi.getInfo(routerId);
      setPortalData(data);
      // Check existing session
      if (mac) {
        const sess = await portalApi.checkSession(mac);
        if (sess.data.hasSession && sess.data.session?.status === 'active') setStep('success');
      }
    } catch (e) { setError('Unable to load portal. Check your connection.'); }
    finally { setLoading(false); }
  }, [routerId, mac]);

  useEffect(() => { loadPortal(); }, [loadPortal]);

  // Poll payment status
  useEffect(() => {
    if (step !== 'processing' || !paymentId) return;
    const poll = setInterval(async () => {
      try {
        const { data } = await paymentsApi.getStatus(paymentId);
        if (data.status === 'completed') { setStep('success'); clearInterval(poll); }
        else if (data.status === 'failed') { setError('Payment failed. Please try again.'); setStep('plans'); clearInterval(poll); }
        setPollCount(c => c + 1);
        if (pollCount >= 24) { setError('Payment timeout. If charged, contact support.'); setStep('plans'); clearInterval(poll); }
      } catch {}
    }, 5000);
    return () => clearInterval(poll);
  }, [step, paymentId, pollCount]);

  const pay = async () => {
    if (!phone || phone.length < 9) { setError('Enter a valid phone number'); return; }
    setProcessing(true); setError('');
    try {
      const fmtPhone = phone.startsWith('+') ? phone : `+254${phone.replace(/^0/, '')}`;
      const { data } = await portalApi.pay({ phone: fmtPhone, planId: selectedPlan.id, routerId, macAddress: mac, ipAddress: ip });
      setPaymentId(data.id || data.mpesaCheckoutRequestId);
      setStep('processing');
    } catch (e: any) { setError(e.response?.data?.message || 'Payment initiation failed. Try again.'); }
    finally { setProcessing(false); }
  };

  const redeemVoucher = async () => {
    if (!voucherCode) { setError('Enter voucher code'); return; }
    try {
      await portalApi.redeemVoucher(voucherCode, routerId, mac);
      setStep('success');
    } catch { setError('Invalid or used voucher code'); }
  };

  const theme = portalData?.provider?.portalTheme || {};
  const brandColor = theme.primaryColor || '#14b86e';
  const bgGradient = `linear-gradient(135deg, ${theme.bgFrom || '#080f0c'} 0%, ${theme.bgTo || '#0d2518'} 100%)`;

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: bgGradient }}>
      <div className="text-center"><div className="w-12 h-12 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"/><p className="text-white/60 text-sm">Loading portal…</p></div>
    </div>
  );

  if (error && step === 'plans' && !portalData) return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: bgGradient }}>
      <div className="text-center max-w-sm"><Wifi className="w-12 h-12 text-rose-400 mx-auto mb-3"/><p className="text-white font-semibold mb-2">Portal Unavailable</p><p className="text-white/60 text-sm mb-4">{error}</p><button onClick={loadPortal} className="flex items-center gap-2 mx-auto text-brand-400 text-sm"><RefreshCw className="w-4 h-4"/>Retry</button></div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col" style={{ background: bgGradient }}>
      {/* Header */}
      <div className="px-4 pt-8 pb-4 text-center">
        {portalData?.provider?.logoUrl
          ? <img src={portalData.provider.logoUrl} alt="logo" className="h-12 mx-auto mb-3 object-contain"/>
          : <div className="w-14 h-14 bg-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-[0_0_30px_#14b86e50]"><Wifi className="w-7 h-7 text-white"/></div>
        }
        <h1 className="text-xl font-black text-white">{portalData?.provider?.businessName || 'mtaaWIFI'}</h1>
        <p className="text-white/50 text-xs mt-1">{portalData?.router?.locationName || portalData?.router?.ssid || 'Hotspot'}</p>
      </div>

      <div className="flex-1 px-4 pb-8 max-w-md mx-auto w-full">
        {/* STEP: Plans */}
        {step === 'plans' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-white font-bold text-base">Choose Your Plan</h2>
              <button onClick={() => setStep('voucher')} className="flex items-center gap-1 text-xs text-brand-400 bg-brand-500/10 px-3 py-1.5 rounded-full">
                <Ticket className="w-3 h-3"/>Voucher
              </button>
            </div>
            {error && <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-rose-400 text-sm">{error}</div>}
            <div className="space-y-3">
              {(portalData?.plans || []).map((plan: any) => (
                <PlanCard key={plan.id} plan={plan} selected={selectedPlan} onSelect={setSelectedPlan}/>
              ))}
            </div>
            {selectedPlan && (
              <button onClick={() => setStep('auth')} className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all active:scale-[0.98]" style={{ background: `linear-gradient(135deg, ${brandColor}, ${brandColor}cc)`, boxShadow: `0 0 30px ${brandColor}40` }}>
                Continue — KES {selectedPlan.price} →
              </button>
            )}
            <p className="text-center text-white/30 text-xs flex items-center justify-center gap-1"><Shield className="w-3 h-3"/>Secure payments by M-Pesa</p>
          </div>
        )}

        {/* STEP: Auth / Phone */}
        {step === 'auth' && (
          <div className="space-y-4">
            <button onClick={() => setStep('plans')} className="flex items-center gap-1 text-white/60 text-sm hover:text-white transition-colors"><ArrowLeft className="w-4 h-4"/>Back</button>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <p className="text-white/60 text-xs mb-1">Selected Plan</p>
              <div className="flex items-center justify-between"><span className="text-white font-bold">{selectedPlan?.name}</span><span className="text-brand-400 font-black">KES {selectedPlan?.price}</span></div>
            </div>
            {error && <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-rose-400 text-sm">{error}</div>}
            <div>
              <label className="text-white/60 text-xs mb-2 block">M-Pesa Phone Number</label>
              <div className="flex items-center bg-white/10 border border-white/20 rounded-2xl px-4 gap-2 focus-within:border-brand-500 transition-colors">
                <Phone className="w-4 h-4 text-white/40 shrink-0"/>
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="0712 345 678" type="tel" inputMode="numeric" className="flex-1 bg-transparent text-white py-4 text-base outline-none placeholder-white/30"/>
              </div>
              <p className="text-white/40 text-xs mt-2">You'll receive an M-Pesa STK Push prompt on this number.</p>
            </div>
            <button onClick={pay} disabled={processing || !phone} className="w-full py-4 rounded-2xl font-bold text-white text-base disabled:opacity-50 flex items-center justify-center gap-2" style={{ background: `linear-gradient(135deg, ${brandColor}, ${brandColor}cc)` }}>
              {processing ? <><Loader2 className="w-5 h-5 animate-spin"/>Sending STK Push…</> : <>Pay KES {selectedPlan?.price} via M-Pesa</>}
            </button>
          </div>
        )}

        {/* STEP: Processing */}
        {step === 'processing' && (
          <div className="text-center space-y-6 py-8">
            <div className="w-20 h-20 rounded-full border-4 border-brand-500/30 border-t-brand-500 animate-spin mx-auto"/>
            <div>
              <h2 className="text-white font-bold text-lg mb-2">Waiting for Payment</h2>
              <p className="text-white/60 text-sm">Check your phone <span className="text-white font-medium">{phone}</span> for the M-Pesa prompt and enter your PIN.</p>
            </div>
            <div className="bg-white/5 rounded-2xl p-4 text-left space-y-2 text-sm">
              {['Open M-Pesa STK Push on your phone','Enter your M-Pesa PIN','Wait for confirmation'].map((s,i)=>(
                <div key={i} className="flex items-center gap-3 text-white/70"><span className="w-5 h-5 rounded-full bg-brand-500/20 text-brand-400 text-xs flex items-center justify-center font-bold shrink-0">{i+1}</span>{s}</div>
              ))}
            </div>
            <p className="text-white/30 text-xs">Auto-checking every 5 seconds… ({pollCount}/24)</p>
            <button onClick={() => setStep('plans')} className="text-white/40 text-sm underline">Cancel</button>
          </div>
        )}

        {/* STEP: Success */}
        {step === 'success' && (
          <div className="text-center space-y-6 py-8">
            <div className="w-20 h-20 rounded-full bg-brand-500/20 flex items-center justify-center mx-auto animate-pulse-slow">
              <CheckCircle className="w-10 h-10 text-brand-400"/>
            </div>
            <div>
              <h2 className="text-white font-black text-2xl mb-2">You're Connected! 🎉</h2>
              <p className="text-white/60 text-sm">Your internet session is now active. Enjoy browsing!</p>
            </div>
            <div className="bg-brand-500/10 border border-brand-500/30 rounded-2xl p-4 space-y-2 text-sm">
              {selectedPlan && <div className="flex justify-between text-white"><span className="text-white/60">Plan</span><span className="font-bold">{selectedPlan.name}</span></div>}
              {selectedPlan?.durationMinutes && <div className="flex justify-between text-white"><span className="text-white/60">Duration</span><span className="font-bold">{selectedPlan.durationMinutes >= 60 ? `${selectedPlan.durationMinutes/60}h` : `${selectedPlan.durationMinutes}m`}</span></div>}
            </div>
            <div className="space-y-3">
              <a href="http://google.com" className="block w-full py-3 rounded-xl bg-brand-500/20 text-brand-400 font-semibold text-sm text-center">Test Connection →</a>
              <button onClick={() => { setStep('plans'); setSelectedPlan(null); }} className="text-white/40 text-sm underline">Buy Another Plan</button>
            </div>
          </div>
        )}

        {/* STEP: Voucher */}
        {step === 'voucher' && (
          <div className="space-y-4">
            <button onClick={() => setStep('plans')} className="flex items-center gap-1 text-white/60 text-sm hover:text-white"><ArrowLeft className="w-4 h-4"/>Back</button>
            <h2 className="text-white font-bold">Redeem Voucher</h2>
            {error && <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-rose-400 text-sm">{error}</div>}
            <div>
              <label className="text-white/60 text-xs mb-2 block">Voucher Code</label>
              <input value={voucherCode} onChange={e => setVoucherCode(e.target.value.toUpperCase())} placeholder="e.g. ABC123XYZ" className="w-full bg-white/10 border border-white/20 rounded-2xl px-4 py-4 text-white text-center text-xl font-mono tracking-widest outline-none focus:border-brand-500 placeholder-white/20 transition-colors"/>
            </div>
            <button onClick={redeemVoucher} disabled={!voucherCode} className="w-full py-4 rounded-2xl font-bold text-white disabled:opacity-50" style={{ background: `linear-gradient(135deg, ${brandColor}, ${brandColor}cc)` }}>
              Redeem Voucher
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PortalPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#080f0c] flex items-center justify-center"><div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"/></div>}><PortalContent/></Suspense>;
}
