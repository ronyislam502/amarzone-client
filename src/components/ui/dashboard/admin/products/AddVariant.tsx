"use client";

import React, { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { useForm } from "react-hook-form";
import AZModal from "@/components/shared/AZModal";
import AZPagination from "@/components/shared/AZPagination";
import { useDebounce } from "@/components/shared/Debaounce";
import AZForm from "@/components/shared/form/AZFrom";
import AZInput from "@/components/shared/form/AZInput";
import {
  useAllVariantsByProductQuery,
  useCreateVariantMutation,
} from "@/redux/features/variant/variantApi";
import { useAllProductsQuery } from "@/redux/features/product/productApi";
import { TVariant, TVariantAttribute } from "@/types/variant";
import { TProduct } from "./ProductsTable";

export interface AddVariantProps {
  isOpen: boolean;
  onClose: () => void;
  product?: TProduct | null;
  refetch?: () => void;
  onSuccess?: () => void;
}

type ImagePreviewItem = {
  id: string;
  file: File;
  preview: string;
};

const MAX_VARIANTS_PER_PRODUCT = 2;
const MAX_VARIANT_IMAGES = 4;
const PRODUCT_LIST_LIMIT = 5;
const ATTRIBUTE_PRESETS = ["Color", "Size", "Storage", "Material", "Style", "Capacity"];

const AddVariant: React.FC<AddVariantProps> = ({
  isOpen,
  onClose,
  product,
  refetch,
  onSuccess,
}) => {
  const methods = useForm();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedProductId, setSelectedProductId] = useState<string>(product?._id || "");
  const [selectedProductObj, setSelectedProductObj] = useState<TProduct | null>(null);
  const [productSearch, setProductSearch] = useState<string>("");
  const [productPage, setProductPage] = useState<number>(1);
  const [viewingProduct, setViewingProduct] = useState<TProduct | null>(null);
  const [attributes, setAttributes] = useState<TVariantAttribute[]>([
    { type: "", value: "" },
  ]);
  const [imageItems, setImageItems] = useState<ImagePreviewItem[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const debouncedProductSearch = useDebounce(productSearch.trim(), 400);

  const [createVariant, { isLoading: isCreating }] = useCreateVariantMutation();

  const {
    data: productsData,
    isLoading: isProductsLoading,
    isFetching: isProductsFetching,
  } = useAllProductsQuery(
    {
      search: debouncedProductSearch || undefined,
      page: String(productPage),
      limit: String(PRODUCT_LIST_LIMIT),
    },
    { skip: !isOpen || Boolean(product) }
  );

  const allProducts: TProduct[] = useMemo(() => {
    const raw = productsData?.data as TProduct[] | { data?: TProduct[] } | undefined;
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.data)) {
      return raw.data;
    }
    return [];
  }, [productsData]);

  const productMetaTotal = productsData?.meta?.total ?? allProducts.length;

  const activeProductId = product?._id || selectedProductId;

  const activeProduct = useMemo(() => {
    if (product) return product;
    if (selectedProductObj && selectedProductObj._id === activeProductId) {
      return selectedProductObj;
    }
    return allProducts.find((p) => p._id === activeProductId) || null;
  }, [product, selectedProductObj, allProducts, activeProductId]);

  const { data: existingVariantsData, isFetching: isVariantsFetching } =
    useAllVariantsByProductQuery(activeProductId, {
      skip: !isOpen || !activeProductId,
    });

  const existingVariants: TVariant[] = useMemo(() => {
    if (!activeProductId) return [];
    const raw = existingVariantsData?.data;
    if (!Array.isArray(raw)) return [];
    return raw.filter((v) => {
      if (v?.isDeleted) return false;
      const vProdId =
        typeof v.product === "object" && v.product !== null
          ? (v.product as { _id?: string })._id
          : v.product;
      return String(vProdId || "") === String(activeProductId);
    });
  }, [existingVariantsData, activeProductId]);

  const isMaxVariantsReached = existingVariants.length >= MAX_VARIANTS_PER_PRODUCT;

  const {
    data: viewedVariantsData,
    isLoading: isViewedVariantsLoading,
    isFetching: isViewedVariantsFetching,
  } = useAllVariantsByProductQuery(viewingProduct?._id, {
    skip: !isOpen || !viewingProduct?._id || Boolean(product),
  });

  const viewedVariants: TVariant[] = useMemo(() => {
    if (!viewingProduct?._id) return [];
    const raw = viewedVariantsData?.data;
    if (!Array.isArray(raw)) return [];
    return raw.filter((v) => {
      if (v?.isDeleted) return false;
      const vProdId =
        typeof v.product === "object" && v.product !== null
          ? (v.product as { _id?: string })._id
          : v.product;
      return String(vProdId || "") === String(viewingProduct._id);
    });
  }, [viewedVariantsData, viewingProduct]);

  // Track latest previews for unmount cleanup without accessing refs during render
  const imageItemsRef = useRef<ImagePreviewItem[]>([]);
  useEffect(() => {
    imageItemsRef.current = imageItems;
  }, [imageItems]);

  useEffect(() => {
    return () => {
      imageItemsRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, []);

  const resetFormState = () => {
    imageItems.forEach((item) => URL.revokeObjectURL(item.preview));
    setImageItems([]);
    setAttributes([{ type: "", value: "" }]);
    setIsDragging(false);
    setViewingProduct(null);
    if (!product) {
      setSelectedProductId("");
      setSelectedProductObj(null);
      setProductSearch("");
      setProductPage(1);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    methods.reset();
  };

  const handleSelectProduct = (prod: TProduct) => {
    setSelectedProductId(prod._id);
    setSelectedProductObj(prod);
  };

  const handleProductSearchChange = (value: string) => {
    setProductSearch(value);
    setProductPage(1);
    setViewingProduct(null);
  };

  const handleClose = () => {
    if (isCreating) return;
    resetFormState();
    onClose();
  };

  const handleAttributeChange = (
    index: number,
    field: keyof TVariantAttribute,
    val: string
  ) => {
    setAttributes((prev) =>
      prev.map((attr, idx) => (idx === index ? { ...attr, [field]: val } : attr))
    );
  };

  const handleAddAttributeRow = () => {
    if (attributes.length >= 6) {
      toast.warning("Maximum 6 attributes per variant recommended.");
      return;
    }
    setAttributes((prev) => [...prev, { type: "", value: "" }]);
  };

  const handleRemoveAttributeRow = (index: number) => {
    if (attributes.length <= 1) return;
    setAttributes((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleApplyPreset = (preset: string) => {
    const emptyIdx = attributes.findIndex((a) => !a.type.trim());
    if (emptyIdx !== -1) {
      handleAttributeChange(emptyIdx, "type", preset);
      return;
    }
    const alreadyExists = attributes.some(
      (a) => a.type.trim().toLowerCase() === preset.toLowerCase()
    );
    if (alreadyExists) {
      toast.info(`"${preset}" attribute row already exists.`);
      return;
    }
    if (attributes.length < 6) {
      setAttributes((prev) => [...prev, { type: preset, value: "" }]);
    }
  };

  const appendImageFiles = (filesList: FileList | File[]) => {
    const incoming = Array.from(filesList);
    if (incoming.length === 0) return;

    const remainingSlots = MAX_VARIANT_IMAGES - imageItems.length;
    if (remainingSlots <= 0) {
      toast.warning(`Maximum ${MAX_VARIANT_IMAGES} images allowed per variant.`);
      return;
    }

    const nextItems: ImagePreviewItem[] = [];
    for (const file of incoming) {
      if (!file.type.startsWith("image/")) {
        toast.error(`"${file.name}" is not a valid image file.`);
        continue;
      }

      const fileKey = `${file.name}-${file.size}-${file.lastModified}`;
      const isDuplicate =
        imageItems.some((existing) => existing.id === fileKey) ||
        nextItems.some((added) => added.id === fileKey);

      if (isDuplicate) {
        toast.warning(`Duplicate image "${file.name}" skipped.`);
        continue;
      }

      if (nextItems.length >= remainingSlots) {
        toast.warning(`Only ${MAX_VARIANT_IMAGES} images allowed per variant.`);
        break;
      }

      nextItems.push({
        id: fileKey,
        file,
        preview: URL.createObjectURL(file),
      });
    }

    if (nextItems.length > 0) {
      setImageItems((prev) => [...prev, ...nextItems]);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      appendImageFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isCreating || isMaxVariantsReached) return;
    if (e.dataTransfer.files?.length) {
      appendImageFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveImage = (id: string) => {
    setImageItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.preview);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleSubmit = async () => {
    if (!activeProductId) {
      toast.error("Please select a product for this variant.");
      return;
    }

    if (isMaxVariantsReached) {
      toast.error("This product already has the maximum of 2 variants.");
      return;
    }

    const cleanedAttributes = attributes
      .map((attr) => ({
        type: attr.type.trim(),
        value: attr.value.trim(),
      }))
      .filter((attr) => attr.type !== "" || attr.value !== "");

    if (cleanedAttributes.length === 0) {
      toast.error("At least one attribute (type and value) is required.");
      return;
    }

    const hasIncompleteAttr = cleanedAttributes.some(
      (attr) => !attr.type || !attr.value
    );
    if (hasIncompleteAttr) {
      toast.error("Every attribute row must have both a type and a value.");
      return;
    }

    const typeSet = new Set(cleanedAttributes.map((a) => a.type.toLowerCase()));
    if (typeSet.size !== cleanedAttributes.length) {
      toast.error("Duplicate attribute types are not allowed in the same variant.");
      return;
    }

    const isDuplicateVariantAttrs = existingVariants.some((existing) => {
      if (!Array.isArray(existing.attributes)) return false;
      if (existing.attributes.length !== cleanedAttributes.length) return false;
      return existing.attributes.every((existingAttr) =>
        cleanedAttributes.some(
          (newAttr) =>
            newAttr.type.toLowerCase() === existingAttr.type.toLowerCase() &&
            newAttr.value.toLowerCase() === existingAttr.value.toLowerCase()
        )
      );
    });

    if (isDuplicateVariantAttrs) {
      toast.error("A variant with the same attributes already exists for this product.");
      return;
    }

    if (imageItems.length === 0) {
      toast.error("At least one variant image is required (up to 4 images).");
      return;
    }

    if (imageItems.length > MAX_VARIANT_IMAGES) {
      toast.error(`Maximum ${MAX_VARIANT_IMAGES} images are allowed.`);
      return;
    }

    const variantPayload = {
      product: activeProductId,
      attributes: cleanedAttributes,
      isPrivateLevel: false,
      isBuyBoxEligible: false,
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(variantPayload));
    imageItems.forEach((item) => {
      formData.append("images", item.file);
    });

    try {
      const res = await createVariant(formData).unwrap();
      const createdSku = res?.data?.sku ? ` (${res.data.sku})` : "";
      toast.success(`${res?.message || "Variant created successfully"}${createdSku}!`);
      resetFormState();
      refetch?.();
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      toast.error(apiErr?.data?.message || apiErr?.message || "Failed to create variant");
    }
  };

  const deptName =
    typeof activeProduct?.department === "object" && activeProduct.department !== null
      ? activeProduct.department.name
      : undefined;
  const catName =
    typeof activeProduct?.category === "object" && activeProduct.category !== null
      ? activeProduct.category.name
      : undefined;

  return (
    <AZModal
      isOpen={isOpen}
      onClose={handleClose}
      size="xl"
      closeOnBackdropClick={false}
      icon={<Boxes className="w-5 h-5 text-amber-400" />}
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span>Add Product Variant</span>
          {activeProductId && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                isMaxVariantsReached
                  ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                  : "bg-amber-400/15 border-amber-400/30 text-amber-300"
              }`}
            >
              {isVariantsFetching
                ? "Checking slots..."
                : `${existingVariants.length} / ${MAX_VARIANTS_PER_PRODUCT} Variants`}
            </span>
          )}
        </div>
      }
      description="Define variant attributes, upload 1–4 unique product images, and configure marketplace SKU eligibility."
    >
      <AZForm methods={methods} onSubmit={handleSubmit}>
        <div className="space-y-5 pt-2">
          {/* 1. Target Product Selection / Summary Card */}
          {product ? (
            <div className="p-3.5 rounded-2xl bg-[#120824]/90 border border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-slate-900 border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                  {product.thumbnail ? (
                    <Image
                      src={product.thumbnail}
                      alt={product.title || "Product"}
                      width={48}
                      height={48}
                      unoptimized
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-5 h-5 text-amber-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                    Target Master Product
                  </p>
                  <h4 className="text-sm font-extrabold text-white truncate">
                    {product.title}
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                    {product.brand && (
                      <span className="inline-flex items-center gap-1 text-slate-300 font-semibold">
                        <Tag className="w-3 h-3 text-amber-400" />
                        {product.brand}
                      </span>
                    )}
                    {deptName && (
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3 h-3 text-indigo-400" />
                        {deptName}
                        {catName ? ` / ${catName}` : ""}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#120824]/60 border border-white/10 space-y-3">
              {/* Header & Selected Summary */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    Select Master Product
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Search, inspect existing variants with View, and select a product.
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold text-slate-300">
                  {productMetaTotal} Product{productMetaTotal !== 1 ? "s" : ""}
                </span>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => handleProductSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                    }
                  }}
                  placeholder="Search products by title, brand, or tag..."
                  className="w-full h-10 pl-9 pr-9 rounded-xl bg-[#170d2f] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                />
                {productSearch && (
                  <button
                    type="button"
                    onClick={() => handleProductSearchChange("")}
                    title="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Selected Product Banner */}
              {activeProduct && (
                <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-slate-900 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                      {activeProduct.thumbnail ? (
                        <Image
                          src={activeProduct.thumbnail}
                          alt={activeProduct.title || "Selected Product"}
                          width={36}
                          height={36}
                          unoptimized
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-4 h-4 text-amber-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                        Selected Product
                      </span>
                      <p className="text-xs font-bold text-white truncate">
                        {activeProduct.title}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductId("");
                      setSelectedProductObj(null);
                    }}
                    className="text-[11px] font-bold text-slate-300 hover:text-rose-400 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  >
                    Change
                  </button>
                </div>
              )}

              {/* Product List */}
              {isProductsLoading || isProductsFetching ? (
                <div className="space-y-2 py-1">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-14 rounded-xl bg-white/5 border border-white/10 animate-pulse"
                    />
                  ))}
                </div>
              ) : allProducts.length === 0 ? (
                <div className="p-5 rounded-xl bg-[#170d2f]/60 border border-dashed border-white/15 text-center space-y-1">
                  <Package className="w-6 h-6 text-slate-500 mx-auto" />
                  <p className="text-xs font-bold text-slate-300">No products found</p>
                  <p className="text-[11px] text-slate-500">
                    Try a different keyword or clear the search filter.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {allProducts.map((prod) => {
                    const isSelected = selectedProductId === prod._id;
                    const isViewing = viewingProduct?._id === prod._id;
                    const prodDeptName =
                      typeof prod.department === "object" && prod.department !== null
                        ? prod.department.name
                        : undefined;
                    const prodCatName =
                      typeof prod.category === "object" && prod.category !== null
                        ? prod.category.name
                        : undefined;

                    return (
                      <div
                        key={prod._id}
                        className={`rounded-xl border transition-all overflow-hidden ${
                          isSelected
                            ? "bg-amber-400/10 border-amber-400/50 shadow-sm shadow-amber-500/10"
                            : "bg-[#170d2f]/80 border-white/10 hover:border-white/25"
                        }`}
                      >
                        <div
                          onClick={() => handleSelectProduct(prod)}
                          className="p-2.5 sm:p-3 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          {/* Thumbnail + Title */}
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-11 h-11 rounded-lg bg-slate-900 border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                              {prod.thumbnail ? (
                                <Image
                                  src={prod.thumbnail}
                                  alt={prod.title || "Product"}
                                  width={44}
                                  height={44}
                                  unoptimized
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Package className="w-5 h-5 text-amber-400" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h5 className="text-xs sm:text-sm font-bold text-white truncate">
                                {prod.title}
                              </h5>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 mt-0.5">
                                {prod.brand && (
                                  <span className="inline-flex items-center gap-1 text-amber-300/90 font-semibold">
                                    <Tag className="w-3 h-3" />
                                    {prod.brand}
                                  </span>
                                )}
                                {prodDeptName && (
                                  <span className="truncate">
                                    {prodDeptName}
                                    {prodCatName ? ` / ${prodCatName}` : ""}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Row Actions: View Variants & Selection Status */}
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewingProduct((prev) =>
                                  prev?._id === prod._id ? null : prod
                                );
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                                isViewing
                                  ? "bg-amber-400 text-slate-950 border-amber-300 shadow-xs"
                                  : "bg-white/5 hover:bg-white/15 text-slate-200 border-white/15 hover:border-amber-400/40"
                              }`}
                              title="View existing variants for this product"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isViewing ? "Hide" : "View"}</span>
                            </button>

                            <span
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                                isSelected
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                  : "bg-white/5 text-slate-400 border-white/10"
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Selected</span>
                                </>
                              ) : (
                                <span>Select</span>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Inline Associated Variants Drawer for Viewed Product */}
                        {isViewing && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="border-t border-white/10 bg-[#0f0720]/90 p-3 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                                <Boxes className="w-3.5 h-3.5" />
                                Existing Variants ({viewedVariants.length} / {MAX_VARIANTS_PER_PRODUCT})
                              </span>

                              <button
                                type="button"
                                onClick={() => setViewingProduct(null)}
                                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                title="Close variant preview"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {isViewedVariantsLoading || isViewedVariantsFetching ? (
                              <div className="flex items-center gap-2 py-3 text-xs text-slate-400">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                                <span>Checking associated variants...</span>
                              </div>
                            ) : viewedVariants.length === 0 ? (
                              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  No variants created yet for this product. Safe to add a new variant.
                                </span>
                                {!isSelected && (
                                  <button
                                    type="button"
                                    onClick={() => handleSelectProduct(prod)}
                                    className="px-2.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10px] cursor-pointer transition-colors"
                                  >
                                    Select This Product
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {viewedVariants.map((variant, vIdx) => (
                                  <div
                                    key={variant._id || vIdx}
                                    className="p-2.5 rounded-lg bg-[#170d2f] border border-white/10 flex items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className="w-10 h-10 rounded-lg bg-slate-900 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                                        {variant.images?.[0] ? (
                                          <Image
                                            src={variant.images[0]}
                                            alt={variant.asin || `Variant ${vIdx + 1}`}
                                            width={40}
                                            height={40}
                                            unoptimized
                                            className="w-full h-full object-cover"
                                          />
                                        ) : (
                                          <Boxes className="w-4 h-4 text-amber-400" />
                                        )}
                                      </div>

                                      <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-1">
                                          {Array.isArray(variant.attributes) &&
                                          variant.attributes.length > 0 ? (
                                            variant.attributes.map((attr, aIdx) => (
                                              <span
                                                key={aIdx}
                                                className="px-1.5 py-0.5 rounded bg-amber-400/10 border border-amber-400/25 text-[10px] font-bold text-amber-300"
                                              >
                                                {attr.type}: {attr.value}
                                              </span>
                                            ))
                                          ) : (
                                            <span className="text-[11px] font-bold text-white">
                                              Variant #{vIdx + 1}
                                            </span>
                                          )}
                                        </div>

                                        <p className="text-[10px] text-slate-400 font-mono truncate">
                                          ASIN: {variant.asin || "N/A"} • SKU: {variant.sku || "N/A"}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                ))}

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
                                  {viewedVariants.length >= MAX_VARIANTS_PER_PRODUCT ? (
                                    <span className="text-rose-300 font-semibold flex items-center gap-1">
                                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                      Maximum 2 variants already reached for this product.
                                    </span>
                                  ) : (
                                    <>
                                      <span className="text-slate-400">
                                        Verify attributes above to avoid creating a duplicate variant.
                                      </span>
                                      {!isSelected && (
                                        <button
                                          type="button"
                                          onClick={() => handleSelectProduct(prod)}
                                          className="px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] cursor-pointer transition-colors"
                                        >
                                          Select This Product
                                        </button>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Product List Pagination */}
              {productMetaTotal > 0 && (
                <AZPagination
                  page={productPage}
                  total={productMetaTotal}
                  limit={PRODUCT_LIST_LIMIT}
                  onPageChange={(newPage) => {
                    setProductPage(newPage);
                    setViewingProduct(null);
                  }}
                  theme="dark"
                  className="pt-3"
                />
              )}
            </div>
          )}

          {/* Existing Variants Status / Max Limit Notice */}
          {activeProductId && existingVariants.length > 0 && (
            <div
              className={`p-3 rounded-2xl border space-y-2 ${
                isMaxVariantsReached
                  ? "bg-rose-500/10 border-rose-500/30"
                  : "bg-white/[0.03] border-white/10"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-bold flex items-center gap-1.5 ${
                    isMaxVariantsReached ? "text-rose-300" : "text-slate-200"
                  }`}
                >
                  {isMaxVariantsReached ? (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {isMaxVariantsReached
                    ? "Variant Limit Reached (2 / 2)"
                    : "Existing Variants on This Product"}
                </span>
                {isMaxVariantsReached && (
                  <span className="text-[10px] font-semibold text-rose-300">
                    Remove an existing variant before adding a new one
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {existingVariants.map((variant, idx) => (
                  <div
                    key={variant._id || idx}
                    className="p-2 rounded-xl bg-[#120824]/80 border border-white/10 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-amber-300 truncate">
                        {variant.attributes
                          ?.map((a) => `${a.type}: ${a.value}`)
                          .join(" • ") || `Variant #${idx + 1}`}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">
                        ASIN: {variant.asin || "N/A"} • SKU: {variant.sku || "N/A"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. Variant Attributes Section using AZInput */}
          <div className="p-4 rounded-2xl bg-[#120824]/60 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  Variant Attributes
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Define distinguishing attributes (e.g. Color: Midnight Black, Size: Large).
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddAttributeRow}
                disabled={isCreating || isMaxVariantsReached}
                className="btn btn-xs gap-1 bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 rounded-lg font-bold cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Attribute</span>
              </button>
            </div>

            {/* Quick Attribute Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                Quick Types:
              </span>
              {ATTRIBUTE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  disabled={isCreating || isMaxVariantsReached}
                  className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-amber-400/15 border border-white/10 hover:border-amber-400/30 text-[10px] font-semibold text-slate-300 hover:text-amber-300 transition-colors cursor-pointer disabled:opacity-40"
                >
                  + {preset}
                </button>
              ))}
            </div>

            {/* Attribute Rows */}
            <div className="space-y-2.5">
              {attributes.map((attr, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#170d2f]/80 border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-5">
                    <AZInput
                      name={`attrType_${idx}`}
                      label={idx === 0 ? "Attribute Type" : undefined}
                      icon={<Layers className="w-4 h-4" />}
                      placeholder="e.g. Color, Size, Storage"
                      value={attr.type}
                      onChange={(e) =>
                        handleAttributeChange(idx, "type", e.target.value)
                      }
                      clearable
                      onClear={() => handleAttributeChange(idx, "type", "")}
                      disabled={isCreating || isMaxVariantsReached}
                      required
                    />
                  </div>

                  <div className="sm:col-span-6">
                    <AZInput
                      name={`attrValue_${idx}`}
                      label={idx === 0 ? "Attribute Value" : undefined}
                      icon={<Tag className="w-4 h-4" />}
                      placeholder="e.g. Titanium Black, 256GB"
                      value={attr.value}
                      onChange={(e) =>
                        handleAttributeChange(idx, "value", e.target.value)
                      }
                      clearable
                      onClear={() => handleAttributeChange(idx, "value", "")}
                      disabled={isCreating || isMaxVariantsReached}
                      required
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-end pb-1">
                    <button
                      type="button"
                      onClick={() => handleRemoveAttributeRow(idx)}
                      disabled={attributes.length <= 1 || isCreating}
                      title="Remove attribute"
                      className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Multi-Image Uploader (1 to 4 images -> field "images") */}
          <div className="p-4 rounded-2xl bg-[#120824]/60 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  Variant Gallery Images
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Upload 1 to {MAX_VARIANT_IMAGES} unique images for this SKU variant.
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                  imageItems.length > 0
                    ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                    : "bg-amber-400/10 border-amber-400/25 text-amber-300"
                }`}
              >
                {imageItems.length} / {MAX_VARIANT_IMAGES} Selected
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isCreating && !isMaxVariantsReached) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDropFiles}
              onClick={() => {
                if (!isCreating && !isMaxVariantsReached && imageItems.length < MAX_VARIANT_IMAGES) {
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
                isDragging
                  ? "border-amber-400 bg-amber-400/10"
                  : "border-warning/40 hover:border-amber-400 bg-[#170d2f]/60 hover:bg-[#170d2f]"
              } ${
                imageItems.length >= MAX_VARIANT_IMAGES || isMaxVariantsReached
                  ? "opacity-50 cursor-not-allowed"
                  : ""
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                name="images"
                accept="image/*"
                multiple
                onChange={handleFileInputChange}
                disabled={
                  isCreating ||
                  isMaxVariantsReached ||
                  imageItems.length >= MAX_VARIANT_IMAGES
                }
                className="hidden"
              />
              <div className="flex flex-col items-center gap-1.5">
                <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/25 text-amber-400">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-white">
                  {imageItems.length >= MAX_VARIANT_IMAGES
                    ? "Maximum 4 variant images reached"
                    : "Click to upload or drag & drop variant images"}
                </p>
                <p className="text-[10px] text-slate-400">
                  PNG, JPG, WEBP supported • Up to {MAX_VARIANT_IMAGES} unique images
                </p>
              </div>
            </div>

            {imageItems.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {imageItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="group relative rounded-xl bg-[#170d2f] border border-white/15 overflow-hidden p-2 space-y-1.5"
                  >
                    <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-950">
                      <Image
                        src={item.preview}
                        alt={item.file.name}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow">
                          Primary
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveImage(item.id);
                        }}
                        disabled={isCreating}
                        title="Remove image"
                        className="absolute right-1.5 top-1.5 p-1 rounded-lg bg-slate-950/80 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="px-0.5">
                      <p className="text-[11px] font-semibold text-slate-200 truncate">
                        {item.file.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {(item.file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Auto-generated ASIN / SKU notice */}
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-400/20 flex items-center gap-2.5 text-[11px] text-slate-300">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong className="text-white">ASIN</strong> and{" "}
              <strong className="text-white">SKU</strong> identifiers are automatically
              generated from the product department, category, and variant attributes.
            </span>
          </div>

          {/* 5. Footer Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={handleClose}
              disabled={isCreating}
              className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer flex items-center"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isCreating || isMaxVariantsReached || !activeProductId}
              className="w-full sm:w-auto justify-center px-5 py-2.5 sm:py-2 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:from-amber-300 hover:to-orange-400 border border-amber-300/40 shadow-lg shadow-amber-500/20 flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Creating Variant...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Variant</span>
                </>
              )}
            </button>
          </div>
        </div>
      </AZForm>
    </AZModal>
  );
};

export default AddVariant;
