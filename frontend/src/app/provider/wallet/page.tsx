'use client';
import { useState, useEffect, useCallback } from 'react';
import { walletApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Wallet, ArrowDownLeft, ArrowUpRight, X, TrendingUp, Clock } from 'lucide-react';
import { format } from 'date-fns';

function WithdrawModal({ balance, onClose, onSuccess }: any) {
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!amount || !phone) { toast.error('Fill all fields'); return; }
    if (Number(amount) < 100) { toast.error('Min withdrawal is KES 100'); return; }
    if (Number(amount) > balance) { toast.error('Insufficient balance'); return; }
    setLoading(true);
    try { await walletApi.requestWithdrawal({ amount: Number(amount), phone, method: 'mpesa' }); toast.success('Withdrawal request submitted!'); onSuccess(); }
    catch (e: any) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
          <h2 className="font-semibold text-white">Withdraw to M-Pesa</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="bg-brand-500/10 border border-brand-500/20 rounded-lg p-4 text-center">
            <p className="text-xs text-[#6b9e7e]">Available Balance</p>
            <p className="text-3xl font-bold text-brand-400">KES {Number(balance).toLocaleString()}</p>
          </div>
          <div><label className="label">Amount (KES)</label><input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Min KES 100" className="input"/></div>
          <div><label className="label">M-Pesa Phone Number</label><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+254712345678" className="input"/></div>
          <p className="text-xs text-[#6b9e7e]">Withdrawals are processed within 24 hours. Platform retains {15}% commission from sales.</p>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button onClick={submit} disabled={loading} className="btn-primary flex-1">{loading ? 'Processing…' : 'Withdraw'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WalletPage() {
  const [balance, setBalance] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [tab, setTab] = useState<'transactions'|'withdrawals'>('transactions');

  const load = useCallback(async () => {
    try {
      const [bal, txns, wds] = await Promise.all([walletApi.getBalance(), walletApi.getTransactions(), walletApi.getWithdrawals()]);
      setBalance(bal.data);
      setTransactions(txns.data.items || []);
      setWithdrawals(wds.data.items || []);
    } catch { toast.error('Failed to load wallet'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const txIcon = (type: string) => {
    if (type === 'credit' || type === 'commission' || type === 'refund') return <ArrowDownLeft className="w-4 h-4 text-brand-400"/>;
    return <ArrowUpRight className="w-4 h-4 text-rose-400"/>;
  };

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Wallet" subtitle="Earnings and withdrawals" onRefresh={load}/>
      <div className="p-6 space-y-6">
        {/* Balance Card */}
        <div className="card p-6 bg-gradient-to-br from-brand-500/10 to-transparent border-brand-500/20">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[#6b9e7e] text-sm mb-1">Available Balance</p>
              <p className="text-4xl font-bold text-brand-400">KES {loading ? '—' : Number(balance?.balance || 0).toLocaleString()}</p>
              {balance?.pendingWithdrawals > 0 && <p className="text-xs text-amber-400 mt-1">KES {Number(balance.pendingWithdrawals).toLocaleString()} pending withdrawal</p>}
            </div>
            <div className="w-12 h-12 bg-brand-500/20 rounded-2xl flex items-center justify-center"><Wallet className="w-6 h-6 text-brand-400"/></div>
          </div>
          <button onClick={() => setShowModal(true)} className="btn-primary mt-4 flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4"/> Withdraw to M-Pesa
          </button>
        </div>

        {/* Tabs */}
        <div className="flex bg-[#0d1a15] border border-[#1a3526] rounded-lg p-1 w-fit">
          {(['transactions','withdrawals'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-md text-sm font-medium capitalize transition-all ${tab===t?'bg-brand-500 text-white':'text-[#6b9e7e] hover:text-white'}`}>{t}</button>
          ))}
        </div>

        {/* Transactions */}
        {tab === 'transactions' && (
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
                <tr>{['Type','Description','Amount','Balance After','Date'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#1a3526]">
                {loading ? [...Array(6)].map((_,i)=><tr key={i}><td colSpan={5} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
                : transactions.length === 0 ? <tr><td colSpan={5} className="text-center py-10"><p className="text-[#6b9e7e]">No transactions yet</p></td></tr>
                : transactions.map(tx => (
                  <tr key={tx.id} className="table-row">
                    <td className="table-cell"><div className="flex items-center gap-2">{txIcon(tx.type)}<span className="capitalize text-xs">{tx.type}</span></div></td>
                    <td className="table-cell text-xs text-[#6b9e7e]">{tx.description || '—'}</td>
                    <td className={`table-cell font-semibold ${tx.type==='credit'||tx.type==='commission'||tx.type==='refund'?'text-brand-400':'text-rose-400'}`}>
                      {tx.type==='credit'||tx.type==='commission'||tx.type==='refund'?'+':'-'}KES {Number(tx.amount).toLocaleString()}
                    </td>
                    <td className="table-cell text-xs">KES {Number(tx.balanceAfter||0).toLocaleString()}</td>
                    <td className="table-cell text-xs">{format(new Date(tx.createdAt), 'dd/MM/yy HH:mm')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Withdrawals */}
        {tab === 'withdrawals' && (
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
                <tr>{['Reference','Amount','Phone','Method','Status','Date'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#1a3526]">
                {loading ? [...Array(4)].map((_,i)=><tr key={i}><td colSpan={6} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
                : withdrawals.length === 0 ? <tr><td colSpan={6} className="text-center py-10"><p className="text-[#6b9e7e]">No withdrawal requests yet</p></td></tr>
                : withdrawals.map(w => (
                  <tr key={w.id} className="table-row">
                    <td className="table-cell font-mono text-xs">{w.reference || w.id.slice(0,8)}</td>
                    <td className="table-cell font-semibold text-rose-400">KES {Number(w.amount).toLocaleString()}</td>
                    <td className="table-cell text-xs">{w.phone}</td>
                    <td className="table-cell text-xs uppercase">{w.method}</td>
                    <td className="table-cell">
                      <span className={`${w.status==='completed'?'badge-green':w.status==='pending'?'badge-amber':w.status==='processing'?'badge-blue':'badge-red'}`}>{w.status}</span>
                    </td>
                    <td className="table-cell text-xs">{format(new Date(w.createdAt), 'dd/MM/yy HH:mm')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showModal && <WithdrawModal balance={balance?.balance || 0} onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); load(); }}/>}
    </div>
  );
}
