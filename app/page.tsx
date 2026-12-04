"use client";
// Startseite: Einstieg in die Suche, Städte, neueste Angebote und geplante Bereiche.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Ortssuche from './Ortssuche';
import LinienFeld from './LinienFeld';
import { AnzeigeKachel } from './Ergebnisliste';
import { supabase } from '../lib/supabase';
import { Filter, Ort, STANDARD_FILTER } from '../lib/filter';
import { Linie } from '../lib/oepnv';
import { Anzeige } from '../lib/suche';
import { BASIS } from '../lib/basis';

const STAEDTE: (Ort & { bild: string })[] = [
  { name: 'Berlin', kurzname: 'Berlin', lat: 52.517, lon: 13.389, osmRelation: 62422, ausdehnung: [13.088, 52.338, 13.761, 52.675], bild: 'from-amber-100 to-orange-200' },
  { name: 'Hamburg', kurzname: 'Hamburg', lat: 53.55, lon: 10.0, osmRelation: 62782, ausdehnung: [9.73, 53.395, 10.325, 53.74], bild: 'from-sky-100 to-blue-200' },
  { name: 'München', kurzname: 'München', lat: 48.137, lon: 11.575, osmRelation: 62428, ausdehnung: [11.36, 48.061, 11.723, 48.248], bild: 'from-emerald-100 to-teal-200' },
  { name: 'Köln', kurzname: 'Köln', lat: 50.938, lon: 6.96, osmRelation: 62578, ausdehnung: [6.772, 50.83, 7.162, 51.085], bild: 'from-rose-100 to-pink-200' },
  { name: 'Frankfurt am Main', kurzname: 'Frankfurt', lat: 50.11, lon: 8.68, osmRelation: 62400, ausdehnung: [8.472, 50.015, 8.8, 50.227], bild: 'from-violet-100 to-indigo-200' },
  { name: 'Leipzig', kurzname: 'Leipzig', lat: 51.34, lon: 12.375, osmRelation: 62649, ausdehnung: [12.237, 51.238, 12.543, 51.448], bild: 'from-lime-100 to-green-200' },
];

// link: schon verfügbar, die Karte führt dorthin
const BALD: { titel: string; text: string; symbol: string; link?: string }[] = [
  { titel: 'Studierende und Wohnheime', text: 'Hochschule wählen, die Linien dorthin sind vorausgewählt. Wohnheime zeigen freie Plätze, WG-Zimmer und Zwischenmiete inklusive.', symbol: 'M12 3 2 8l10 5 10-5-10-5zM6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5' },
  { titel: 'Wohnungstausch', text: '2 Zimmer an der U8 gegen 3 Zimmer an der S41: Inseriere deine Wohnung zum Tausch, wir zeigen passende Tauschpartner entlang deiner Linien.', symbol: 'M7 7h13l-4-4M17 17H4l4 4', link: '/inserieren/' },
  { titel: 'Standort- und Anbindungsanalyse', text: 'Für Neubauprojekte, Bauträger und Privatpersonen: Welche Linien, Haltestellen und Einrichtungen liegen im Umkreis, als fertiger Bericht für jeden Standort.', symbol: 'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
];

// Drei Schritte unter dem Einstieg, jeweils mit schlichtem Linien-Symbol
const SCHRITTE: [string, string, string][] = [
  ['Ort wählen', 'Stadt, Postleitzahl oder einzelne Bezirke, auf Wunsch mit Umkreis.', 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  ['Linien wählen', 'Eine oder mehrere Linien, z. B. U8 und S41, und den maximalen Abstand zur Haltestelle.', 'M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 11h14M9 21l-2-4M15 21l2-4'],
  ['Passend wohnen', 'Du siehst nur Angebote nahe deinen Linien, mit Entfernung zur nächsten Haltestelle.', 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5'],
];

function Symbol({ d }: { d: string }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

export default function Startseite() {
  const router = useRouter();
  const [transaktion, setTransaktion] = useState<Filter['transaktion']>('mieten');
  const [ort, setOrt] = useState<Ort | null>(null);
  const [linien, setLinien] = useState<Linie[]>([]);
  const [umkreis, setUmkreis] = useState(STANDARD_FILTER.linienUmkreisM);
  const [neueste, setNeueste] = useState<Anzeige[] | null>(null);

  useEffect(() => {
    supabase.from('anzeigen').select('*').eq('status', 'aktiv').order('erstellt_am', { ascending: false }).limit(4)
      .then(({ data }) => setNeueste((data as Anzeige[]) ?? []));
  }, []);

  function suchen(teil: Partial<Filter>) {
    try { sessionStorage.setItem('startsuche', JSON.stringify(teil)); } catch { /* Speicher gesperrt */ }
    router.push('/suche/');
  }

  return (
    <div className="w-full flex flex-col">

      {/* --- EINSTIEG: Foto über die ganze Breite, die Kopfzeile liegt durchsichtig darüber --- */}
      <section className="relative -mt-16 bg-zinc-900 text-white">
        <picture>
          <source media="(max-width: 767px)" srcSet={`${BASIS}/banner-handy.webp`} />
          <img src={`${BASIS}/banner.webp`} alt="" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover object-[center_55%]" />
        </picture>
        {/* Dunkler Schleier, damit die weiße Schrift auf dem Foto gut lesbar bleibt */}
        <div className="absolute inset-0 bg-gradient-to-b from-[rgba(24,22,30,.64)] via-[rgba(24,22,30,.42)] to-[rgba(24,22,30,.72)]" />
        <div className="relative max-w-5xl mx-auto px-4 pt-28 pb-16 md:pt-48 md:pb-44 flex flex-col items-center text-center gap-5">
          <h1 className="text-[2.8rem] leading-[1.05] md:text-[4.6rem] font-bold">
            wohnen an<br className="sm:hidden" /> deiner linie
          </h1>
          <p className="text-base md:text-lg text-white/90 max-w-xl leading-relaxed">
            Wähle Bahn, Tram oder Bus und wie nah die Haltestelle sein soll. Du siehst nur Wohnungen und Häuser, die dazu passen.
          </p>

          <div className="w-full max-w-5xl mt-3 bg-white/95 backdrop-blur text-zinc-900 rounded-[26px] shadow-[0_20px_50px_rgba(0,0,0,0.25)] p-2 flex flex-col lg:flex-row lg:items-center gap-2 text-left">
            <div className="flex shrink-0 bg-zinc-100 rounded-[18px] p-1 h-12 self-stretch lg:self-auto">
              {(['mieten', 'kaufen', 'tauschen'] as const).map(t => (
                <button key={t} onClick={() => setTransaktion(t)} aria-pressed={transaktion === t} className={`flex-1 lg:flex-none px-5 rounded-[14px] text-sm font-bold transition ${transaktion === t ? 'bg-white text-marke shadow-sm' : 'text-zinc-600 hover:text-marke'}`}>
                  {{ mieten: 'Mieten', kaufen: 'Kaufen', tauschen: 'Tauschen' }[t]}
                </button>
              ))}
            </div>
            <div className="flex-1 min-w-0 lg:max-w-[17rem] flex items-center gap-2 pl-3 lg:border-l lg:border-zinc-200 [&_input]:border-0 [&_input]:focus:ring-0 [&_input]:h-12 [&_input]:text-base [&_input]:bg-transparent">
              <svg className="w-5 h-5 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              <div className="flex-1 min-w-0"><Ortssuche ort={ort} onChange={setOrt} platzhalter="Ort oder PLZ" /></div>
            </div>
            <div className="flex-[1.4] min-w-0 flex items-center gap-2 pl-3 pr-1 border-t border-zinc-100 pt-2 lg:pt-0 lg:border-t-0 lg:border-l lg:border-zinc-200">
              <svg aria-hidden="true" className="w-5 h-5 text-zinc-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 11h14M9 21l-2-4M15 21l2-4" /><circle cx="9" cy="14" r=".6" fill="currentColor" /><circle cx="15" cy="14" r=".6" fill="currentColor" /></svg>
              <LinienFeld bezug={ort} ort={ort} ausgewaehlt={linien} onChange={setLinien} umkreis={umkreis} onUmkreis={setUmkreis} />
            </div>
            <button onClick={() => suchen({ transaktion, ort, linien, linienUmkreisM: umkreis })} className="h-12 px-8 rounded-[18px] bg-marke text-white font-titel font-semibold text-[17px] hover:bg-marke-dunkel transition flex items-center justify-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              Suchen
            </button>
          </div>

          <p className="text-sm text-white/85">Kostenlos · deutschlandweit · für Bahn, Tram und Bus</p>
        </div>
      </section>

      {/* --- SO FUNKTIONIERT'S --- */}
      <section className="max-w-7xl w-full mx-auto px-4 lg:px-8 pt-14 md:pt-20">
        <h2 className="text-2xl md:text-3xl font-semibold mb-8 text-center">So funktioniert&apos;s</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {SCHRITTE.map(([titel, text, symbol]) => (
            <div key={titel} className="rounded-[28px] bg-zinc-100/70 p-7 flex flex-col gap-3">
              <span className="w-14 h-14 rounded-2xl bg-white text-marke shadow-[0_4px_14px_rgba(8,122,78,0.15)] flex items-center justify-center"><Symbol d={symbol} /></span>
              <h3 className="font-semibold text-xl mt-1">{titel}</h3>
              <p className="text-zinc-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* --- STÄDTE --- */}
      <section className="max-w-7xl w-full mx-auto px-4 lg:px-8 py-14 md:py-20">
        <h2 className="text-2xl md:text-3xl font-semibold mb-6">Beliebte Städte</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {STAEDTE.map(({ bild, ...stadt }) => (
            <button key={stadt.name} onClick={() => suchen({ ort: stadt })}
              className={`group h-28 rounded-[24px] bg-gradient-to-br ${bild} p-4 flex flex-col justify-end text-left hover:shadow-lg hover:-translate-y-0.5 transition`}>
              <span className="font-bold text-lg leading-tight">{stadt.kurzname}</span>
              <span className="text-xs text-zinc-700 group-hover:underline underline-offset-2">Angebote ansehen</span>
            </button>
          ))}
        </div>
      </section>

      {/* --- NEUESTE ANGEBOTE --- */}
      <section className="max-w-7xl w-full mx-auto px-4 lg:px-8 pb-14 md:pb-20">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="text-2xl md:text-3xl font-semibold">Neueste Angebote</h2>
          <Link href="/suche/" className="text-sm font-bold text-marke hover:underline underline-offset-4 shrink-0">Alle ansehen →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8">
          {neueste === null
            ? Array.from({ length: 4 }, (_, i) => <div key={i} className="aspect-[4/3] rounded-2xl bg-zinc-200/70 animate-pulse" />)
            : neueste.map(a => <AnzeigeKachel key={a.id} a={a} />)}
        </div>
      </section>

      {/* --- BALD VERFÜGBAR --- */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 py-14 md:py-20">
          <div className="flex flex-col gap-2 mb-8">
            <h2 className="text-2xl md:text-3xl font-semibold">Neu und bald bei IMMOBIL</h2>
            <p className="text-zinc-600">Daran arbeiten wir gerade. Alles bleibt bei dem, was IMMOBIL ausmacht: der Suche entlang deiner Linien.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {BALD.map(b => (
              <div key={b.titel} className="rounded-[28px] p-7 flex flex-col gap-3 bg-zinc-50">
                <div className="flex items-center justify-between">
                  <span className="w-12 h-12 rounded-2xl bg-white text-marke shadow-[0_4px_14px_rgba(8,122,78,0.15)] flex items-center justify-center"><Symbol d={b.symbol} /></span>
                  {b.link
                    ? <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">Neu</span>
                    : <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">Bald verfügbar</span>}
                </div>
                <h3 className="font-semibold text-lg">{b.link ? <Link href={b.link} className="hover:underline underline-offset-2">{b.titel}</Link> : b.titel}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- FÜR ANBIETER --- */}
      <section className="max-w-7xl w-full mx-auto px-4 lg:px-8 py-14 md:py-20">
        <div className="rounded-[32px] bg-marke text-white p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-xl">
            <h2 className="text-2xl md:text-3xl font-semibold">Du vermietest oder verkaufst?</h2>
            <p className="text-white/90">Inseriere kostenlos und erreiche Menschen, die genau an deiner Linie wohnen wollen. Mit Fotos, Energieausweis und Anfragen direkt in dein Postfach.</p>
          </div>
          <Link href="/inserieren/" className="shrink-0 h-12 px-7 rounded-[18px] bg-white text-marke font-titel font-semibold text-[17px] flex items-center justify-center hover:bg-marke-hell transition">Kostenlos inserieren</Link>
        </div>
      </section>
    </div>
  );
}
