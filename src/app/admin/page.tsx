"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Upload,
  ExternalLink,
  Search,
  Sparkles,
  CheckCircle2,
  XCircle,
  Package,
  Receipt,
  ShoppingCart,
  MessageCircle,
  DollarSign,
  RefreshCw,
} from "lucide-react";
import { supabase, Product, Order, OrderStatus } from "@/lib/supabase";
import { ZetrionBadge } from "@/components/ZetrionBadge";

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function cleanPhone(phone?: string | null) {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export default function AdminPage() {
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "produtos" | "pedidos" | "abandonados"
  >("produtos");

  // Login
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Dados
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Criação de nova categoria
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

  // Formulário Produto
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("ZAAC Beauty");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [description, setDescription] = useState("");
  const [variantsText, setVariantsText] = useState("");
  const [isOffer, setIsOffer] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [inStock, setInStock] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user?.email ?? null);
      setCheckingAuth(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSessionEmail(session?.user?.email ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (sessionEmail) {
      loadProducts();
      loadOrders();
      loadCategories();
    }
  }, [sessionEmail]);

  async function loadProducts() {
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setProducts(data as Product[]);
  }

  async function loadOrders() {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setOrders(data as Order[]);
  }

  async function loadCategories() {
    const { data } = await supabase
      .from("categories")
      .select("name")
      .order("name", { ascending: true });

    if (data) {
      const names = data
        .map((c: { name: string }) => (c.name || "").trim())
        .filter(Boolean)
        .sort((a: string, b: string) => a.localeCompare(b, "pt-BR"));

      setCategories(names);
      setCategory((prev) =>
        prev && names.includes(prev) ? prev : names[0] || ""
      );
    }
  }

  async function handleCreateCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    const existing = categories.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setCategory(existing);
      setNewCategoryName("");
      setCreatingCategory(false);
      setFeedback(`Categoria "${existing}" já existe e foi selecionada.`);
      return;
    }

    setSavingCategory(true);
    setFeedback(null);

    const { error } = await supabase
      .from("categories")
      .insert([{ name: trimmed }]);

    if (!error) {
      const updated = Array.from(new Set([...categories, trimmed])).sort(
        (a, b) => a.localeCompare(b, "pt-BR")
      );
      setCategories(updated);
      setCategory(trimmed);
      setNewCategoryName("");
      setCreatingCategory(false);
      setFeedback(`Categoria "${trimmed}" criada e selecionada!`);
    } else {
      setFeedback(
        "Não foi possível criar a categoria (verifique se ela já existe)."
      );
    }

    setSavingCategory(false);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setLoggingIn(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setAuthError("E-mail ou senha incorretos.");
    }
    setLoggingIn(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setBrand("ZAAC Beauty");
    setCategory(categories[0] || "");
    setCreatingCategory(false);
    setNewCategoryName("");
    setPrice("");
    setOldPrice("");
    setDescription("");
    setVariantsText("");
    setIsOffer(false);
    setIsNew(false);
    setIsBestseller(false);
    setInStock(true);
    setImageFile(null);
    setImagePreview(null);
    setExistingImageUrl(null);
  }

  function startEdit(p: Product) {
    setActiveTab("produtos");
    setEditingId(p.id);
    setName(p.name);
    setBrand(p.brand);

    const trimmedCat = (p.category || "").trim();
    if (trimmedCat && !categories.includes(trimmedCat)) {
      setCategories((prev) =>
        Array.from(new Set([...prev, trimmedCat])).sort((a, b) =>
          a.localeCompare(b, "pt-BR")
        )
      );
    }
    setCategory(trimmedCat || categories[0] || "");
    setCreatingCategory(false);
    setNewCategoryName("");
    setPrice(String(p.price));
    setOldPrice(p.old_price ? String(p.old_price) : "");
    setDescription(p.description || "");
    setVariantsText((p.variants || []).join(", "));
    setIsOffer(p.is_offer);
    setIsNew(p.is_new);
    setIsBestseller(p.is_bestseller);
    setInStock(p.in_stock);
    setExistingImageUrl(p.image_url || null);
    setImagePreview(p.image_url || null);
    setImageFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price) return;

    if (creatingCategory) {
      setFeedback(
        "Salve ou cancele a nova categoria antes de cadastrar o produto."
      );
      return;
    }

    if (!category.trim()) {
      setFeedback("Selecione ou crie uma categoria antes de cadastrar o produto.");
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      let finalImageUrl = existingImageUrl;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop() || "jpg";
        const fileName = `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("produtos")
          .upload(fileName, imageFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: publicData } = supabase.storage
          .from("produtos")
          .getPublicUrl(fileName);

        finalImageUrl = publicData.publicUrl;
      }

      const parsedPrice = Number(price.replace(",", "."));
      const parsedOldPrice = oldPrice
        ? Number(oldPrice.replace(",", "."))
        : null;

      const variants = variantsText
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);

      const payload = {
        name: name.trim(),
        brand: brand.trim() || "ZAAC Beauty",
        category: category.trim(),
        price: parsedPrice,
        old_price: parsedOldPrice,
        description: description.trim() || null,
        variants,
        image_url: finalImageUrl,
        is_offer: isOffer,
        is_new: isNew,
        is_bestseller: isBestseller,
        in_stock: inStock,
      };

      if (editingId) {
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        setFeedback("Produto atualizado com sucesso!");
      } else {
        const { error } = await supabase.from("products").insert([payload]);
        if (error) throw error;
        setFeedback("Produto cadastrado no catálogo!");
      }

      resetForm();
      await loadProducts();
    } catch (err) {
      console.error(err);
      setFeedback(
        "Erro ao salvar produto. Verifique os campos e tente novamente."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStock(p: Product) {
    await supabase
      .from("products")
      .update({ in_stock: !p.in_stock })
      .eq("id", p.id);
    loadProducts();
  }

  async function handleDeleteProduct(p: Product) {
    const ok = window.confirm(`Deseja realmente excluir "${p.name}"?`);
    if (!ok) return;
    await supabase.from("products").delete().eq("id", p.id);
    if (editingId === p.id) resetForm();
    loadProducts();
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    await supabase
      .from("orders")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", orderId);
    loadOrders();
  }

  async function handleDeleteOrder(order: Order) {
    const ok = window.confirm(
      `Excluir o registro #${order.order_code} permanentemente?`
    );
    if (!ok) return;
    await supabase.from("orders").delete().eq("id", order.id);
    loadOrders();
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#240B13] text-[#E6C9A2] text-sm font-medium">
        Carregando painel...
      </div>
    );
  }

  if (!sessionEmail) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#240B13] via-[#4A1024] to-[#1A060C] flex flex-col items-center justify-center p-4 gap-6">
        <div className="bg-white border border-white/20 rounded-3xl p-8 max-w-sm w-full shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#240B13] text-[#E6C9A2] mb-3 shadow-md">
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-3xl font-bold tracking-[0.14em] text-[#240B13]">
              ZAAC
            </h1>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#8E5B66] mt-1">
              Painel Administrativo
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@zaacbeauty.com.br"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D4BCC1] text-sm text-[#260E15] placeholder:text-[#9C7D84] focus:outline-none focus:border-[#7A1E3A]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                Senha
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D4BCC1] text-sm text-[#260E15] placeholder:text-[#9C7D84] focus:outline-none focus:border-[#7A1E3A]"
              />
            </div>

            {authError && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-center">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white font-bold text-sm hover:brightness-110 shadow-md shadow-[#7A1E3A]/30 transition disabled:opacity-60 cursor-pointer"
            >
              {loggingIn ? "Entrando..." : "Entrar no painel"}
            </button>
          </form>

          <div className="text-center mt-6">
            <Link
              href="/"
              className="text-xs font-semibold text-[#6E4A53] hover:text-[#7A1E3A] underline"
            >
              Voltar para o catálogo
            </Link>
          </div>
        </div>
        <ZetrionBadge variant="dark" />
      </div>
    );
  }

  const realOrders = orders.filter((o) => o.status !== "abandonado");
  const abandonedCarts = orders.filter((o) => o.status === "abandonado");
  const confirmedRevenue = realOrders
    .filter((o) => o.status === "confirmado" || o.status === "entregue")
    .reduce((acc, o) => acc + Number(o.total), 0);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#EFE8EA] text-[#260E15] pb-16">
      {/* Topo */}
      <header className="bg-[#240B13] text-white border-b border-[#E6C9A2]/20 sticky top-0 z-30 shadow-lg">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-[#E6C9A2]/30 flex items-center justify-center text-[#E6C9A2]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="font-serif text-lg sm:text-xl font-bold tracking-wider leading-none">
                ZAAC Beauty
              </p>
              <p className="text-[11px] text-[#E6C9A2] font-medium mt-0.5">
                Gestão de Loja &bull; {sessionEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white hover:bg-white/20 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#E6C9A2]" /> Ver
              catálogo
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7A1E3A] hover:bg-[#942648] text-white text-xs font-semibold transition cursor-pointer shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-7 space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white border border-[#DED0D3] rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A5962]">
                Produtos
              </p>
              <p className="font-serif text-2xl font-bold text-[#240B13] mt-0.5">
                {products.length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#F6E6E9] text-[#7A1E3A] flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-[#DED0D3] rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A5962]">
                Pedidos
              </p>
              <p className="font-serif text-2xl font-bold text-[#240B13] mt-0.5">
                {realOrders.length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-[#DED0D3] rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A5962]">
                Abandonados
              </p>
              <p className="font-serif text-2xl font-bold text-amber-700 mt-0.5">
                {abandonedCarts.length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-[#DED0D3] rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A5962]">
                Confirmado
              </p>
              <p className="font-serif text-xl font-bold text-emerald-700 mt-0.5">
                {formatBRL(confirmedRevenue)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Abas de Navegação */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8C6CA] pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab("produtos")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === "produtos"
                  ? "bg-[#240B13] text-white shadow-sm"
                  : "bg-white text-[#4A2530] border border-[#D8C6CA] hover:border-[#7A1E3A]"
              }`}
            >
              <Package className="w-4 h-4" /> Produtos ({products.length})
            </button>
            <button
              onClick={() => setActiveTab("pedidos")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === "pedidos"
                  ? "bg-[#240B13] text-white shadow-sm"
                  : "bg-white text-[#4A2530] border border-[#D8C6CA] hover:border-[#7A1E3A]"
              }`}
            >
              <Receipt className="w-4 h-4" /> Pedidos ({realOrders.length})
            </button>
            <button
              onClick={() => setActiveTab("abandonados")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === "abandonados"
                  ? "bg-[#240B13] text-white shadow-sm"
                  : "bg-white text-[#4A2530] border border-[#D8C6CA] hover:border-[#7A1E3A]"
              }`}
            >
              <ShoppingCart className="w-4 h-4" /> Carrinhos Abandonados (
              {abandonedCarts.length})
            </button>
          </div>

          {activeTab !== "produtos" && (
            <button
              onClick={loadOrders}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#D8C6CA] text-xs font-bold text-[#4A2530] hover:border-[#7A1E3A] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Atualizar
            </button>
          )}
        </div>

        {/* ABA 1: PRODUTOS */}
        {activeTab === "produtos" && (
          <>
            <section className="bg-white border border-[#D8C6CA] rounded-3xl p-6 sm:p-8 shadow-[0_12px_35px_rgba(36,11,19,0.08)]">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#EFE3E6]">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#240B13]">
                    {editingId ? "Editar produto" : "Cadastrar novo produto"}
                  </h2>
                  <p className="text-xs text-[#7A5962] mt-0.5">
                    Preencha os dados abaixo para publicar automaticamente na
                    vitrine.
                  </p>
                </div>
                {editingId && (
                  <button
                    onClick={resetForm}
                    className="px-3.5 py-1.5 rounded-lg bg-[#F6EAEC] text-xs font-bold text-[#7A1E3A] hover:bg-[#ECD6DA] cursor-pointer"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-2xl bg-[#F9F4F5] border border-[#E5D5D9]">
                  <div className="w-28 h-28 rounded-2xl bg-white border-2 border-dashed border-[#C8969F] overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Prévia"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Sparkles className="w-7 h-7 text-[#B07A85]" />
                    )}
                  </div>
                  <div>
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#C8969F] text-xs font-bold text-[#7A1E3A] hover:bg-[#7A1E3A] hover:text-white shadow-xs transition cursor-pointer">
                      <Upload className="w-4 h-4" />
                      {imagePreview
                        ? "Trocar foto do produto"
                        : "Enviar foto real"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                    <p className="text-xs text-[#6E4A53] mt-2">
                      Formatos JPG, PNG ou WEBP. Fotos quadradas (1:1) ficam
                      ideais na vitrine.
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                      Nome do produto *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Lip Gloss Pink Grape"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-sm focus:outline-none focus:border-[#7A1E3A]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                      Marca
                    </label>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Ex: Love Rain, Nello, Dapop..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-sm focus:outline-none focus:border-[#7A1E3A]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                      Categoria *
                    </label>
                    <select
                      value={creatingCategory ? "__new__" : category}
                      onChange={(e) => {
                        if (e.target.value === "__new__") {
                          setCreatingCategory(true);
                        } else {
                          setCreatingCategory(false);
                          setCategory(e.target.value);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-sm focus:outline-none focus:border-[#7A1E3A]"
                    >
                      {categories.length === 0 && (
                        <option value="">Selecione ou crie...</option>
                      )}
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="__new__">+ Criar nova categoria...</option>
                    </select>

                    {creatingCategory && (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleCreateCategory();
                            }
                          }}
                          placeholder="Ex: Cabelos, Acessórios..."
                          autoFocus
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-[#7A1E3A] text-xs focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleCreateCategory}
                          disabled={savingCategory}
                          className="px-3 py-2 rounded-xl bg-[#7A1E3A] text-white text-xs font-bold hover:bg-[#4E0F23] disabled:opacity-60 cursor-pointer shrink-0"
                        >
                          {savingCategory ? "..." : "Salvar"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCreatingCategory(false);
                            setNewCategoryName("");
                          }}
                          className="px-2.5 py-2 rounded-xl bg-[#F6EAEC] text-[#7A1E3A] text-xs font-bold cursor-pointer shrink-0"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                      Preço atual (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="24.90"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-sm focus:outline-none focus:border-[#7A1E3A]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                      Preço antigo (opcional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={oldPrice}
                      onChange={(e) => setOldPrice(e.target.value)}
                      placeholder="32.90"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-sm focus:outline-none focus:border-[#7A1E3A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                    Opções / Cores / Fragrâncias (separadas por vírgula —
                    opcional)
                  </label>
                  <input
                    type="text"
                    value={variantsText}
                    onChange={(e) => setVariantsText(e.target.value)}
                    placeholder="Ex: Uva, Morango, Melancia"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-sm focus:outline-none focus:border-[#7A1E3A]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#260E15] block mb-1.5">
                    Descrição curta
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Benefícios, textura, volume (ml)..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-sm focus:outline-none focus:border-[#7A1E3A] resize-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  {[
                    {
                      label: "Disponível em estoque",
                      checked: inStock,
                      onChange: setInStock,
                    },
                    {
                      label: "Selo Oferta",
                      checked: isOffer,
                      onChange: setIsOffer,
                    },
                    { label: "Selo Novo", checked: isNew, onChange: setIsNew },
                    {
                      label: "Selo + Vendido",
                      checked: isBestseller,
                      onChange: setIsBestseller,
                    },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer select-none ${
                        opt.checked
                          ? "bg-[#7A1E3A] text-white border-[#7A1E3A] shadow-xs"
                          : "bg-[#F9F4F5] text-[#4A2530] border-[#D8C6CA] hover:border-[#7A1E3A]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={opt.checked}
                        onChange={(e) => opt.onChange(e.target.checked)}
                        className="sr-only"
                      />
                      <span
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] ${
                          opt.checked
                            ? "bg-white text-[#7A1E3A]"
                            : "bg-white border border-[#C7B0B5]"
                        }`}
                      >
                        {opt.checked ? "✓" : ""}
                      </span>
                      {opt.label}
                    </label>
                  ))}
                </div>

                {feedback && (
                  <p className="text-xs font-bold text-[#5C1028] bg-[#F7E3E7] border border-[#DFBAC2] px-4 py-3 rounded-xl">
                    {feedback}
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#7A1E3A] to-[#4E0F23] text-white font-bold text-sm hover:brightness-110 shadow-md shadow-[#7A1E3A]/30 transition disabled:opacity-60 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {saving
                      ? "Salvando..."
                      : editingId
                      ? "Salvar alterações"
                      : "Cadastrar produto"}
                  </button>
                </div>
              </form>
            </section>

            {/* Lista de Produtos */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-bold text-[#240B13]">
                  Produtos cadastrados ({filteredProducts.length})
                </h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[#8C5A66] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar produto..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#D2BBC0] text-xs font-medium focus:outline-none focus:border-[#7A1E3A]"
                  />
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-[#DED0D3] rounded-2xl p-8 text-center text-sm text-[#6E4A53]">
                  Nenhum produto cadastrado ainda.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredProducts.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-[#DED0D3] rounded-2xl p-4 flex items-center gap-4 shadow-xs"
                    >
                      <div className="w-16 h-16 rounded-xl bg-[#F7EFF0] border border-[#E5D5D9] overflow-hidden shrink-0">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#B07A85]">
                            <Sparkles className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-[#260E15] truncate">
                            {p.name}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.in_stock
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-stone-200 text-stone-600"
                            }`}
                          >
                            {p.in_stock ? "Em estoque" : "Esgotado"}
                          </span>
                        </div>
                        <p className="text-xs text-[#6E4A53] mt-1">
                          {p.category} &bull; {p.brand} &bull;{" "}
                          <strong className="text-[#7A1E3A] text-sm">
                            {formatBRL(p.price)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleStock(p)}
                          title={
                            p.in_stock
                              ? "Marcar como esgotado"
                              : "Colocar em estoque"
                          }
                          className={`p-2.5 rounded-xl border transition cursor-pointer ${
                            p.in_stock
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                              : "bg-stone-100 border-stone-200 text-stone-500"
                          }`}
                        >
                          {p.in_stock ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <XCircle className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => startEdit(p)}
                          title="Editar"
                          className="p-2.5 rounded-xl bg-[#FAF4F5] border border-[#DFC8CD] text-[#260E15] hover:bg-[#7A1E3A] hover:text-white transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p)}
                          title="Excluir"
                          className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* ABA 2: PEDIDOS */}
        {activeTab === "pedidos" && (
          <section className="space-y-4">
            {realOrders.length === 0 ? (
              <div className="bg-white border border-[#DED0D3] rounded-2xl p-10 text-center">
                <Receipt className="w-10 h-10 text-[#C8969F] mx-auto mb-2" />
                <p className="font-serif text-lg font-bold text-[#240B13]">
                  Nenhum pedido registrado ainda
                </p>
                <p className="text-xs text-[#6E4A53] mt-1">
                  Assim que uma cliente enviar a sacola pelo catálogo, o pedido
                  aparece aqui automaticamente.
                </p>
              </div>
            ) : (
              realOrders.map((order) => {
                const phone = cleanPhone(order.customer_phone);
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#DED0D3] rounded-2xl p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EFE3E6]">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-base text-[#240B13]">
                            #{order.order_code}
                          </span>
                          <span className="text-xs text-[#6E4A53]">
                            &bull; {formatDate(order.created_at)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#4A2530] mt-0.5">
                          {order.customer_name || "Sem nome"}{" "}
                          {order.customer_phone
                            ? `• ${order.customer_phone}`
                            : ""}
                        </p>
                        {order.delivery_type && (
                          <p className="text-xs text-[#7A5962]">
                            {order.delivery_type}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            updateOrderStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="px-3 py-2 rounded-xl bg-[#FAF4F5] border border-[#D8C6CA] text-xs font-bold text-[#260E15] focus:outline-none focus:border-[#7A1E3A]"
                        >
                          <option value="aguardando">
                            Aguardando (Zap)
                          </option>
                          <option value="confirmado">Confirmado / Pago</option>
                          <option value="entregue">Entregue</option>
                          <option value="cancelado">Cancelado</option>
                        </select>

                        {phone && (
                          <a
                            href={`https://wa.me/${phone}?text=${encodeURIComponent(
                              `Olá ${
                                order.customer_name || ""
                              }! Aqui é da ZAAC Beauty sobre seu pedido #${
                                order.order_code
                              } ✨`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1E9E52] text-white text-xs font-bold hover:bg-[#178443] transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}

                        <button
                          onClick={() => handleDeleteOrder(order)}
                          title="Excluir pedido"
                          className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-[#4A2530]">
                      {order.items.map((it, idx) => (
                        <div
                          key={`${order.id}-${idx}`}
                          className="flex justify-between gap-2"
                        >
                          <span>
                            <strong>{it.qty}x</strong> {it.name}
                            {it.variant ? ` (${it.variant})` : ""}
                          </span>
                          <span className="font-semibold">
                            {formatBRL(it.price * it.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <p className="text-xs bg-[#FAF4F5] border border-[#EFE3E6] rounded-xl px-3 py-2 text-[#57343D]">
                        <strong>Obs.:</strong> {order.notes}
                      </p>
                    )}

                    <div className="flex justify-end pt-1">
                      <span className="text-base font-extrabold text-[#7A1E3A]">
                        Total: {formatBRL(Number(order.total))}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}

        {/* ABA 3: CARRINHOS ABANDONADOS */}
        {activeTab === "abandonados" && (
          <section className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900">
              <strong>Como funciona:</strong> sempre que uma cliente preenche o
              nome ou WhatsApp na sacola mas fecha o site antes de clicar em
              enviar, o rascunho aparece aqui para você recuperar a venda em 1
              clique.
            </div>

            {abandonedCarts.length === 0 ? (
              <div className="bg-white border border-[#DED0D3] rounded-2xl p-10 text-center">
                <ShoppingCart className="w-10 h-10 text-[#C8969F] mx-auto mb-2" />
                <p className="font-serif text-lg font-bold text-[#240B13]">
                  Nenhum carrinho abandonado
                </p>
              </div>
            ) : (
              abandonedCarts.map((order) => {
                const phone = cleanPhone(order.customer_phone);
                const firstItem = order.items[0]?.name || "seus produtos";
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-amber-200 rounded-2xl p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#240B13]">
                          {order.customer_name || "Cliente sem nome"}{" "}
                          {order.customer_phone
                            ? `• ${order.customer_phone}`
                            : ""}
                        </p>
                        <p className="text-[11px] text-[#6E4A53]">
                          Última atividade:{" "}
                          {formatDate(order.updated_at || order.created_at)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {phone && (
                          <a
                            href={`https://wa.me/${phone}?text=${encodeURIComponent(
                              `Oi ${
                                order.customer_name || ""
                              }! ✨ Vi aqui na ZAAC Beauty que você deixou "${firstItem}" na sua sacola. Posso te ajudar a finalizar seu pedido?`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E9E52] text-white text-xs font-bold hover:bg-[#178443] transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> Recuperar
                            no WhatsApp
                          </a>
                        )}
                        <button
                          onClick={() => handleDeleteOrder(order)}
                          title="Remover rascunho"
                          className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-[#4A2530] border-t border-[#EFE3E6] pt-3">
                      {order.items.map((it, idx) => (
                        <div
                          key={`${order.id}-${idx}`}
                          className="flex justify-between gap-2"
                        >
                          <span>
                            {it.qty}x {it.name}
                            {it.variant ? ` (${it.variant})` : ""}
                          </span>
                          <span className="font-semibold">
                            {formatBRL(it.price * it.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end">
                      <span className="text-sm font-extrabold text-amber-800">
                        Valor na sacola: {formatBRL(Number(order.total))}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}
      </main>
    </div>
  );
}