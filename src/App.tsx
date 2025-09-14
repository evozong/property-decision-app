import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from "recharts";
import { Download, Calculator, Home, TrendingUp, Equal, RefreshCcw, Info, Share2 } from "lucide-react";

/**
 * Property Buy Decision – All‑in‑one calculator (no shadcn)
 * - Pure React + TailwindCSS UI components
 * - Compares OWN vs RENT over a chosen horizon
 * - Affordability (DTI + stress test), price‑to‑rent, breakeven, decision tag
 */

// ---------- Helpers ----------
const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const cf = (n:number) => (isFinite(n) ? n : 0);
function pmt(rate:number, nper:number, pv:number){
  if(rate === 0) return -(pv / nper);
  const r = rate;
  return -(pv * r * Math.pow(1 + r, nper)) / (Math.pow(1 + r, nper) - 1);
}
function toPct(v:number){ return `${(v*100).toFixed(2)}%`; }
function clamp(n:number, min:number, max:number){ return Math.max(min, Math.min(max, n)); }
function saveToUrl(state:any){
  const params = new URLSearchParams();
  Object.entries(state).forEach(([k,v]) => {
    if(typeof v === 'object') params.set(k, JSON.stringify(v));
    else params.set(k, String(v));
  });
  window.history.replaceState(null, "", `?${params.toString()}`);
}
function loadFromUrl(){
  const params = new URLSearchParams(window.location.search);
  const obj:any = {};
  params.forEach((v,k) => {
    try{ obj[k] = JSON.parse(v); }
    catch{ const num = Number(v); obj[k] = isNaN(num) ? v : num; }
  });
  return obj;
}

// ---------- Component ----------
export default function PropertyDecisionApp(){
  const urlState = useMemo(() => loadFromUrl(), []);
  const [inputs, setInputs] = useState(() => ({
    price: urlState.price ?? 1_200_000,
    downPct: urlState.downPct ?? 0.25,
    ratePct: urlState.ratePct ?? 0.045,
    termYears: urlState.termYears ?? 25,
    maintenancePct: urlState.maintenancePct ?? 0.01,
    insurancePct: urlState.insurancePct ?? 0.002,
    propTaxPct: urlState.propTaxPct ?? 0.004,
    hoaAnnual: urlState.hoaAnnual ?? 1200,
    buyerFeesPct: urlState.buyerFeesPct ?? 0.03,
    sellerFeesPct: urlState.sellerFeesPct ?? 0.03,
    monthlyRent: urlState.monthlyRent ?? 3500,
    rentGrowthPct: urlState.rentGrowthPct ?? 0.02,
    vacancyPct: urlState.vacancyPct ?? 0.03,
    appreciationPct: urlState.appreciationPct ?? 0.025,
    altReturnPct: urlState.altReturnPct ?? 0.04,
    incomeMonthly: urlState.incomeMonthly ?? 12_000,
    maxDTI: urlState.maxDTI ?? 0.45,
    horizonYears: urlState.horizonYears ?? 10,
    includeTaxBenefitPct: urlState.includeTaxBenefitPct ?? 0,
    stressRateBps: urlState.stressRateBps ?? 200,
    currency: urlState.currency ?? "S$",
    dark: urlState.dark ?? true,
  }));

  useEffect(() => { saveToUrl(inputs); }, [inputs]);
  useEffect(() => { document.documentElement.classList.toggle('dark', !!inputs.dark); }, [inputs.dark]);

  // Derived values
  const derived = useMemo(() => {
    const price = +inputs.price;
    const down = price * inputs.downPct;
    const loan = price - down;
    const rateMonthly = inputs.ratePct / 12;
    const nper = inputs.termYears * 12;
    const mortgage = -pmt(rateMonthly, nper, loan);

    const maint0 = price * inputs.maintenancePct;
    const ins0 = price * inputs.insurancePct;
    const tax0 = price * inputs.propTaxPct;
    const buyFees = price * inputs.buyerFeesPct;
    const investRate = inputs.altReturnPct;
    const years = Array.from({length: inputs.horizonYears + 1}, (_,i)=>i);

    let ownCum = 0; let rentCum = 0; const series:any[] = [];
    let curRent = inputs.monthlyRent;

    for(const y of years){
      const priceY = price * Math.pow(1 + inputs.appreciationPct, y);
      let ownerOut = 0;
      if(y === 0) ownerOut += down + buyFees;
      ownerOut += mortgage * 12;
      const recurring = (maint0 + ins0 + tax0) * Math.pow(1 + inputs.appreciationPct, y);
      ownerOut += recurring + inputs.hoaAnnual;
      const lockedCash = down + buyFees;
      const oppCost = lockedCash * Math.pow(1 + investRate, y) * investRate;
      ownerOut += oppCost;
      const interestApprox = loan * inputs.ratePct;
      const taxBenefit = interestApprox * inputs.includeTaxBenefitPct;
      ownerOut -= taxBenefit;

      const vacancyAdj = (1 - inputs.vacancyPct);
      const rentAnnual = (curRent * 12) / vacancyAdj;
      const renterOpp = (down + buyFees) * Math.pow(1 + investRate, y) * investRate;
      const renterOut = rentAnnual - renterOpp;

      if(y === inputs.horizonYears){
        const sellFees = priceY * inputs.sellerFeesPct;
        const proceeds = priceY - sellFees;
        ownerOut -= proceeds * 0.05; // placeholder credit
      }

      ownCum += ownerOut; rentCum += renterOut;
      series.push({ year: y, Own: Math.round(ownCum), Rent: Math.round(rentCum) });
      curRent *= (1 + inputs.rentGrowthPct);
    }

    const ownEnd = series.at(-1).Own;
    const rentEnd = series.at(-1).Rent;
    const delta = rentEnd - ownEnd; // positive => owning cheaper
    const ptr = price / (inputs.monthlyRent * 12);
    let breakeven: number | null = null; for(const pt of series){ if(pt.Own <= pt.Rent){ breakeven = pt.year; break; } }
    const dti = (mortgage) / inputs.incomeMonthly;
    const stressed = -pmt((inputs.ratePct + inputs.stressRateBps/10000)/12, nper, loan);
    const dtiStress = stressed / inputs.incomeMonthly;

    let tag: "BUY" | "WAIT" | "RENT" = "WAIT";
    if(dti <= inputs.maxDTI && (breakeven !== null && breakeven <= Math.max(1, Math.min(inputs.horizonYears, Math.round(inputs.horizonYears*0.5)))) && delta > 0){
      tag = "BUY";
    } else if (delta < 0 || dtiStress > inputs.maxDTI){
      tag = "RENT";
    }

    return { price, down, loan, mortgage, nper, series, ownEnd, rentEnd, delta, ptr, breakeven, dti, dtiStress, stressed, tag };
  }, [inputs]);

  const set = (k:string, v:any) => setInputs(s => ({...s, [k]: v}));
  const reset = () => setInputs(loadFromUrl().price ? loadFromUrl() : ({
    price: 1_200_000, downPct: 0.25, ratePct: 0.045, termYears: 25,
    maintenancePct:0.01, insurancePct:0.002, propTaxPct:0.004, hoaAnnual:1200,
    buyerFeesPct:0.03, sellerFeesPct:0.03, monthlyRent:3500, rentGrowthPct:0.02, vacancyPct:0.03,
    appreciationPct:0.025, altReturnPct:0.04, incomeMonthly:12000, maxDTI:0.45, horizonYears:10,
    includeTaxBenefitPct:0, stressRateBps:200, currency:"S$", dark:true
  }));

  const colorTag = derived.tag === "BUY" ? "bg-emerald-500" : derived.tag === "RENT" ? "bg-rose-500" : "bg-amber-500";

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight flex items-center gap-3">
              <Home className="w-8 h-8"/> Should I Buy This Property?
            </h1>
            <p className="text-slate-600 dark:text-slate-400">Compare the total cost of owning vs renting over your time horizon — with affordability and stress tests.</p>
          </div>
          <div className="flex items-center gap-2">
            <Btn variant="secondary" onClick={() => window.print()}><Download className="w-4 h-4 mr-2"/>Print / Save PDF</Btn>
            <Btn variant="outline" onClick={()=>navigator.clipboard.writeText(window.location.href)}><Share2 className="w-4 h-4 mr-2"/>Share</Btn>
            <div className="flex items-center gap-2 pl-2">
              <span className="text-sm">Dark</span>
              <Switch checked={inputs.dark} onChange={(v)=>set('dark', v)} />
            </div>
          </div>
        </header>

        <motion.div initial={{opacity:0, y:8}} animate={{opacity:1, y:0}} transition={{duration:0.4}} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Inputs Card */}
          <Card className="lg:col-span-2">
            <CardHeader title="Inputs" subtitle="Adjust assumptions to fit your market. Percent fields accept decimals (e.g., 0.035 = 3.5%)." icon={<Calculator className='w-5 h-5'/>} />
            <div className="p-4 md:p-6 space-y-6">
              <Section title="Purchase & Loan">
                <Grid two>
                  <Num label={`Price (${inputs.currency})`} value={inputs.price} onChange={v=>set('price', v)} step={10000}/>
                  <Pct label="Down payment (%)" value={inputs.downPct} onChange={v=>set('downPct', v)}/>
                  <Pct label="Interest rate (APR %)" value={inputs.ratePct} onChange={v=>set('ratePct', v)}/>
                  <Num label="Term (years)" value={inputs.termYears} onChange={v=>set('termYears', v)} step={1}/>
                </Grid>
              </Section>

              <Section title="Owner Costs (annual)">
                <Grid two>
                  <Pct label="Maintenance (% of price)" value={inputs.maintenancePct} onChange={v=>set('maintenancePct', v)}/>
                  <Pct label="Insurance (% of price)" value={inputs.insurancePct} onChange={v=>set('insurancePct', v)}/>
                  <Pct label="Property tax (% of price)" value={inputs.propTaxPct} onChange={v=>set('propTaxPct', v)}/>
                  <Num label={`HOA/Condo fees (${inputs.currency}/yr)`} value={inputs.hoaAnnual} onChange={v=>set('hoaAnnual', v)} step={100}/>
                </Grid>
              </Section>

              <Section title="Transaction Fees">
                <Grid two>
                  <Pct label="Buyer fees (% of price)" value={inputs.buyerFeesPct} onChange={v=>set('buyerFeesPct', v)}/>
                  <Pct label="Seller fees (% of sale price)" value={inputs.sellerFeesPct} onChange={v=>set('sellerFeesPct', v)}/>
                </Grid>
              </Section>

              <Section title="Rent Scenario">
                <Grid two>
                  <Num label={`Current monthly rent (${inputs.currency})`} value={inputs.monthlyRent} onChange={v=>set('monthlyRent', v)} step={50}/>
                  <Pct label="Rent growth (annual %)" value={inputs.rentGrowthPct} onChange={v=>set('rentGrowthPct', v)}/>
                  <Pct label="Vacancy risk (%)" value={inputs.vacancyPct} onChange={v=>set('vacancyPct', v)}/>
                </Grid>
              </Section>

              <Section title="Market & Personal Assumptions">
                <Grid two>
                  <Pct label="Home appreciation (annual %)" value={inputs.appreciationPct} onChange={v=>set('appreciationPct', v)}/>
                  <Pct label="Alt. investment return (annual %)" value={inputs.altReturnPct} onChange={v=>set('altReturnPct', v)}/>
                  <Num label={`Monthly income (${inputs.currency})`} value={inputs.incomeMonthly} onChange={v=>set('incomeMonthly', v)} step={100}/>
                  <Pct label="Max DTI (guideline %)" value={inputs.maxDTI} onChange={v=>set('maxDTI', v)}/>
                </Grid>
              </Section>

              <Section title="Horizon & Options">
                <Grid two>
                  <Num label="Decision horizon (years)" value={inputs.horizonYears} onChange={v=>set('horizonYears', v)} step={1}/>
                  <Pct label="Interest tax benefit (of interest)" value={inputs.includeTaxBenefitPct} onChange={v=>set('includeTaxBenefitPct', v)}/>
                  <Num label="Stress test (+bps)" value={inputs.stressRateBps} onChange={v=>set('stressRateBps', v)} step={25}/>
                  <Text label="Currency symbol" value={inputs.currency} onChange={v=>set('currency', v)}/>
                </Grid>
              </Section>

              <div className="flex gap-2">
                <Btn variant="outline" onClick={reset}><RefreshCcw className="w-4 h-4 mr-1"/>Reset</Btn>
              </div>
            </div>
          </Card>

          {/* Right column */}
          <div className="space-y-4">
            <Card>
              <CardHeader title="Decision" subtitle="Rule‑of‑thumb classification based on affordability, breakeven, and net cost delta." icon={<TrendingUp className='w-5 h-5'/>} />
              <div className="p-4 space-y-4">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-white text-sm ${colorTag}`}>{derived.tag}</span>
                <ul className="text-sm space-y-2 text-slate-600 dark:text-slate-400">
                  <li>DTI now: <b>{toPct(derived.dti)}</b> (limit {toPct(inputs.maxDTI)})</li>
                  <li>DTI stressed: <b>{toPct(derived.dtiStress)}</b> at +{inputs.stressRateBps} bps</li>
                  <li>Price‑to‑Rent: <b>{derived.ptr.toFixed(1)}</b></li>
                  <li>Breakeven year: <b>{derived.breakeven ?? '—'}</b></li>
                  <li>Net advantage (Rent − Own) at year {inputs.horizonYears}: <b>{inputs.currency}{fmt.format(derived.delta)}</b> {derived.delta>0?"(owning wins)":"(renting wins)"}</li>
                </ul>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2"><Info className="w-4 h-4 mt-0.5"/> Educational tool using simplified cashflows. Not financial advice.</p>
              </div>
            </Card>

            <Card>
              <CardHeader title="Monthly Payment" subtitle="Based on loan amount and APR." icon={<Equal className='w-5 h-5'/>} />
              <div className="p-4">
                <div className="text-3xl font-semibold">{inputs.currency}{fmt.format(derived.mortgage)}</div>
                <div className="text-sm text-slate-600 dark:text-slate-400">Loan: {inputs.currency}{fmt.format(derived.loan)} • Down: {inputs.currency}{fmt.format(derived.down)} • Term: {inputs.termYears}y</div>
              </div>
            </Card>
          </div>
        </motion.div>

        {/* Chart */}
        <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:0.1}} className="mt-6 grid grid-cols-1 gap-4">
          <Card>
            <CardHeader title="Cumulative Cost: Own vs Rent" subtitle="Positive gap in favour of Own means buying is cheaper by that amount at that year." />
            <div className="p-4">
              <div className="w-full h-72">
                <ResponsiveContainer>
                  <LineChart data={derived.series} margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val:any)=>`${inputs.currency}${fmt.format(val as number)}`}/>
                    <Legend />
                    <Line type="monotone" dataKey="Own" strokeWidth={2} dot={true} />
                    <Line type="monotone" dataKey="Rent" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>
        </motion.div>

        <footer className="mt-8 text-xs text-slate-500 dark:text-slate-400">
          Built for exploration. Update inputs to match your market (stamp duties, taxes, fees). Consider consulting a licensed advisor before making decisions.
        </footer>
      </div>
    </div>
  );
}

// ---------- Minimal UI primitives (Tailwind) ----------
function Card({children, className=""}:{children:any, className?:string}){
  return <div className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm ${className}`}>{children}</div>;
}
function CardHeader({title, subtitle, icon}:{title:string, subtitle?:string, icon?:React.ReactNode}){
  return (
    <div className="px-4 md:px-6 pt-4 md:pt-6 pb-2 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2 font-semibold text-lg">{icon}{title}</div>
      {subtitle && <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{subtitle}</p>}
    </div>
  );
}
function Btn({children, onClick, variant="solid"}:{children:any, onClick?:()=>void, variant?:"solid"|"secondary"|"outline"}){
  const base = "inline-flex items-center rounded-xl px-3 py-2 text-sm font-medium transition";
  const styles = variant === "solid" ? "bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
    : variant === "secondary" ? "bg-slate-100 hover:bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
    : "border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800";
  return <button className={`${base} ${styles}`} onClick={onClick}>{children}</button>;
}
function Section({title, children}:{title:string, children:any}){
  return (<div className="space-y-3"><h3 className="font-semibold text-lg">{title}</h3>{children}</div>);
}
function Grid({two=false, children}:{two?:boolean, children:any}){
  return <div className={`grid gap-4 ${two? 'md:grid-cols-2' : 'grid-cols-1'}`}>{children}</div>;
}
function Row({label, children}:{label:string, children:any}){
  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
      <label className="md:col-span-2 text-sm text-slate-700 dark:text-slate-300">{label}</label>
      <div className="md:col-span-3">{children}</div>
    </div>
  );
}
function InputBase(props:any){
  return <input {...props} className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-400 ${props.className||''}`}/>;
}
function Num({label, value, onChange, step=1}:{label:string, value:number, onChange:(v:number)=>void, step?:number}){
  return (
    <Row label={label}>
      <InputBase type="number" value={value} step={step} onChange={(e:any)=>onChange(Number(e.target.value))}/>
    </Row>
  );
}
function Text({label, value, onChange}:{label:string, value:string, onChange:(v:string)=>void}){
  return (
    <Row label={label}>
      <InputBase type="text" value={value} onChange={(e:any)=>onChange(e.target.value)}/>
    </Row>
  );
}
function Pct({label, value, onChange}:{label:string, value:number, onChange:(v:number)=>void}){
  const [temp, setTemp] = useState(value);
  useEffect(()=>setTemp(value),[value]);
  return (
    <Row label={label}>
      <div className="flex items-center gap-3">
        <InputBase type="number" value={temp} step={0.001} onChange={(e:any)=>setTemp(Number(e.target.value))} onBlur={()=>onChange(Number(temp))} />
        <input type="range" min={0} max={1} step={0.001} value={clamp(isFinite(temp)?temp:0,0,1)} onChange={(e)=>{ const v = Number(e.target.value); setTemp(v); onChange(v); }} className="flex-1" />
      </div>
      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{toPct(value)}</div>
    </Row>
  );
}
function Switch({checked, onChange}:{checked:boolean, onChange:(v:boolean)=>void}){
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" className="sr-only peer" checked={checked} onChange={(e)=>onChange(e.target.checked)} />
      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:bg-slate-900 dark:peer-checked:bg-slate-100 transition" />
      <div className={`absolute left-0.5 top-0.5 w-5 h-5 bg-white dark:bg-slate-900 rounded-full transform transition ${checked? 'translate-x-5': ''}`}></div>
    </label>
  );
}
