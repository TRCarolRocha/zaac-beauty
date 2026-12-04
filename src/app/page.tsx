"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Heart,
  Search,
  X,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  MapPin,
  Share2,
  Lock,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
  Gift,
  Truck,
} from "lucide-react";
import { supabase, Product } from "@/lib/supabase";

const WHATSAPP_NUMBER = "5586988980319";
const CATEGORIES = [
  "Todos",
  "Batom e Gloss",
  "Make",
  "Perfumes",
  "Skincare",
  "Body Splash",
  "Kits e Combos",
];

interface CartItem {
  key: string;
  product: Product;
  variant?: string;
  qty: number;
}

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function ZaacCatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [priceRange, setPriceRange] = useState("");
  const [sortBy, setSortBy] = useState("destaque");
  const [onlyFavs, setOnlyFavs] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [favs, setFavs] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryType, setDeliveryType] = useState("Entrega em Altos – PI");
  const [customerNotes, setCustomerNotes] = useState("");

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("in_stock", true)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setProducts(data as Product[]);
      }
      setLoading(false);
    }
    loadProducts();

    try {
      const savedCart = localStorage.getItem("zaac_cart");
      const savedFavs = localStorage.getItem("zaac_favs");
      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedFavs) setFavs(JSON.parse(savedFavs));
    } catch {
      // ignora erro de storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("zaac_cart", JSON.stringify(cart));
    } catch {
      // ignora
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("zaac_favs", JSON.stringify(favs));
    } catch {
      // ignora
    }
  }, [favs]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function toggleFav(id: string) {
    setFavs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function openProduct(product: Product) {
    setSelectedProduct(product);
    setSelectedVariant(product.variants?.[0] || "");
  }

  function addToCart(product: Product, variant?: string) {
    const key = `${product.id}__${variant || ""}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { key, product, variant, qty: 1 }];
    });
    showToast(`${product.name} adicionado à sacola`);
  }

  function updateQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  function removeItem(key: string) {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }

  const totalItems = useMemo(
    () => cart.reduce((acc, item) => acc + item.qty, 0),
    [cart]
  );

  const totalValue = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.price * item.qty, 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (onlyFavs) {
      list = list.filter((p) => favs.includes(p.id));
    }

    if (category !== "Todos") {
      list = list.filter((p) => p.category === category);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description || "").toLowerCase().includes(q)
      );
    }

    if (priceRange === "0-25") list = list.filter((p) => p.price <= 25);
    if (priceRange === "25-50")
      list = list.filter((p) => p.price > 25 && p.price <= 50);
    if (priceRange === "50-100")
      list = list.filter((p) => p.price > 50 && p.price <= 100);
    if (priceRange === "100+") list = list.filter((p) => p.price > 100);

    if (sortBy === "menor") list.sort((a, b) => a.price - b.price);
    if (sortBy === "maior") list.sort((a, b) => b.price - a.price);
    if (sortBy === "nome") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "destaque") {
      list.sort(
        (a, b) =>
          Number(b.is_bestseller) - Number(a.is_bestseller) ||
          Number(b.is_offer) - Number(a.is_offer)
      );
    }

    return list;
  }, [products, onlyFavs, favs, category, search, priceRange, sortBy]);

  function handleSendWhatsApp() {
    if (!customerName.trim()) {
      showToast("Informe seu nome para enviar o pedido");
      return;
    }
    if (cart.length === 0) return;

    const linhasItens = cart
      .map((item) => {
        const varTxt = item.variant ? ` (${item.variant})` : "";
        const sub = formatBRL(item.product.price * item.qty);
        return `• ${item.qty}x ${item.product.name}${varTxt} — ${sub}`;
      })
      .join("\n");

    const mensagem = [
      `Olá, *ZAAC Beauty*! ✨ Gostaria de finalizar meu pedido pelo catálogo:`,
      ``,
      `*Itens da Sacola:*`,
      linhasItens,
      ``,
      `*Total estimado:* ${formatBRL(totalValue)}`,
      `*Recebimento:* ${deliveryType}`,
      `*Cliente:* ${customerName.trim()}`,
      customerPhone.trim() ? `*WhatsApp:* ${customerPhone.trim()}` : "",
      customerNotes.trim() ? `*Observações:* ${customerNotes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      mensagem
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function handleShare(product: Product) {
    const shareText = `${product.name} por ${formatBRL(
      product.price
    )} na ZAAC Beauty ✨`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          text: shareText,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(
          `${shareText} - ${window.location.href}`
        );
        showToast("Link copiado para compartilhar!");
      }
    } catch {
      // cancelado
    }
  }

  return (
    <div className="min-h-screen bg-[#F3E8EA] text-[#260E15] flex flex-col">
      {/* Faixa superior de alto contraste */}
      <div className="bg-[#240B13] text-[#F7EAEB] text-[11px] sm:text-xs py-2.5 px-4 text-center tracking-wider font-medium border-b border-[#D7B58C]/25">
        <span className="text-[#E6C9A2]">✦</span> A beleza está nos detalhes
        <span className="mx-2 text-[#D7B58C]/50">|</span> Altos – PI
        <span className="mx-2 text-[#D7B58C]/50">|</span> Pedidos direto no
        WhatsApp
      </div>

      {/* Header com Glassmorphism e sombra real */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-[#E3CFD3] shadow-[0_6px_24px_rgba(38,14,21,0.06)]">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          {/* Logomarca */}
          <button
            onClick={() => {
              setCategory("Todos");
              setSearch("");
              setOnlyFavs(false);
              setPriceRange("");
            }}
            className="text-left group cursor-pointer shrink-0"
          >
            <div className="flex items-start leading-none">
              <span className="font-serif text-2xl sm:text-3xl font-bold tracking-[0.14em] text-[#5C1028] group-hover:text-[#7A1E3A] transition-colors">
                ZAAC
              </span>
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 text-[#C69A6B] -mt-0.5 ml-0.5 shrink-0 drop-shadow-xs"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
              </svg>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="h-[1px] w-4 bg-[#C69A6B]" />
              <span className="text-[10px] tracking-[0.3em] uppercase text-[#6D4750] font-semibold">
                Beauty
              </span>
              <span className="h-[1px] w-4 bg-[#C69A6B]" />
            </div>
          </button>

          {/* Busca desktop */}
          <div className="hidden md:flex flex-1 max-w-lg relative">
            <Search className="w-4 h-4 text-[#8C5A66] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar gloss, perfume, skincare, marca..."
              className="w-full pl-11 pr-10 py-2.5 rounded-full bg-[#F8F1F2] border border-[#DEC7CC] text-sm text-[#260E15] placeholder:text-[#8E6A73] shadow-inner focus:bg-white focus:outline-none focus:border-[#7A1E3A] focus:ring-4 focus:ring-[#7A1E3A]/10 transition"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C5A66] hover:text-[#7A1E3A] cursor-pointer"
                aria-label="Limpar busca"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Ações */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setOnlyFavs((v) => !v)}
              className={`relative p-2.5 rounded-full border transition-all cursor-pointer ${
                onlyFavs
                  ? "bg-[#7A1E3A] text-white border-[#7A1E3A] shadow-md shadow-[#7A1E3A]/25"
                  : "bg-white text-[#5C1028] border-[#DEC7CC] hover:border-[#7A1E3A] hover:bg-[#FAF2F3] shadow-xs"
              }`}
              aria-label="Ver favoritos"
              title="Meus favoritos"
            >
              <Heart
                className="w-5 h-5"
                fill={onlyFavs ? "currentColor" : "none"}
              />
              {favs.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#240B13] text-[#E6C9A2] text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  {favs.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white hover:brightness-110 transition-all cursor-pointer shadow-md shadow-[#7A1E3A]/30"
              aria-label="Abrir sacola"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline text-sm font-semibold tracking-wide">
                Sacola
              </span>
              {totalItems > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#E6C9A2] text-[#240B13] text-xs font-extrabold flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Busca mobile */}
        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C5A66] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar gloss, perfume, skincare..."
              className="w-full pl-10 pr-9 py-2.5 rounded-full bg-[#F8F1F2] border border-[#DEC7CC] text-sm text-[#260E15] placeholder:text-[#8E6A73] focus:bg-white focus:outline-none focus:border-[#7A1E3A]"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C5A66]"
                aria-label="Limpar busca"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Navegação de Categorias com separação nítida */}
      <nav className="bg-[#FAF5F6] border-b border-[#E3CFD3]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = category === cat && !onlyFavs;
            return (
              <button
                key={cat}
                onClick={() => {
                  setOnlyFavs(false);
                  setCategory(cat);
                }}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white shadow-md shadow-[#7A1E3A]/25"
                    : "bg-white text-[#4A2530] border border-[#DEC7CC] hover:border-[#7A1E3A] hover:text-[#7A1E3A] shadow-2xs"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Hero Editorial com profundidade + Card flutuante */}
      {!search && category === "Todos" && !onlyFavs && (
        <section className="max-w-6xl mx-auto w-full px-4 pt-7">
          <div className="rounded-3xl bg-gradient-to-br from-[#2B0A16] via-[#6B1531] to-[#3B0D1D] text-white p-6 sm:p-10 lg:p-12 relative overflow-hidden shadow-[0_20px_50px_rgba(43,10,22,0.28)] ring-1 ring-white/15">
            {/* Luzes de profundidade */}
            <div className="absolute -right-16 -top-20 w-80 h-80 rounded-full bg-[#E6C9A2]/20 blur-3xl pointer-events-none" />
            <div className="absolute left-1/3 -bottom-24 w-72 h-72 rounded-full bg-[#C85A7C]/25 blur-3xl pointer-events-none" />

            <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#E6C9A2]/30 text-[11px] uppercase tracking-[0.22em] text-[#E6C9A2] font-semibold mb-4 backdrop-blur-sm">
                  <Sparkles className="w-3.5 h-3.5" /> Curadoria Exclusiva
                </span>
                <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-[1.12] tracking-tight mb-4 text-white">
                  A beleza está{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F3D9B5] via-[#E6C9A2] to-[#C89F72]">
                    nos detalhes.
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-[#F2DCE0] leading-relaxed mb-7 max-w-xl">
                  Perfumaria, maquiagem, glosses, skincare e kits presentes
                  selecionados a dedo. Monte sua sacola em segundos e finalize
                  com atendimento personalizado no WhatsApp.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#vitrine"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#F0D5B0] to-[#CFA678] text-[#240B13] font-bold text-sm shadow-lg shadow-black/25 hover:brightness-105 hover:-translate-y-0.5 transition-all"
                  >
                    Explorar catálogo <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-medium text-sm backdrop-blur-sm transition"
                  >
                    <MessageCircle className="w-4 h-4 text-[#E6C9A2]" /> Falar
                    com a loja
                  </a>
                </div>
              </div>

              {/* Card Glassmorphism de diferenciais */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 sm:p-6 space-y-4 shadow-xl">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E6C9A2]/20 border border-[#E6C9A2]/30 flex items-center justify-center shrink-0 text-[#E6C9A2]">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Entrega rápida em Altos – PI
                      </p>
                      <p className="text-xs text-[#E7CDD2] mt-0.5">
                        Receba no conforto de casa ou retire na loja.
                      </p>
                    </div>
                  </div>
                  <div className="h-px bg-white/10" />
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E6C9A2]/20 border border-[#E6C9A2]/30 flex items-center justify-center shrink-0 text-[#E6C9A2]">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Combos & Presentes
                      </p>
                      <p className="text-xs text-[#E7CDD2] mt-0.5">
                        Opções prontas e embalagens especiais sob medida.
                      </p>
                    </div>
                  </div>
                  <div className="h-px bg-white/10" />
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E6C9A2]/20 border border-[#E6C9A2]/30 flex items-center justify-center shrink-0 text-[#E6C9A2]">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Pedido fácil sem cadastro
                      </p>
                      <p className="text-xs text-[#E7CDD2] mt-0.5">
                        Monte sua sacola e confirme direto no WhatsApp.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Passos com cards elevados */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6">
            {[
              {
                n: "01",
                t: "Escolha os itens",
                d: "Toque em Adicionar na vitrine",
              },
              {
                n: "02",
                t: "Abra a sacola",
                d: "Confira itens e valor total",
              },
              {
                n: "03",
                t: "Seus dados",
                d: "Nome e forma de recebimento",
              },
              {
                n: "04",
                t: "Envie no WhatsApp",
                d: "Confirmamos tudo com você",
              },
            ].map((step) => (
              <div
                key={step.n}
                className="bg-white border border-[#E2CDD1] rounded-2xl p-4 flex items-start gap-3.5 shadow-[0_6px_20px_rgba(38,14,21,0.06)] hover:shadow-[0_10px_28px_rgba(122,30,58,0.12)] hover:-translate-y-0.5 transition-all"
              >
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7A1E3A] to-[#4E0F23] text-[#F0D5B0] font-serif font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                  {step.n}
                </span>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#260E15]">
                    {step.t}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#6E4A53] mt-0.5 leading-snug">
                    {step.d}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Vitrine com separação clara */}
      <main id="vitrine" className="max-w-6xl mx-auto w-full px-4 py-10 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-7 border-b border-[#DEC7CC]">
          <div>
            <div className="w-10 h-1 rounded-full bg-gradient-to-r from-[#7A1E3A] to-[#CFA678] mb-2.5" />
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#260E15]">
              {onlyFavs
                ? "Meus Favoritos"
                : category === "Todos"
                ? "Todos os produtos"
                : category}
            </h2>
            <p className="text-xs sm:text-sm text-[#6E4A53] mt-0.5 font-medium">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1
                ? "produto disponível"
                : "produtos disponíveis"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-[#D8BFC4] text-xs sm:text-sm font-medium text-[#260E15] shadow-xs focus:outline-none focus:border-[#7A1E3A] focus:ring-2 focus:ring-[#7A1E3A]/15"
              aria-label="Filtrar por preço"
            >
              <option value="">Qualquer valor</option>
              <option value="0-25">Até R$ 25</option>
              <option value="25-50">R$ 25 a R$ 50</option>
              <option value="50-100">R$ 50 a R$ 100</option>
              <option value="100+">Acima de R$ 100</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-[#D8BFC4] text-xs sm:text-sm font-medium text-[#260E15] shadow-xs focus:outline-none focus:border-[#7A1E3A] focus:ring-2 focus:ring-[#7A1E3A]/15"
              aria-label="Ordenar produtos"
            >
              <option value="destaque">Em destaque</option>
              <option value="menor">Menor preço</option>
              <option value="maior">Maior preço</option>
              <option value="nome">Nome A–Z</option>
            </select>

            {(search || category !== "Todos" || priceRange || onlyFavs) && (
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("Todos");
                  setPriceRange("");
                  setOnlyFavs(false);
                }}
                className="text-xs font-bold text-[#7A1E3A] hover:text-[#4E0F23] underline px-2 py-1 cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-[#E2CDD1] p-3.5 shadow-sm animate-pulse"
              >
                <div className="aspect-square rounded-xl bg-[#EFE2E5] mb-3.5" />
                <div className="h-3 bg-[#EFE2E5] rounded w-1/2 mb-2" />
                <div className="h-4 bg-[#E5D3D7] rounded w-4/5 mb-3" />
                <div className="h-9 bg-[#EFE2E5] rounded-full w-full" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#DEC7CC] rounded-3xl p-10 sm:p-14 text-center shadow-[0_12px_35px_rgba(38,14,21,0.07)]">
            <div className="w-14 h-14 rounded-2xl bg-[#F8EAEC] border border-[#E5CCD1] text-[#7A1E3A] flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7" />
            </div>
            <p className="font-serif text-2xl font-bold text-[#260E15] mb-2">
              {products.length === 0
                ? "Catálogo em preparação"
                : "Nenhum produto encontrado"}
            </p>
            <p className="text-sm text-[#6E4A53] max-w-md mx-auto mb-6 leading-relaxed">
              {products.length === 0
                ? "Nossa equipe está cadastrando as novidades com fotos reais. Enquanto isso, fale diretamente conosco no WhatsApp!"
                : "Tente buscar outro termo, limpar os filtros aplicados ou explorar todas as categorias."}
            </p>
            {products.length === 0 ? (
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white text-sm font-semibold shadow-md shadow-[#7A1E3A]/30 hover:brightness-110 transition"
              >
                <MessageCircle className="w-4 h-4" /> Falar no WhatsApp
              </a>
            ) : (
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("Todos");
                  setPriceRange("");
                  setOnlyFavs(false);
                }}
                className="px-6 py-3 rounded-full bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white text-sm font-semibold shadow-md shadow-[#7A1E3A]/30 hover:brightness-110 transition cursor-pointer"
              >
                Ver catálogo completo
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product) => {
              const isFav = favs.includes(product.id);
              const hasVariants =
                product.variants && product.variants.length > 0;

              return (
                <article
                  key={product.id}
                  className="bg-white rounded-2xl border border-[#E2CDD1] overflow-hidden flex flex-col shadow-[0_6px_22px_rgba(38,14,21,0.06)] hover:shadow-[0_18px_38px_rgba(122,30,58,0.16)] hover:border-[#C88D94] hover:-translate-y-1 transition-all duration-300 group"
                >
                  {/* Imagem */}
                  <div className="relative aspect-square bg-[#F7EFF0] overflow-hidden border-b border-[#EFE3E6]">
                    <button
                      onClick={() => openProduct(product)}
                      className="w-full h-full block cursor-pointer"
                    >
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-[#A97C85] p-4">
                          <Sparkles className="w-8 h-8 mb-1.5 opacity-70" />
                          <span className="font-serif text-xs font-semibold">
                            ZAAC Beauty
                          </span>
                        </div>
                      )}
                    </button>

                    {/* Badges com contraste alto */}
                    <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 pointer-events-none">
                      {product.is_offer && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#7A1E3A] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                          Oferta
                        </span>
                      )}
                      {product.is_new && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#240B13] text-[#F0D5B0] text-[10px] font-bold uppercase tracking-wider shadow-sm">
                          Novo
                        </span>
                      )}
                      {product.is_bestseller && (
                        <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#7A1E3A] border border-[#E5CCD1] text-[10px] font-bold uppercase tracking-wider shadow-sm">
                          + Vendido
                        </span>
                      )}
                    </div>

                    {/* Favoritar */}
                    <button
                      onClick={() => toggleFav(product.id)}
                      className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/95 text-[#7A1E3A] border border-[#EFE1E4] hover:scale-110 transition shadow-sm cursor-pointer"
                      aria-label="Favoritar produto"
                    >
                      <Heart
                        className="w-4 h-4"
                        fill={isFav ? "currentColor" : "none"}
                      />
                    </button>
                  </div>

                  {/* Info */}
                  <div className="p-3.5 sm:p-4 flex flex-col flex-1">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#8E5B66] font-bold">
                      {product.brand}
                    </span>
                    <button
                      onClick={() => openProduct(product)}
                      className="text-left font-semibold text-sm sm:text-[15px] text-[#260E15] line-clamp-2 mt-1 mb-2.5 hover:text-[#7A1E3A] transition-colors cursor-pointer leading-snug"
                    >
                      {product.name}
                    </button>

                    <div className="mt-auto">
                      <div className="flex items-baseline gap-2 mb-3.5">
                        <span className="text-lg sm:text-xl font-extrabold text-[#7A1E3A]">
                          {formatBRL(product.price)}
                        </span>
                        {product.old_price &&
                          product.old_price > product.price && (
                            <span className="text-xs text-[#9C767F] line-through font-medium">
                              {formatBRL(product.old_price)}
                            </span>
                          )}
                      </div>

                      <button
                        onClick={() =>
                          hasVariants
                            ? openProduct(product)
                            : addToCart(product)
                        }
                        className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white text-xs sm:text-sm font-semibold hover:brightness-110 shadow-sm shadow-[#7A1E3A]/20 transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        {hasVariants ? "Escolher opção" : "Adicionar"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Rodapé escuro de alto contraste */}
      <footer className="bg-[#240B13] text-[#EFE0E3] border-t border-[#D7B58C]/25 mt-14 pb-24 sm:pb-12">
        <div className="max-w-6xl mx-auto px-4 py-12 grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-serif text-2xl font-bold text-white tracking-[0.12em]">
              ZAAC <span className="text-[#E6C9A2] text-sm font-sans tracking-[0.25em] uppercase font-medium">Beauty</span>
            </p>
            <p className="text-xs text-[#C9AEB4] mt-2.5 leading-relaxed max-w-xs">
              A beleza está nos detalhes. Cosméticos, perfumaria, maquiagem,
              autocuidado e presentes selecionados.
            </p>
          </div>
          <div className="space-y-2.5 text-xs text-[#E3CED2]">
            <p className="font-bold text-[#E6C9A2] uppercase tracking-[0.18em] mb-3">
              Atendimento
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#E6C9A2]" /> Altos – PI
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 hover:text-white transition"
            >
              <MessageCircle className="w-4 h-4 text-[#E6C9A2]" /> (86)
              98898-0319
            </a>
            <a
              href="https://instagram.com/zaac.beauty"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 hover:text-white transition"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 text-[#E6C9A2]"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              @zaac.beauty
            </a>
          </div>
          <div className="flex flex-col sm:items-end justify-between text-xs text-[#BFA1A8]">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 border border-white/15 text-[#F0D5B0] hover:bg-white/15 transition"
            >
              <Lock className="w-3.5 h-3.5" /> Área Administrativa
            </Link>
            <p className="mt-5 sm:mt-0">
              Desenvolvido por{" "}
              <strong className="text-white">Zetrion</strong>
            </p>
          </div>
        </div>
      </footer>

      {/* Barra fixa inferior da sacola */}
      {totalItems > 0 && !cartOpen && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-40">
          <div className="bg-[#240B13] text-white rounded-2xl px-5 py-3.5 shadow-[0_16px_40px_rgba(36,11,19,0.45)] flex items-center justify-between gap-4 border border-[#E6C9A2]/35">
            <div>
              <p className="text-xs text-[#E6C9A2] font-medium">
                {totalItems} {totalItems === 1 ? "item" : "itens"} na sacola
              </p>
              <p className="text-lg font-extrabold">{formatBRL(totalValue)}</p>
            </div>
            <button
              onClick={() => setCartOpen(true)}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F0D5B0] to-[#CFA678] text-[#240B13] font-bold text-sm hover:brightness-105 transition cursor-pointer shadow-md"
            >
              Ver sacola
            </button>
          </div>
        </div>
      )}

      {/* Modal de Detalhes */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#1B070E]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto grid sm:grid-cols-2 relative shadow-2xl border border-[#E3CFD3]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-3.5 right-3.5 z-10 p-2 rounded-full bg-white text-[#260E15] border border-[#E3CFD3] hover:text-[#7A1E3A] shadow-md cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="aspect-square bg-[#F7EFF0]">
              {selectedProduct.image_url ? (
                <img
                  src={selectedProduct.image_url}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#A97C85]">
                  <Sparkles className="w-10 h-10" />
                </div>
              )}
            </div>

            <div className="p-6 flex flex-col">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#8E5B66] font-bold">
                {selectedProduct.category} &bull; {selectedProduct.brand}
              </span>
              <h3 className="font-serif text-2xl font-bold text-[#260E15] mt-1">
                {selectedProduct.name}
              </h3>

              <div className="flex items-baseline gap-2.5 mt-3">
                <span className="text-2xl font-extrabold text-[#7A1E3A]">
                  {formatBRL(selectedProduct.price)}
                </span>
                {selectedProduct.old_price &&
                  selectedProduct.old_price > selectedProduct.price && (
                    <span className="text-sm text-[#9C767F] line-through">
                      {formatBRL(selectedProduct.old_price)}
                    </span>
                  )}
              </div>

              {selectedProduct.description && (
                <p className="text-sm text-[#57343D] mt-4 leading-relaxed">
                  {selectedProduct.description}
                </p>
              )}

              {selectedProduct.variants &&
                selectedProduct.variants.length > 0 && (
                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#260E15] mb-2.5">
                      Escolha a opção:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedProduct.variants.map((variant) => (
                        <button
                          key={variant}
                          onClick={() => setSelectedVariant(variant)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                            selectedVariant === variant
                              ? "bg-[#7A1E3A] text-white border-[#7A1E3A] shadow-sm"
                              : "bg-[#FAF5F6] text-[#260E15] border-[#D8BFC4] hover:border-[#7A1E3A]"
                          }`}
                        >
                          {variant}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              <div className="mt-auto pt-6 space-y-2.5">
                <button
                  onClick={() => {
                    addToCart(selectedProduct, selectedVariant || undefined);
                    setSelectedProduct(null);
                  }}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white font-bold text-sm hover:brightness-110 shadow-md shadow-[#7A1E3A]/25 transition cursor-pointer"
                >
                  Adicionar à sacola
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => toggleFav(selectedProduct.id)}
                    className="py-2.5 rounded-xl border border-[#D8BFC4] text-xs font-semibold text-[#260E15] hover:border-[#7A1E3A] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Heart
                      className="w-4 h-4 text-[#7A1E3A]"
                      fill={
                        favs.includes(selectedProduct.id)
                          ? "currentColor"
                          : "none"
                      }
                    />
                    {favs.includes(selectedProduct.id)
                      ? "Favoritado"
                      : "Favoritar"}
                  </button>
                  <button
                    onClick={() => handleShare(selectedProduct)}
                    className="py-2.5 rounded-xl border border-[#D8BFC4] text-xs font-semibold text-[#260E15] hover:border-[#7A1E3A] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-[#7A1E3A]" /> Compartilhar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Gaveta da Sacola */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1B070E]/65 backdrop-blur-sm flex justify-end"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-[#E3CFD3]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#240B13] text-white flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">
                Sua Sacola{" "}
                <span className="text-[#E6C9A2] font-sans text-sm font-semibold">
                  ({totalItems})
                </span>
              </h2>
              <button
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-full text-white/80 hover:bg-white/15 cursor-pointer"
                aria-label="Fechar sacola"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#F7ECEE] text-[#8E5B66] flex items-center justify-center mb-3">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <p className="font-serif text-xl font-bold text-[#260E15]">
                  Sua sacola está vazia
                </p>
                <p className="text-xs text-[#6E4A53] mt-1.5 max-w-xs">
                  Adicione seus produtos favoritos do catálogo para montar seu
                  pedido.
                </p>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-3.5 pb-4 border-b border-[#EFE3E6]"
                    >
                      <div className="w-16 h-16 rounded-xl bg-[#F7EFF0] border border-[#E5D4D8] overflow-hidden shrink-0">
                        {item.product.image_url ? (
                          <img
                            src={item.product.image_url}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#A97C85]">
                            <Sparkles className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-[#260E15] truncate">
                          {item.product.name}
                        </p>
                        {item.variant && (
                          <p className="text-xs text-[#6E4A53]">
                            Opção: {item.variant}
                          </p>
                        )}
                        <p className="text-sm font-extrabold text-[#7A1E3A] mt-1">
                          {formatBRL(item.product.price * item.qty)}
                        </p>

                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center border border-[#D8BFC4] rounded-lg bg-[#FAF5F6]">
                            <button
                              onClick={() => updateQty(item.key, -1)}
                              className="p-1.5 text-[#7A1E3A] hover:bg-[#EFE1E4] rounded-l-lg cursor-pointer"
                              aria-label="Diminuir quantidade"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-xs font-bold text-[#260E15]">
                              {item.qty}
                            </span>
                            <button
                              onClick={() => updateQty(item.key, 1)}
                              className="p-1.5 text-[#7A1E3A] hover:bg-[#EFE1E4] rounded-r-lg cursor-pointer"
                              aria-label="Aumentar quantidade"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            onClick={() => removeItem(item.key)}
                            className="text-[#9C767F] hover:text-red-600 p-1 cursor-pointer"
                            aria-label="Remover item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-5 border-t border-[#E3CFD3] bg-[#F8F1F2] space-y-3 overflow-y-auto max-h-[56vh]">
                  <div className="flex items-center justify-between text-base font-extrabold text-[#260E15]">
                    <span>Total estimado</span>
                    <span className="text-lg text-[#7A1E3A]">
                      {formatBRL(totalValue)}
                    </span>
                  </div>

                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Seu nome completo *"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8BFC4] text-sm text-[#260E15] placeholder:text-[#8E6A73] focus:outline-none focus:border-[#7A1E3A]"
                  />

                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Seu WhatsApp (com DDD)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8BFC4] text-sm text-[#260E15] placeholder:text-[#8E6A73] focus:outline-none focus:border-[#7A1E3A]"
                  />

                  <select
                    value={deliveryType}
                    onChange={(e) => setDeliveryType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8BFC4] text-sm text-[#260E15] focus:outline-none focus:border-[#7A1E3A]"
                  >
                    <option value="Entrega em Altos – PI">
                      Entrega em Altos – PI
                    </option>
                    <option value="Retirada na loja (Altos – PI)">
                      Retirada na loja (Altos – PI)
                    </option>
                    <option value="Envio para outra cidade">
                      Envio para outra cidade
                    </option>
                  </select>

                  <textarea
                    rows={2}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Observações (opcional: embalagem pra presente, etc.)"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D8BFC4] text-sm text-[#260E15] placeholder:text-[#8E6A73] focus:outline-none focus:border-[#7A1E3A] resize-none"
                  />

                  <button
                    onClick={handleSendWhatsApp}
                    className="w-full py-3.5 rounded-xl bg-[#1E9E52] hover:bg-[#178443] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-900/20 transition cursor-pointer"
                  >
                    <MessageCircle className="w-5 h-5" />
                    Enviar pedido no WhatsApp
                  </button>

                  <button
                    onClick={() => setCart([])}
                    className="w-full text-center text-xs font-semibold text-[#6E4A53] hover:text-[#7A1E3A] py-1 cursor-pointer"
                  >
                    Esvaziar sacola
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#240B13] text-[#F7EAEB] border border-[#E6C9A2]/35 text-xs sm:text-sm font-medium px-5 py-3 rounded-full shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}