"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  X,
  Send,
  Trash2,
  Minimize2,
  Maximize2,
  ExternalLink,
  RefreshCw,
  ShoppingBag,
  Sliders,
  Check,
  Bot,
  Zap,
  AlertCircle,
  RotateCcw,
} from "lucide-react";

import Link from "next/link";
import { toast } from "react-toastify";
import AZProductCard from "@/components/shared/AZProductCard";
import { useChatShoppingAssistantMutation } from "@/redux/features/artificial/artificialApi";
import {
  TShoppingAssistantFilters,
  TShoppingAssistantOutput,
  TShoppingAssistantProduct,
} from "@/types/artificial";

export interface AiShoppingAssistantProps {
  initialProductId?: string;
  initialProductTitle?: string;
  initialCategory?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  queryText?: string;
  meta?: TShoppingAssistantOutput;
}

const getActiveFilterLabels = (
  filters?: TShoppingAssistantFilters | null
): string[] => {
  if (!filters) return [];
  const pills: string[] = [];
  if (filters.department) pills.push(`Department: ${filters.department}`);
  if (filters.category) pills.push(`Category: ${filters.category}`);
  if (filters.brand) pills.push(`Brand: ${filters.brand}`);
  if (typeof filters.minPrice === "number" && typeof filters.maxPrice === "number") {
    pills.push(`$${filters.minPrice} - $${filters.maxPrice}`);
  } else if (typeof filters.minPrice === "number") {
    pills.push(`Min $${filters.minPrice}`);
  } else if (typeof filters.maxPrice === "number") {
    pills.push(`Under $${filters.maxPrice}`);
  }
  if (filters.attributes && filters.attributes.length > 0) {
    filters.attributes.forEach((a) => pills.push(a));
  }
  if (typeof filters.minRating === "number" && filters.minRating > 0) {
    pills.push(`${filters.minRating}+ Stars`);
  }
  if (filters.sortBy && filters.sortBy !== "relevance") {
    const sortLabels: Record<string, string> = {
      price_asc: "Lowest Price",
      price_desc: "Highest Price",
      rating_desc: "Highest Rated",
      newest: "Newest",
    };
    pills.push(`Sort: ${sortLabels[filters.sortBy] || filters.sortBy}`);
  }
  return pills;
};

const buildCatalogueHref = (
  filters?: TShoppingAssistantFilters | null
): string => {
  if (!filters) return "/products";
  const params = new URLSearchParams();
  const categoryValue =
    filters.categories && filters.categories.length > 0
      ? filters.categories.join(",")
      : filters.category;

  if (categoryValue) params.set("category", categoryValue);
  if (filters.department) params.set("department", filters.department);
  if (filters.brand) params.set("brand", filters.brand);
  if (typeof filters.minPrice === "number") {
    params.set("minPrice", String(filters.minPrice));
  }
  if (typeof filters.maxPrice === "number") {
    params.set("maxPrice", String(filters.maxPrice));
  }
  if (typeof filters.minRating === "number" && filters.minRating > 0) {
    params.set("rating", String(filters.minRating));
  }
  if (filters.attributes && filters.attributes.length > 0) {
    params.set("attributes", filters.attributes.join(","));
  }
  if (filters.keywords && filters.keywords.length > 0) {
    params.set("search", filters.keywords.join(" "));
  }
  if (filters.sortBy && filters.sortBy !== "relevance") {
    const sortMap: Record<string, string> = {
      price_asc: "price",
      price_desc: "-price",
      rating_desc: "-rating",
      newest: "-createdAt",
    };
    if (sortMap[filters.sortBy]) {
      params.set("sort", sortMap[filters.sortBy]);
    }
  }

  const queryString = params.toString();
  return queryString ? `/products?${queryString}` : "/products";
};

export const AiShoppingAssistant: React.FC<AiShoppingAssistantProps> = ({
  initialProductId,
  initialProductTitle,
  initialCategory,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMoreMsgId, setLoadingMoreMsgId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Active conversational context state
  const [eventProductContext, setEventProductContext] = useState<{
    productId?: string;
    productTitle?: string;
    category?: string;
  }>({});
  const currentProductId = eventProductContext.productId ?? initialProductId;
  const currentProductTitle =
    eventProductContext.productTitle ?? initialProductTitle;
  const currentCategory = eventProductContext.category ?? initialCategory;

  const [activeFilters, setActiveFilters] =
    useState<TShoppingAssistantFilters | null>(null);
  const [lastShownVariantIds, setLastShownVariantIds] = useState<string[]>([]);

  const [chatShoppingAssistant, { isLoading: isThinking }] =
    useChatShoppingAssistantMutation();

  const sendMessageRef = useRef<
    | ((
        textToSend: string,
        overrideContext?: { currentProductId?: string; category?: string }
      ) => Promise<void>)
    | null
  >(null);

  // Listen for optional product-context trigger dispatched explicitly by UI actions
  useEffect(() => {
    const handleOpenAiAssistant = (e: CustomEvent) => {
      const { productId, productTitle, category, seedQuery } = e.detail || {};
      if (productId || productTitle || category) {
        setEventProductContext({ productId, productTitle, category });
      }
      setIsOpen(true);
      setIsMinimized(false);

      if (typeof seedQuery === "string" && seedQuery.trim()) {
        setTimeout(() => {
          sendMessageRef.current?.(seedQuery, {
            currentProductId: productId,
            category,
          });
        }, 100);
      }
    };

    window.addEventListener(
      "open-ai-shopping-assistant" as keyof WindowEventMap,
      handleOpenAiAssistant as EventListener
    );
    return () => {
      window.removeEventListener(
        "open-ai-shopping-assistant" as keyof WindowEventMap,
        handleOpenAiAssistant as EventListener
      );
    };
  }, []);

  // Support closing with Escape key while preserving conversation state
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isMinimized, isThinking]);

  // Auto-focus input when window is opened
  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isOpen, isMinimized]);

  const clearChat = () => {
    setMessages([]);
    setActiveFilters(null);
    setLastShownVariantIds([]);
    setErrorMessage(null);
    toast.info("Conversation cleared", { autoClose: 1000 });
  };

  const resetActiveFilters = () => {
    setActiveFilters(null);
    setLastShownVariantIds([]);
    toast.info("Search filters reset", { autoClose: 1000 });
  };

  const sendMessage = async (
    textToSend: string,
    overrideContext?: { currentProductId?: string; category?: string }
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isThinking) return;

    setErrorMessage(null);
    const timeStr = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMessageId = `user-${Date.now()}`;
    const newMessages: ChatMessage[] = [
      ...messages,
      {
        id: userMessageId,
        role: "user",
        content: trimmed,
        timestamp: timeStr,
      },
    ];

    setMessages(newMessages);
    setInputMessage("");

    // Prepare history payload (last 10 turns)
    const chatHistory = newMessages.slice(-10).map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    const targetProductId = overrideContext?.currentProductId || currentProductId;
    const targetCategory = overrideContext?.category || currentCategory;

    try {
      const response = await chatShoppingAssistant({
        message: trimmed,
        chatHistory,
        context: {
          currentProductId: targetProductId,
          category: targetCategory,
          activeFilters,
          lastShownVariantIds,
        },
        pagination: { page: 1, limit: 6 },
      }).unwrap();

      if (response?.data) {
        const resultData = response.data;
        if (resultData.appliedFilters) {
          setActiveFilters(resultData.appliedFilters);
        }
        if (Array.isArray(resultData.products)) {
          setLastShownVariantIds(
            resultData.products.map((p) => p.variantId || p._id)
          );
        }

        const assistantMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: resultData.reply,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          queryText: trimmed,
          meta: resultData,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err: unknown) {
      const parsedErr = err as { data?: { message?: string }; message?: string };
      const msg =
        parsedErr?.data?.message ||
        parsedErr?.message ||
        "Shopping assistant encountered a temporary issue. Please try again.";
      setErrorMessage(msg);
      toast.error(msg);
    }
  };

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  const handleLoadMore = async (msg: ChatMessage) => {
    if (!msg.meta?.pagination || isThinking || loadingMoreMsgId) return;
    const nextPage = msg.meta.pagination.page + 1;
    if (nextPage > msg.meta.pagination.totalPages) return;

    setLoadingMoreMsgId(msg.id);
    setErrorMessage(null);
    try {
      const response = await chatShoppingAssistant({
        message: msg.queryText || "Show more matching products",
        chatHistory: messages.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        context: {
          currentProductId,
          category: currentCategory,
          activeFilters: msg.meta.appliedFilters || activeFilters,
          lastShownVariantIds,
        },
        filters: msg.meta.appliedFilters || activeFilters || undefined,
        pagination: {
          page: nextPage,
          limit: msg.meta.pagination.limit || 6,
        },
      }).unwrap();

      const nextData = response?.data;
      if (nextData?.products) {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== msg.id || !m.meta) return m;
            const existingIds = new Set(
              (m.meta.products || []).map((p) => p._id)
            );
            const appended: TShoppingAssistantProduct[] = [
              ...(m.meta.products || []),
              ...nextData.products!.filter((p) => !existingIds.has(p._id)),
            ];
            return {
              ...m,
              meta: {
                ...m.meta,
                products: appended,
                pagination: nextData.pagination || m.meta.pagination,
              },
            };
          })
        );
      }
    } catch (err: unknown) {
      const parsedErr = err as { data?: { message?: string }; message?: string };
      toast.error(parsedErr?.data?.message || "Failed to load more products.");
    } finally {
      setLoadingMoreMsgId(null);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputMessage);
  };

  // Render text with basic bolding and line breaks
  const renderFormattedText = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, lIdx) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <p key={lIdx} className={lIdx > 0 ? "mt-1.5 leading-relaxed" : "leading-relaxed"}>
          {parts.map((part, pIdx) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={pIdx} className="font-bold text-amber-300">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith("- ") || part.startsWith("• ")) {
              return (
                <span key={pIdx} className="inline-flex items-start gap-1">
                  <span className="text-amber-400">•</span>
                  <span>{part.slice(2)}</span>
                </span>
              );
            }
            return <span key={pIdx}>{part}</span>;
          })}
        </p>
      );
    });
  };

  const activeFilterPills = getActiveFilterLabels(activeFilters);

  return (
    <>
      {/* 1. FLOATING LAUNCHER BUTTON */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-40 animate-bounce-subtle">
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setIsMinimized(false);
            }}
            className="group relative flex items-center gap-3 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 px-4 py-3.5 rounded-full shadow-[0_12px_35px_-5px_rgba(245,158,11,0.5)] border border-amber-300/40 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
            aria-label="Open AI Shopping Assistant"
          >
            <span className="absolute -inset-1 rounded-full bg-amber-400/30 blur-md animate-pulse pointer-events-none" />

            <div className="relative p-1.5 rounded-full bg-slate-950 text-amber-400 shadow">
              <Sparkles className="w-5 h-5 animate-spin-slow" />
            </div>

            <div className="text-left relative">
              <div className="text-xs font-black tracking-tight leading-none uppercase">
                Ask Amarzone AI
              </div>
              <div className="text-[10px] font-semibold text-slate-900/80 leading-tight">
                {currentProductTitle ? "Product Advice" : "Smart Shopping Guide"}
              </div>
            </div>

            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
          </button>
        </div>
      )}

      {/* 2. CONVERSATIONAL WINDOW */}
      {isOpen && (
        <div
          className={`fixed bottom-4 right-3 sm:right-5 z-[120] transition-all duration-300 flex flex-col rounded-2xl overflow-hidden shadow-[0_25px_70px_-15px_rgba(0,0,0,0.9)] border border-amber-400/30 bg-[#140b2b] text-slate-100 ${
            isMinimized
              ? "w-[290px] sm:w-[320px] h-[60px]"
              : "w-[92vw] sm:w-[390px] md:w-[410px] h-[540px] max-h-[calc(100vh-100px)]"
          }`}
        >
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent pointer-events-none z-30" />
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          {/* Window Header */}
          <div className="px-3.5 py-3 bg-[#180f33] border-b border-white/10 flex items-center justify-between gap-2 relative z-20 shrink-0 select-none">
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-slate-950 shadow-md">
                  <Sparkles className="w-4 h-4 animate-spin-slow" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#180f33]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs sm:text-sm font-black text-white tracking-tight truncate">
                    Amarzone <span className="text-amber-400">AI</span>
                  </h3>
                  <span className="badge badge-warning text-[9px] font-black px-1.5 py-0 text-slate-950 shrink-0">
                    Live
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate max-w-[165px] sm:max-w-[200px]">
                  {currentProductTitle
                    ? `Context: ${currentProductTitle}`
                    : "Smart catalog assistant"}
                </p>
              </div>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={clearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="btn btn-ghost btn-xs btn-circle text-slate-300 hover:text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized((prev) => !prev)}
                title={isMinimized ? "Maximize" : "Minimize"}
                aria-label={isMinimized ? "Maximize assistant" : "Minimize assistant"}
                className="btn btn-ghost btn-xs btn-circle text-slate-300 hover:text-white cursor-pointer"
              >
                {isMinimized ? (
                  <Maximize2 className="w-3.5 h-3.5" />
                ) : (
                  <Minimize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close"
                aria-label="Close AI Shopping Assistant"
                className="btn btn-xs btn-circle bg-white/15 hover:bg-rose-500 text-white border border-white/25 hover:border-rose-400 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Active Conversation Filters Bar */}
          {!isMinimized && activeFilterPills.length > 0 && (
            <div className="px-3.5 py-2 bg-[#120928] border-b border-white/10 flex items-center justify-between gap-2 relative z-20 shrink-0">
              <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-0.5">
                  Active:
                </span>
                {activeFilterPills.map((pill, idx) => (
                  <span
                    key={idx}
                    className="badge badge-xs bg-amber-400/15 text-amber-300 border border-amber-400/30 py-2 px-2 text-[10px]"
                  >
                    {pill}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={resetActiveFilters}
                className="btn btn-ghost btn-xs text-[10px] text-slate-400 hover:text-amber-300 shrink-0 gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          )}

          {/* Body & Messages Stream */}
          {!isMinimized && (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 relative z-10 text-xs">
                {/* Welcome Greeting — Pure Natural Language Input (No Hardcoded Default Prompts) */}
                {messages.length === 0 && (
                  <div className="space-y-4 pt-6">
                    <div className="p-5 rounded-2xl bg-[#1d123d]/70 border border-white/10 text-center space-y-2.5">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-400/10 border border-amber-400/20 text-amber-400 flex items-center justify-center mb-1">
                        <Bot className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-black text-white">
                        Ask for anything in the Amarzone catalog
                      </h4>
                      <p className="text-xs text-slate-300/80 leading-relaxed max-w-md mx-auto">
                        Type any shopping request below in plain English — filter by budget, category, brand, specs, ratings, or ask follow-up questions about matched products.
                      </p>
                      {currentProductTitle && (
                        <div className="pt-2">
                          <div className="p-2 rounded-xl bg-amber-400/10 border border-amber-400/20 text-amber-300 text-[11px] font-semibold flex items-center gap-1.5 justify-center">
                            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              Active Product: {currentProductTitle}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Message Stream */}
                {messages.map((msg) => {
                  const products = msg.meta?.products || [];
                  const pagination = msg.meta?.pagination;
                  const criteriaPills = getActiveFilterLabels(
                    msg.meta?.appliedFilters
                  );
                  const catalogueHref = buildCatalogueHref(
                    msg.meta?.appliedFilters
                  );
                  const hasAppliedCriteria =
                    Boolean(msg.meta?.appliedFilters) &&
                    (criteriaPills.length > 0 ||
                      Boolean(msg.meta?.appliedFilters?.keywords?.length));

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      } space-y-1`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 px-1">
                        {msg.role === "user" ? (
                          <>
                            <span>You</span>
                            <span>•</span>
                            <span>{msg.timestamp}</span>
                          </>
                        ) : (
                          <>
                            <span className="text-amber-400 font-bold">
                              Amarzone AI
                            </span>
                            <span>•</span>
                            <span>{msg.timestamp}</span>
                          </>
                        )}
                      </div>

                      <div
                        className={`p-3.5 rounded-2xl text-xs shadow-md leading-relaxed ${
                          msg.role === "user"
                            ? "max-w-[85%] bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-medium rounded-br-none"
                            : "w-full max-w-full bg-[#1c113b] border border-white/10 text-slate-100 rounded-bl-none space-y-3"
                        }`}
                      >
                        {msg.role === "user" ? (
                          <p>{msg.content}</p>
                        ) : (
                          <div className="space-y-3">
                            {/* Main reply text */}
                            <div>{renderFormattedText(msg.content)}</div>

                            {/* Live Matching Product Cards */}
                            {products.length > 0 && (
                              <div className="space-y-2.5 pt-2 border-t border-white/10">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                      {pagination
                                        ? `${products.length} of ${pagination.total} matches`
                                        : `${products.length} matches`}
                                    </span>
                                  </span>
                                  <Link
                                    href={catalogueHref}
                                    onClick={() => setIsOpen(false)}
                                    className="btn btn-xs bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold border-0 rounded-lg px-2.5 gap-1 shrink-0"
                                  >
                                    <span>Catalogue</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </Link>
                                </div>

                                <div className="grid grid-cols-1 gap-2.5">
                                  {products.map((product) => (
                                    <div
                                      key={product._id}
                                      className="rounded-xl overflow-hidden bg-white text-slate-900 shadow-sm border border-white/15 flex flex-col"
                                    >
                                      <AZProductCard product={product} />
                                      {product.attributes &&
                                        product.attributes.length > 0 && (
                                          <div className="px-3 pb-2.5 pt-1 flex flex-wrap gap-1 border-t border-slate-100 bg-slate-50/70">
                                            {product.attributes.map((attr, aIdx) => (
                                              <span
                                                key={aIdx}
                                                className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 font-medium"
                                              >
                                                {attr.type}: {attr.value}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                    </div>
                                  ))}
                                </div>

                                {/* Load More Pagination Button */}
                                {pagination &&
                                  pagination.page < pagination.totalPages && (
                                    <button
                                      type="button"
                                      disabled={loadingMoreMsgId === msg.id}
                                      onClick={() => handleLoadMore(msg)}
                                      className="w-full btn btn-sm bg-[#120824] hover:bg-amber-400 hover:text-slate-950 text-amber-300 border border-amber-400/30 rounded-xl text-xs font-bold transition-colors"
                                    >
                                      {loadingMoreMsgId === msg.id ? (
                                        <>
                                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                          <span>Loading more...</span>
                                        </>
                                      ) : (
                                        <span>
                                          Load more products (Page{" "}
                                          {pagination.page} of{" "}
                                          {pagination.totalPages})
                                        </span>
                                      )}
                                    </button>
                                  )}
                              </div>
                            )}

                            {/* Empty Product Results Banner */}
                            {msg.meta && products.length === 0 && (
                              <div className="p-2.5 rounded-xl bg-[#120824]/80 border border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-300">
                                <span>
                                  No live inventory items matched those exact criteria.
                                </span>
                                {activeFilterPills.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={resetActiveFilters}
                                    className="btn btn-xs bg-amber-400/20 text-amber-300 border border-amber-400/30 hover:bg-amber-400 hover:text-slate-950"
                                  >
                                    Clear Filters
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Side-by-Side Comparison Matrix */}
                            {msg.meta?.comparisons &&
                              msg.meta.comparisons.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-white/10">
                                  <div className="text-[11px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                                    <Sliders className="w-3 h-3" />
                                    <span>Catalog Comparison</span>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2">
                                    {msg.meta.comparisons.map((comp, cIdx) => (
                                      <div
                                        key={cIdx}
                                        className="p-3 rounded-xl bg-[#120824] border border-white/10 space-y-2"
                                      >
                                        <div className="font-bold text-white text-xs flex items-center justify-between gap-2">
                                          <span className="line-clamp-1">
                                            {comp.item}
                                          </span>
                                          <span className="badge badge-warning badge-xs font-black text-slate-950 shrink-0">
                                            Option {cIdx + 1}
                                          </span>
                                        </div>

                                        {comp.pros && comp.pros.length > 0 && (
                                          <div className="space-y-1 text-[11px]">
                                            <div className="text-emerald-400 font-semibold flex items-center gap-1">
                                              <Check className="w-3 h-3" />
                                              <span>Pros</span>
                                            </div>
                                            <ul className="list-disc list-inside text-slate-300 pl-1 space-y-0.5">
                                              {comp.pros.map((p, pI) => (
                                                <li key={pI}>{p}</li>
                                              ))}
                                            </ul>
                                          </div>
                                        )}

                                        {comp.cons && comp.cons.length > 0 && (
                                          <div className="space-y-1 text-[11px]">
                                            <div className="text-rose-400 font-semibold flex items-center gap-1">
                                              <X className="w-3 h-3" />
                                              <span>Considerations</span>
                                            </div>
                                            <ul className="list-disc list-inside text-slate-300 pl-1 space-y-0.5">
                                              {comp.cons.map((c, cI) => (
                                                <li key={cI}>{c}</li>
                                              ))}
                                            </ul>
                                          </div>
                                        )}

                                        {comp.verdict && (
                                          <div className="p-2 rounded-lg bg-amber-400/10 border border-amber-400/20 text-[11px] text-amber-300 font-medium">
                                            <strong>Verdict:</strong>{" "}
                                            {comp.verdict}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {/* Catalogue link fallback when criteria exist without inline matches */}
                            {msg.meta && products.length === 0 && hasAppliedCriteria && (
                              <div className="flex justify-end">
                                <Link
                                  href={catalogueHref}
                                  onClick={() => setIsOpen(false)}
                                  className="btn btn-xs bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold border-0 rounded-lg px-2.5 gap-1"
                                >
                                  <span>Catalogue</span>
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              </div>
                            )}

                            {/* Applied Filters Summary */}
                            {criteriaPills.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 pt-1">
                                <span className="text-[10px] text-slate-400 mr-1">
                                  Filters used:
                                </span>
                                {criteriaPills.map((pill, pIdx) => (
                                  <span
                                    key={pIdx}
                                    className="badge badge-xs bg-white/5 text-slate-300 border border-white/10"
                                  >
                                    {pill}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Contextual Next-Step Chips */}
                            {msg.meta?.suggestions &&
                              msg.meta.suggestions.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  <span className="text-[10px] text-slate-400 font-semibold block">
                                    Follow-up actions:
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {msg.meta.suggestions.map((sug, sIdx) => (
                                      <button
                                        key={sIdx}
                                        type="button"
                                        onClick={() => sendMessage(sug)}
                                        className="text-[11px] bg-[#120824] hover:bg-amber-400/10 hover:text-amber-300 border border-white/10 hover:border-amber-400/30 text-slate-300 py-1 px-2.5 rounded-lg transition-all text-left cursor-pointer"
                                      >
                                        {sug}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* API Error Banner */}
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 flex items-center gap-2 text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span className="flex-1">{errorMessage}</span>
                  </div>
                )}

                {/* Thinking / Loading State */}
                {isThinking && (
                  <div className="flex items-start gap-2 text-xs">
                    <div className="w-7 h-7 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
                      <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
                    </div>
                    <div className="p-3 rounded-2xl bg-[#1c113b] border border-white/10 text-slate-300 rounded-bl-none flex items-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
                      <span className="text-slate-300 text-xs font-medium">
                        Searching live catalog &amp; matching variants...
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Form Footer */}
              <div className="p-3 sm:p-4 bg-[#180f33] border-t border-white/10 relative z-20 shrink-0">
                <form
                  onSubmit={handleFormSubmit}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Ask for any product, price range, brand, or spec..."
                    disabled={isThinking}
                    className="input input-sm flex-1 bg-[#100722] border border-white/15 text-slate-200 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none rounded-xl text-xs py-2"
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim() || isThinking}
                    className="btn btn-sm bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black border-0 rounded-xl px-3.5 shadow-md shadow-amber-500/20 disabled:opacity-40 cursor-pointer transition-all active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1.5 px-1">
                  <span>Press Enter to send</span>
                  <span className="flex items-center gap-1 text-amber-400/70">
                    <Zap className="w-3 h-3" />
                    <span>Real-time Catalog Intelligence</span>
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default AiShoppingAssistant;
