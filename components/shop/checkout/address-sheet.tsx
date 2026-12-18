"use client";

import type { UseFormReturn } from "react-hook-form";

import theme from "@/components/shop/layout/store-theme.module.css";
import { AddressFormFields } from "@/components/shop/checkout/address-form-fields";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { AddressInput } from "@/lib/shop/address";
import { cn } from "@/lib/utils";

type AddressSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  submitLabel: string;
  form: UseFormReturn<AddressInput>;
  onSubmit: (values: AddressInput) => Promise<void> | void;
  formId?: string;
  sheetContentClassName?: string;
  sheetTitleClassName?: string;
  bodyClassName?: string;
  fieldsProps?: Omit<React.ComponentProps<typeof AddressFormFields>, "control">;
  submitClassName?: string;
};

export function AddressSheet({
  open,
  onOpenChange,
  title,
  submitLabel,
  form,
  onSubmit,
  formId,
  sheetContentClassName,
  sheetTitleClassName,
  bodyClassName = "flex-1 space-y-4 overflow-y-auto px-4 py-5",
  fieldsProps,
  submitClassName,
}: AddressSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(
          theme.storeTheme,
          "flex flex-col overflow-hidden bg-(--home-paper) text-(--home-ink)",
          sheetContentClassName,
        )}
      >
        <SheetHeader className="border-b border-(--home-line)">
          <SheetTitle className={sheetTitleClassName}>{title}</SheetTitle>
        </SheetHeader>

        <Form {...form}>
          <form
            id={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className={bodyClassName}>
              <AddressFormFields control={form.control} {...fieldsProps} />
            </div>

            <SheetFooter className="border-t border-(--home-line) px-4 py-4">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className={submitClassName}
              >
                {submitLabel}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
