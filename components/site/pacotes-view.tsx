"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageCard } from "@/components/site/package-card";

type Cat = "Todos" | "Aéreos" | "Rodoviários" | "Cruzeiros" | "Internacional";

const defaultPackages = [
  { id: 1,  name: "Circuito Andino",             flag: "🇦🇷🇨🇱🇧🇴", location: "Argentina · Chile · Bolívia", subtitle: "Aventura pela Cordilheira",           includes: "Ônibus + Hotel + Passeios + Guia local + Transfer", duration: "12 dias",   type: "Turismo de aventura",    entry: "100,00", installments: 12, monthly: "188", total: "2.360", img: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1000", category: "Rodoviários" as Cat,   tag: "Mais vendido" },
  { id: 2,  name: "Circuito Patagônia",          flag: "🇦🇷🇨🇱",    location: "Argentina · Chile",           subtitle: "Natureza selvagem no fim do mundo",   includes: "Ônibus + Hotel + Passeios + Guia local + Transfer", duration: "10 dias",   type: "Ecoturismo",             entry: "100,00", installments: 12, monthly: "228", total: "2.833", img: "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&q=80&w=1000", category: "Rodoviários" as Cat,   tag: "Destaque" },
  { id: 3,  name: "Inverno Argentina",           flag: "🇦🇷",       location: "Bariloche · Mendoza",         subtitle: "Neve, chocolate e lagos alpinos",     includes: "Ônibus + Hotel + Passeios + Guia local + Transfer", duration: "8 dias",    type: "Turismo de inverno",     entry: "100,00", installments: 12, monthly: "137", total: "1.747", img: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=1000", category: "Rodoviários" as Cat,   tag: "Inverno" },
  { id: 4,  name: "Buenos Aires",                flag: "🇦🇷",       location: "Argentina",                   subtitle: "Tango, cultura e gastronomia",        includes: "Aéreo + Hotel + Passeios + Guia local + Transfer",  duration: "5 dias",    type: "Pacote Aéreo",           entry: "100,00", installments: 12, monthly: "149", total: "1.890", img: "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?auto=format&fit=crop&q=80&w=1000", category: "Aéreos" as Cat,        tag: "Cidade" },
  { id: 5,  name: "Santiago & Valparaíso",       flag: "🇨🇱",       location: "Chile",                       subtitle: "Arte, vinho e arquitetura colonial",  includes: "Aéreo + Hotel + Passeios + Guia local + Transfer",  duration: "5 dias",    type: "Pacote Aéreo",           entry: "100,00", installments: 12, monthly: "166", total: "2.100", img: "https://images.unsplash.com/photo-1553697388-94e804e2f0f6?auto=format&fit=crop&q=80&w=1000", category: "Aéreos" as Cat,        tag: "Chile" },
  { id: 6,  name: "Machu Picchu & Cusco",        flag: "🇵🇪",       location: "Peru",                        subtitle: "A maravilha do mundo inca",           includes: "Aéreo + Hotel + Passeios + Guia local + Transfer",  duration: "8 dias",    type: "Pacote Aéreo",           entry: "100,00", installments: 12, monthly: "425", total: "5.200", img: "https://images.unsplash.com/photo-1587547131116-a0655a526190?auto=format&fit=crop&q=80&w=1000", category: "Internacional" as Cat, tag: "Exclusivo" },
  { id: 7,  name: "Deserto Atacama",             flag: "🇨🇱",       location: "Norte do Chile",              subtitle: "Imersão no deserto mais árido",       includes: "Aéreo + Hotel + Passeios + Guia local + Transfer",  duration: "6 dias",    type: "Turismo de aventura",    entry: "100,00", installments: 12, monthly: "308", total: "3.800", img: "https://images.unsplash.com/photo-1574484284002-952d92456975?auto=format&fit=crop&q=80&w=1000", category: "Internacional" as Cat, tag: "Paisagens" },
  { id: 8,  name: "Salar de Uyuni",              flag: "🇧🇴",       location: "Bolívia",                     subtitle: "O maior espelho do mundo",            includes: "Aéreo + Hotel + Passeios + Guia local + Transfer",  duration: "6 dias",    type: "Turismo de aventura",    entry: "100,00", installments: 12, monthly: "275", total: "3.400", img: "https://images.unsplash.com/photo-1580619305218-8423a7ef79b4?auto=format&fit=crop&q=80&w=1000", category: "Internacional" as Cat, tag: "Deserto" },
  { id: 9,  name: "Cruzeiro América do Sul",     flag: "🇧🇷🇺🇾🇦🇷", location: "Brasil · Uruguai · Argentina", subtitle: "Litoral sul-americano a bordo",       includes: "Cruzeiro + Cabine + Pensão completa + Entretenimento", duration: "7 noites", type: "Cruzeiro marítimo",     entry: "100,00", installments: 12, monthly: "258", total: "3.200", img: "https://images.unsplash.com/photo-1548574505-5e239809ee19?auto=format&fit=crop&q=80&w=1000", category: "Cruzeiros" as Cat,     tag: "Oferta" },
  { id: 10, name: "Cruzeiro Patagônia",          flag: "🇨🇱🇦🇷",    location: "Chile · Argentina",           subtitle: "Fjords e geleiras do fim do mundo",   includes: "Cruzeiro + Cabine + Pensão completa + Entretenimento", duration: "10 noites",type: "Cruzeiro marítimo",     entry: "100,00", installments: 12, monthly: "491", total: "5.900", img: "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&q=80&w=1000", category: "Cruzeiros" as Cat,     tag: "Premium" },
  { id: 11, name: "Torres del Paine",            flag: "🇨🇱",       location: "Patagônia, Chile",            subtitle: "O parque mais selvagem do Chile",     includes: "Aéreo + Hotel + Passeios + Guia local + Transfer",  duration: "7 dias",    type: "Ecoturismo",             entry: "100,00", installments: 12, monthly: "333", total: "4.100", img: "https://images.unsplash.com/photo-1526772662000-3f88f10405ff?auto=format&fit=crop&q=80&w=1000", category: "Internacional" as Cat, tag: "Natureza" },
  { id: 12, name: "Circuito Andino Norte",       flag: "🇵🇪🇧🇴",    location: "Peru · Bolívia",              subtitle: "Incas, Titicaca e Salar de Uyuni",    includes: "Aéreo + Hotel + Passeios + Guia local + Transfer",  duration: "10 dias",   type: "Turismo cultural",       entry: "100,00", installments: 12, monthly: "316", total: "3.900", img: "https://images.unsplash.com/photo-1612294037637-ec328d0e075e?auto=format&fit=crop&q=80&w=1000", category: "Internacional" as Cat, tag: "América do Sul" },
];

const categories: Cat[] = ["Todos", "Aéreos", "Rodoviários", "Cruzeiros", "Internacional"];

export type PackageItem = (typeof defaultPackages)[number];

type Heading = { label: string; title: string; subtitle: string } | null;

export function PacotesView({ items, heading = null }: { items?: PackageItem[]; heading?: Heading }) {
  const searchParams = useSearchParams();
  const categoriaParam = searchParams.get("categoria");
  const initialCat: Cat = categories.includes(categoriaParam as Cat) ? (categoriaParam as Cat) : "Todos";
  const [active, setActive] = useState<Cat>(initialCat);
  const packages = items ?? defaultPackages;

  const filtered = active === "Todos" ? packages : packages.filter((p) => p.category === active);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-background"
    >
      {/* Page Header */}
      <div className="pt-36 pb-12 container mx-auto px-5 xl:px-10">
        <p className="editorial-label text-accent mb-3">{heading?.label ?? "Vitrine de Passeios"}</p>
        <h1
          className="text-5xl md:text-7xl font-bold text-primary leading-tight mb-4"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          {heading ? (
            heading.title
          ) : (
            <>
              Nossas
              <br />
              <em className="text-primary/50 font-semibold">Excursões.</em>
            </>
          )}
        </h1>
        <p className="text-foreground/50 text-base md:text-lg max-w-xl leading-relaxed">
          {heading?.subtitle ?? "Aéreos, rodoviários, cruzeiros e internacionais — encontre o roteiro perfeito para você e sua família."}
        </p>
      </div>

      {/* Filters (só na vitrine geral; os itens do menu já chegam filtrados) */}
      {!heading && (
      <div className="container mx-auto px-5 xl:px-10 mb-10">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActive(cat)}
              className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all duration-200 ${
                active === cat
                  ? "bg-primary text-white shadow-lg shadow-primary/20"
                  : "bg-white text-primary/50 hover:bg-primary/6 border border-primary/8"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
      )}

      {/* Grid */}
      <div className="container mx-auto px-5 xl:px-10 pb-20">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg as unknown as Record<string, unknown>} />
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-primary/15 bg-white px-6 py-14 text-center">
            <p className="font-display text-lg font-bold text-primary">Novas datas em breve</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-primary/55">
              Ainda não há saídas publicadas aqui. Fale com a Renantur pelo WhatsApp para saber as próximas datas.
            </p>
          </div>
        )}
      </div>

    </motion.div>
  );
};
