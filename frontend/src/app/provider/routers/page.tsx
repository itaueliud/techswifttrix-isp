'use client';
import { useState, useEffect, useCallback } from 'react';
import { routerApi, plansApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Plus, Router, Wifi, WifiOff, Users, Cpu, HardDrive, RefreshCw, Trash2, Edit, Link2, RotateCcw, Upload, Download, Settings2, X, Eye } from 'lucide-react';
import Link from 'next/link';

function getDefaultPortalUrl() {
  return typeof window !== 'undefined' ? `${window.location.origin}/portal` : '/portal';
}

function buildRouterScript(router: any, portalUrl: string) {
  const hotspotName = router.hotspotName || 'hotspot';
  const ssid = router.ssid || router.name || 'mtaaWIFI';
  const portal = portalUrl || router.captivePortalUrl || getDefaultPortalUrl();

  return [
    '# mtaaWIFI Router Provisioning Script',
    `# Router: ${router.name || 'Unnamed router'}`,
    `# Location: ${router.locationName || 'Unknown location'}`,
    '',
    '/ip hotspot profile',
    `add name=${hotspotName} hotspot-address=0.0.0.0 dns-name=${new URL(portal).hostname} html-directory=hotspot use-radius=yes`,
    '',
    '/ip hotspot walled-garden',
    `add dst-host=${new URL(portal).hostname}`,
    '',
    '/radius',
    'add service=hotspot address=YOUR_RADIUS_SERVER secret=YOUR_RADIUS_SECRET authentication-port=1812 accounting-port=1813',
    '',
    '/ip hotspot',
    `set [ find default=yes ] profile=${hotspotName} interface=${router.interface || 'bridge'}`,
    '',
    '/interface wireless',
    `set [ find default-name=wlan1 ] ssid="${ssid}"`,
    '',
    '# Replace placeholders, then copy/paste into the router terminal.',
    `# Portal URL: ${portal}`,
  ].join('\n');
}

function RouterModal({ router, onClose, onSave }: any) {
  const [form, setForm] = useState<any>(router || { name:'', type:'mikrotik', ipAddress:'', apiPort:8728, apiUsername:'admin', apiPassword:'', locationName:'', ssid:'', hotspotName:'hotspot', captivePortalUrl:'' });
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [portalUrl, setPortalUrl] = useState(router?.captivePortalUrl || '');
  const [scriptPreview, setScriptPreview] = useState('');
  const upd = (k: string, v: any) => setForm((f: any) => ({...f,[k]:v}));

  const save = async () => {
    if (!form.name) { toast.error('Router name required'); return; }
    setLoading(true);
    try {
      const { data } = router?.id ? await routerApi.update(router.id, form) : await routerApi.create(form);
      toast.success(router?.id ? 'Router updated' : 'Router added');
      onSave(data || form);
    } catch (e: any) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  const test = async () => {
    if (!router?.id) { toast.error('Save router first, then test connection'); return; }
    setTesting(true);
    try {
      const { data } = await routerApi.testConnection(router.id);
      data.success ? toast.success(`✅ ${data.message}`) : toast.error(`❌ ${data.message}`);
    } catch { toast.error('Test failed'); }
    finally { setTesting(false); }
  };

  const generateScript = () => {
    if (!form.name) { toast.error('Save the router details first'); return; }
    setScriptPreview(buildRouterScript(form, portalUrl || getDefaultPortalUrl()));
  };

  const copyScript = async () => {
    if (!scriptPreview) {
      generateScript();
      return;
    }
    try {
      await navigator.clipboard.writeText(scriptPreview);
      toast.success('Script copied');
    } catch {
      toast.error('Copy failed');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
          <h2 className="font-semibold text-white">{router?.id ? 'Edit Router' : 'Add New Router'}</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="label">Router Name *</label>
              <input value={form.name} onChange={e=>upd('name',e.target.value)} placeholder="e.g. Westlands Branch Router" className="input"/>
            </div>
            <div>
              <label className="label">Type</label>
              <select value={form.type} onChange={e=>upd('type',e.target.value)} className="input">
                <option value="mikrotik">MikroTik</option>
                <option value="ubiquiti">Ubiquiti / UniFi</option>
                <option value="openwrt">OpenWRT</option>
                <option value="generic">Generic</option>
              </select>
            </div>
            <div>
              <label className="label">IP Address</label>
              <input value={form.ipAddress} onChange={e=>upd('ipAddress',e.target.value)} placeholder="192.168.1.1" className="input"/>
            </div>
            <div>
              <label className="label">API Port</label>
              <input type="number" value={form.apiPort} onChange={e=>upd('apiPort',+e.target.value)} placeholder="8728" className="input"/>
            </div>
            <div>
              <label className="label">API Username</label>
              <input value={form.apiUsername} onChange={e=>upd('apiUsername',e.target.value)} placeholder="admin" className="input"/>
            </div>
            <div className="col-span-2">
              <label className="label">API Password (stored encrypted)</label>
              <input type="password" value={form.apiPassword} onChange={e=>upd('apiPassword',e.target.value)} placeholder={router?.id ? '(leave blank to keep current)' : 'Router password'} className="input"/>
            </div>
            <div>
              <label className="label">WiFi SSID</label>
              <input value={form.ssid} onChange={e=>upd('ssid',e.target.value)} placeholder="e.g. mtaaWIFI-Westlands" className="input"/>
            </div>
            <div>
              <label className="label">Hotspot Profile Name</label>
              <input value={form.hotspotName} onChange={e=>upd('hotspotName',e.target.value)} placeholder="hotspot" className="input"/>
            </div>
            <div className="col-span-2">
              <label className="label">Location Name</label>
              <input value={form.locationName} onChange={e=>upd('locationName',e.target.value)} placeholder="Westlands, Nairobi" className="input"/>
            </div>
            <div className="col-span-2">
              <label className="label">Captive Portal URL</label>
              <input value={portalUrl} onChange={e=>setPortalUrl(e.target.value)} placeholder="https://yourdomain.com/portal" className="input"/>
            </div>
            <div>
              <label className="label">Latitude (optional)</label>
              <input type="number" step="any" value={form.latitude||''} onChange={e=>upd('latitude',e.target.value)} placeholder="-1.2921" className="input"/>
            </div>
            <div>
              <label className="label">Longitude (optional)</label>
              <input type="number" step="any" value={form.longitude||''} onChange={e=>upd('longitude',e.target.value)} placeholder="36.8219" className="input"/>
            </div>
          </div>
          <div className="flex gap-3 pt-2 border-t border-[#1a3526]">
            {router?.id && (
              <button onClick={test} disabled={testing} className="btn-secondary flex items-center gap-2 flex-1">
                {testing ? <div className="w-3 h-3 border-2 border-brand-400 border-t-transparent rounded-full animate-spin"/> : <Link2 className="w-4 h-4"/>}
                Test Connection
              </button>
            )}
            <button onClick={save} disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving…' : router?.id ? 'Update Router' : 'Add Router'}
            </button>
          </div>
          <div className="pt-3 border-t border-[#1a3526] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-white text-sm">Router Script</h3>
                <p className="text-xs text-[#6b9e7e]">Generate the RouterOS provisioning script locally.</p>
              </div>
              <div className="flex gap-2">
                <button onClick={generateScript} className="btn-secondary px-3 text-xs">Preview</button>
                <button onClick={copyScript} className="btn-secondary px-3 text-xs">Copy</button>
              </div>
            </div>
            {scriptPreview && (
              <textarea readOnly value={scriptPreview} className="input min-h-56 font-mono text-xs leading-5 resize-y" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RoutersPage() {
  const [routers, setRouters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<any>(null);
  const [syncing, setSyncing] = useState<string|null>(null);
  const [restarting, setRestarting] = useState<string|null>(null);
  const [selectedRouter, setSelectedRouter] = useState<any>(null);

  const load = useCallback(async () => {
    try { const { data } = await routerApi.getAll(); setRouters(data); }
    catch { toast.error('Failed to load routers'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const del = async (id: string, name: string) => {
    if (!confirm(`Delete router "${name}"? Cannot be undone.`)) return;
    try { await routerApi.delete(id); setRouters(r => r.filter(x => x.id !== id)); toast.success('Router deleted'); }
    catch { toast.error('Failed to delete'); }
  };

  const applyConfig = async (router: any) => {
    setSelectedRouter(router);
  };

  // Sync plan bandwidth profiles to router
  const syncPlans = async (router: any) => {
    setSyncing(router.id);
    try {
      const { data: plans } = await plansApi.getAll();
      const { data } = await routerApi.syncPlans(router.id, plans);
      toast.success(`Synced ${data.synced} plan profiles to ${router.name}`);
    } catch (e: any) { toast.error(e.response?.data?.message || 'Sync failed'); }
    finally { setSyncing(null); }
  };

  const restart = async (router: any) => {
    if (!confirm(`Restart ${router.name}? Users will be briefly disconnected.`)) return;
    setRestarting(router.id);
    try {
      const { data } = await routerApi.restart(router.id);
      toast[data.success ? 'success' : 'error'](data.message);
    } catch { toast.error('Restart failed'); }
    finally { setRestarting(null); }
  };

  const downloadScript = (router: any) => {
    const script = buildRouterScript(router, router.captivePortalUrl || getDefaultPortalUrl());
    const blob = new Blob([script], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `mtaawifi-router-${String(router.name || 'router').replace(/\s+/g, '-')}.rsc`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success('Script downloaded');
  };

  const onlineCount = routers.filter(r => r.status === 'online').length;
  const totalUsers  = routers.reduce((s, r) => s + (r.activeUsers || 0), 0);

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Routers" subtitle="Manage your hotspot routers" onRefresh={load}/>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label:'Total Routers', value:routers.length, icon:Router,  color:'blue' },
            { label:'Online',        value:onlineCount,    icon:Wifi,    color:'green' },
            { label:'Active Users',  value:totalUsers,     icon:Users,   color:'amber' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color==='green'?'bg-brand-500/10 text-brand-400':color==='blue'?'bg-blue-500/10 text-blue-400':'bg-amber-500/10 text-amber-400'}`}><Icon className="w-5 h-5"/></div>
              <div><p className="text-2xl font-bold text-white">{value}</p><p className="text-xs text-[#6b9e7e]">{label}</p></div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button onClick={() => setModal({})} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Add Router</button>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">{[...Array(4)].map((_,i)=><div key={i} className="h-64 shimmer rounded-xl"/>)}</div>
        ) : routers.length === 0 ? (
          <div className="card p-12 text-center">
            <Router className="w-16 h-16 text-[#3d6e52] mx-auto mb-4"/>
            <h3 className="text-lg font-semibold text-white mb-2">No Routers Added</h3>
            <p className="text-[#6b9e7e] mb-4 max-w-md mx-auto">Add your MikroTik, Ubiquiti, or OpenWRT router to start managing hotspot users.</p>
            <button onClick={() => setModal({})} className="btn-primary inline-flex items-center gap-2"><Plus className="w-4 h-4"/>Add First Router</button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {routers.map(router => (
              <div key={router.id} className="card card-hover p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${router.status==='online'?'bg-brand-500/10':'bg-rose-500/10'}`}>
                      {router.status==='online' ? <Wifi className="w-5 h-5 text-brand-400"/> : <WifiOff className="w-5 h-5 text-rose-400"/>}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{router.name}</h3>
                      <p className="text-xs text-[#6b9e7e]">{router.locationName || router.ipAddress || 'No location'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={router.status==='online'?'dot-online':'dot-offline'}/>
                    <span className={`text-xs font-medium ${router.status==='online'?'text-brand-400':'text-rose-400'}`}>{router.status}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[['Users',router.activeUsers||0],[`CPU ${router.cpuLoad??'—'}%`,''],[`RAM ${router.memoryUsed??'—'}%`,'']].map(([l,v])=>(
                    <div key={l as string} className="bg-[#0d1a15] rounded-lg p-2 text-center">
                      <p className="text-sm font-bold text-white">{v||l}</p>
                      {v!=='' && <p className="text-xs text-[#6b9e7e]">{l}</p>}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  <span className="badge-blue text-xs capitalize">{router.type}</span>
                  {router.ssid && <span className="badge-gray text-xs">📶 {router.ssid}</span>}
                  {router.ipAddress && <span className="text-xs text-[#6b9e7e] font-mono">{router.ipAddress}:{router.apiPort}</span>}
                </div>

                {/* Actions */}
                <div className="grid grid-cols-3 gap-1.5 pt-3 border-t border-[#1a3526]">
                  <Link href={`/provider/routers/${router.id}`}
                    className="btn-ghost p-2 text-xs flex items-center justify-center gap-1 text-brand-400 hover:bg-brand-500/10">
                    <Eye className="w-3.5 h-3.5"/>Details
                  </Link>
                  <button onClick={() => setModal(router)} className="btn-ghost p-2 text-xs flex items-center justify-center gap-1">
                    <Edit className="w-3.5 h-3.5"/>Edit
                  </button>
                  <button onClick={() => applyConfig(router)} className="btn-ghost p-2 text-xs flex items-center justify-center gap-1 text-amber-400 hover:bg-amber-500/10">
                    <Settings2 className="w-3.5 h-3.5"/>
                    Configure
                  </button>
                  <button onClick={() => syncPlans(router)} disabled={syncing===router.id} className="btn-ghost p-2 text-xs flex items-center justify-center gap-1">
                    {syncing===router.id ? <div className="w-3.5 h-3.5 border border-brand-400 border-t-transparent rounded-full animate-spin"/> : <Upload className="w-3.5 h-3.5"/>}
                    Sync Plans
                  </button>
                  <button onClick={() => downloadScript(router)} className="btn-ghost p-2 text-xs flex items-center justify-center gap-1 text-blue-400 hover:bg-blue-500/10">
                    <Download className="w-3.5 h-3.5"/>Script
                  </button>
                  <button onClick={() => restart(router)} disabled={restarting===router.id} className="btn-ghost p-2 text-xs flex items-center justify-center gap-1">
                    {restarting===router.id ? <div className="w-3.5 h-3.5 border border-amber-400 border-t-transparent rounded-full animate-spin"/> : <RotateCcw className="w-3.5 h-3.5"/>}
                    Restart
                  </button>
                </div>
                <button onClick={() => del(router.id, router.name)} className="btn-danger w-full mt-1.5 py-1.5 text-xs flex items-center justify-center gap-1">
                  <Trash2 className="w-3.5 h-3.5"/>Delete Router
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {modal !== null && <RouterModal router={modal?.id ? modal : null} onClose={() => setModal(null)} onSave={(savedRouter: any) => { setModal(null); setSelectedRouter(savedRouter || null); load(); }}/>} 
      {selectedRouter && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
              <div>
                <h2 className="font-semibold text-white">Configure Router</h2>
                <p className="text-xs text-[#6b9e7e]">Review the generated script and apply it on your MikroTik.</p>
              </div>
              <button onClick={() => setSelectedRouter(null)} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <div className="card p-4">
                  <p className="text-xs text-[#6b9e7e]">Router</p>
                  <p className="text-white font-semibold">{selectedRouter.name}</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-[#6b9e7e]">Portal URL</p>
                  <p className="text-white font-semibold break-all">{selectedRouter.captivePortalUrl || getDefaultPortalUrl()}</p>
                </div>
              </div>
              <textarea readOnly value={buildRouterScript(selectedRouter, selectedRouter.captivePortalUrl || getDefaultPortalUrl())} className="input min-h-96 font-mono text-xs leading-5 resize-y" />
              <div className="flex gap-3 justify-end">
                <button onClick={() => downloadScript(selectedRouter)} className="btn-secondary">Download Script</button>
                <button onClick={() => setSelectedRouter(null)} className="btn-primary">Done</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
