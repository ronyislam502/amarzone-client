"use client";

import { useState } from "react";
import AZHeader from "@/components/shared/AZHeader";
import { Boxes, Sparkles, Wand2 } from "lucide-react";
import AiCreateProduct from "./AiCreateProduct";
import AddVariant from "./AddVariant";

const ProductsHeader = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isVariantOpen, setIsVariantOpen] = useState(false);

    return (
        <>
            <AZHeader
                badgeLabel="Master Product Catalog"
                badgeIcon={<Sparkles className="w-3.5 h-3.5" />}
                statusLabel="Live SKU & Variant Governance"
                title="Products"
                highlightTitle="Management"
                description="Govern master product listings, structure multi-attribute SKU variants, manage department classification, and curate discovery tags across the platform."
                actions={
                    <button
                        type="button"
                        onClick={() => setIsVariantOpen(true)}
                        className="btn btn-ghost btn-sm gap-2 border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 hover:text-amber-200 transition-all cursor-pointer rounded-xl font-bold"
                    >
                        <Boxes className="w-4 h-4" />
                        <span>Add Variant</span>
                    </button>
                }
                onCreate={() => setIsOpen(true)}
                createLabel="Create Product"
                createIcon={<Wand2 className="w-4 h-4" />}
            />

            <AiCreateProduct
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
            />

            <AddVariant
                isOpen={isVariantOpen}
                onClose={() => setIsVariantOpen(false)}
            />
        </>
    );
};

export default ProductsHeader;