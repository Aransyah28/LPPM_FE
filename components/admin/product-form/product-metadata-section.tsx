"use client";

import { ArrowDown, ArrowUp, Plus } from "lucide-react";

import { KeywordTagInput } from "@/components/admin/keyword-tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ProductMetadataSectionProps {
  inputKataKunci: string;
  setInputKataKunci: (val: string) => void;
  kataKunciList: string[];
  onAddKataKunci: () => void;
  onRemoveKataKunci: (tag: string) => void;
  penulisList: string[];
  hasPenulisError: boolean;
  onAuthorChange: (index: number, val: string) => void;
  onMoveAuthor: (index: number, direction: "up" | "down") => void;
  onRemoveAuthor: (index: number) => void;
  onAddAuthor: () => void;
}

export function ProductMetadataSection({
  inputKataKunci,
  setInputKataKunci,
  kataKunciList,
  onAddKataKunci,
  onRemoveKataKunci,
  penulisList,
  hasPenulisError,
  onAuthorChange,
  onMoveAuthor,
  onRemoveAuthor,
  onAddAuthor,
}: ProductMetadataSectionProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h3 className="text-sm font-semibold text-foreground">Metadata Produk</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Tambahkan kata kunci dan daftar penulis untuk mempermudah pencarian serta
          atribusi.
        </p>
      </div>

      <div className="space-y-6 lg:col-span-8">
        <KeywordTagInput
          inputValue={inputKataKunci}
          onInputChange={setInputKataKunci}
          tags={kataKunciList}
          onAdd={onAddKataKunci}
          onRemove={onRemoveKataKunci}
        />

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">
            Daftar Penulis <span className="text-destructive">*</span>
          </label>
          <div className="space-y-2">
            {penulisList.map((penulis, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums text-foreground">
                  {idx + 1}
                </span>
                <Input
                  type="text"
                  placeholder="Nama penulis"
                  value={penulis}
                  onChange={(e) => onAuthorChange(idx, e.target.value)}
                  aria-invalid={Boolean(hasPenulisError && !penulis.trim())}
                  className="flex-1"
                />
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onMoveAuthor(idx, "up")}
                    disabled={idx === 0}
                    aria-label="Naikkan urutan penulis"
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onMoveAuthor(idx, "down")}
                    disabled={idx === penulisList.length - 1}
                    aria-label="Turunkan urutan penulis"
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onRemoveAuthor(idx)}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    Hapus
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onAddAuthor}
              className="w-full border-dashed"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah Penulis</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
