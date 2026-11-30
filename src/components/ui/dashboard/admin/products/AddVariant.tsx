"use client";

import React, { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { useForm } from "react-hook-form";
import AZModal from "@/components/shared/AZModal";
import AZForm from "@/components/shared/form/AZFrom";
import AZInput from "@/components/shared/form/AZInput";
import AZSelect from "@/components/shared/form/AZSelect";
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
  const [attributes, setAttributes] = useState<TVariantAttribute[]>([
    { type: "", value: "" },
  ]);
  const [imageItems, setImageItems] = useState<ImagePreviewItem[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [createVariant, { isLoading: isCreating }] = useCreateVariantMutation();

  const { data: productsData, isLoading: isProductsLoading } = useAllProductsQuery(
    { limit: "100" },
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

  const activeProductId = product?._id || selectedProductId;

  const activeProduct = useMemo(() => {
    if (product) return product;
    return allProducts.find((p) => p._id === activeProductId) || null;
  }, [product, allProducts, activeProductId]);

  const { data: existingVariantsData, isFetching: isVariantsFetching } =
    useAllVariantsByProductQuery(activeProductId, {
      skip: !isOpen || !activeProductId,
    });

  const existingVariants: TVariant[] = useMemo(() => {
    const raw = existingVariantsData?.data;
    return Array.isArray(raw) ? raw.filter((v) => !v?.isDeleted) : [];
  }, [existingVariantsData]);

  const isMaxVariantsReached = existingVariants.length >= MAX_VARIANTS_PER_PRODUCT;

  const productOptions = useMemo(
    () =>
      allProducts.map((p) => ({
        value: p._id,
        label: p.brand ? `${p.title} (${p.brand})` : p.title,
      })),
    [allProducts]
  );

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
    if (!product) {
      setSelectedProductId("");
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    methods.reset();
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
            <div className="space-y-1.5">
              <AZSelect
                name="product"
                label="Select Master Product"
                icon={<Package className="w-4 h-4 text-warning" />}
                placeholder={
                  isProductsLoading ? "Loading catalog products..." : "Choose a product"
                }
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                options={productOptions}
                required
              />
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
