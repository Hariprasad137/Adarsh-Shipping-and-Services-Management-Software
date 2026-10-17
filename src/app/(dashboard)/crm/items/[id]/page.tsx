"use client";

import { notFound, useParams } from "next/navigation";
import { fetchAccountingItem } from "@/lib/items/accounting-item-client";
import type { ItemListItem } from "@/lib/items/types";
import { ItemDetailPage } from "@/modules/items/components/ItemDetailPage";
import React, { useEffect, useState } from "react";

export default function CrmItemDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [item, setItem] = useState<ItemListItem | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetchAccountingItem(id).then((result) => {
      if (!cancelled) setItem(result);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (item === undefined) {
    return null;
  }

  if (!item) {
    notFound();
  }

  return <ItemDetailPage item={item} backPath="/crm/items" />;
}
