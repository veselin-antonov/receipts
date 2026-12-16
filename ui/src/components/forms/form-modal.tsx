import { zodResolver } from '@hookform/resolvers/zod';
import type { Locale } from 'date-fns';
import { bg } from 'date-fns/locale';
import { X } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm, type UseFormSetValue } from 'react-hook-form';
import { z } from 'zod';

import FormAutocomplete from '@/components/forms/form-autocomplete';
import FormCheckbox from '@/components/forms/form-checkbox';
import FormCombobox from '@/components/forms/form-combobox';
import FormDatePicker from '@/components/forms/form-date-picker';
import FormInput from '@/components/forms/form-input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { parseDecimal, QUANTITY_UNITS, toIsoDate } from '@/lib/format';
import { useCreatePurchase, useProducts, useStores } from '@/lib/queries';
import type { Product, Store } from '@/lib/types';

const priceRegex = new RegExp('^\\d*[.,]?\\d{0,2}$');
const quantityRegex = new RegExp('^\\d*[.,]?\\d{0,3}$');

const customBgLocale: Locale = {
  ...bg,
  localize: {
    ...bg.localize,
    month: (...args: Parameters<typeof bg.localize.month>) => {
      const month = bg.localize.month(...args);
      return month.charAt(0).toUpperCase() + month.slice(1);
    },
  },
};

const formSchema = z.object({
  // The name of the product
  product: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? 'Продуктът е задължителен.'
          : 'Невалидно име.',
    })
    .min(1, 'Продуктът е задължителен.')
    .max(50),
  // The price of the product
  price: z
    .string({
      error: (iss) =>
        iss.input === undefined ? 'Цената е задължителна.' : 'Невалидна сума!',
    })
    .min(1, 'Цената е задължителна.')
    .regex(priceRegex, 'Невалидна сума!'),
  // How much was bought; the price above is the total for all of it
  quantity: z
    .string({ error: 'Количеството е задължително.' })
    .min(1, 'Количеството е задължително.')
    .regex(quantityRegex, 'Невалидно количество!')
    .refine((q) => parseDecimal(q) > 0, 'Количеството трябва да е над 0.'),
  // The unit the quantity is in
  quantityUnit: z.enum(
    QUANTITY_UNITS.map((u) => u.value),
    'Мерната единица е задължителна.'
  ),
  // The store where the product was purchased
  store: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? 'Магазинът е задължителен.'
          : 'Невалиден магазин.',
    })
    .min(1, 'Магазинът е задължителен.'),
  // Whether the product was on discount
  discount: z.boolean().optional(),
  // The date of purchase
  date: z.date('Датата е задължителна.'),
});

type PurchaseFormInput = z.input<typeof formSchema>;
type PurchaseFormValues = z.output<typeof formSchema>;
type SetFormValue = UseFormSetValue<PurchaseFormInput>;

const productToOption = (setFormValue: SetFormValue, p: Product) => ({
  value: p.name,
  label: p.name,
  key: p.id,
  onSelect: () => setFormValue('product', p.name),
});

const storeToOption = (setFormValue: SetFormValue, s: Store) => ({
  value: s.name,
  label: s.name,
  iconID: s.iconID,
  key: s.id,
  onSelect: () => setFormValue('store', s.name),
});

const FormDialog = ({
  buttonLabel = 'Button',
  dialogueTitle = 'Title',
  dialogDescription = 'Description',
  handlePurchaseCreation,
}: {
  buttonLabel?: string;
  dialogueTitle?: string;
  dialogDescription?: string;
  handlePurchaseCreation?: () => void;
}) => {
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: stores = [], isPending: areStoresLoading } = useStores();
  const { data: products = [] } = useProducts();
  const createPurchase = useCreatePurchase();

  const form = useForm<PurchaseFormInput, unknown, PurchaseFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      product: '',
      price: '',
      quantity: '1',
      quantityUnit: 'PIECE',
      discount: false,
      store: '',
    },
    reValidateMode: 'onChange',
  });

  const { setValue: setFormValue } = form;

  function handleSubmit(values: PurchaseFormValues) {
    // Map form fields onto the API's ReqPurchase. The discount checkbox has no
    // counterpart: the API records a discount amount, not a flag.
    createPurchase.mutate(
      {
        productName: values.product,
        storeName: values.store,
        price: parseDecimal(values.price),
        quantity: parseDecimal(values.quantity),
        quantityUnit: values.quantityUnit,
        date: toIsoDate(values.date),
      },
      {
        onSuccess: () => {
          setDialogOpen(false);
          handlePurchaseCreation?.();
        },
        onError: (error) => console.error('Error submitting form: ', error),
      }
    );
  }

  return (
    <Dialog
      open={dialogOpen}
      onOpenChange={(b) => {
        setDialogOpen(b);
      }}
    >
      <DialogTrigger asChild>
        <Button>{buttonLabel}</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[60vh] sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>{dialogueTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>
        <form id="purchase-form" onSubmit={form.handleSubmit(handleSubmit)}>
          <FieldGroup className="grid grid-cols-3 gap-8">
            <FormAutocomplete
              form={form}
              fieldName="product"
              label="Продукт"
              placeholder="Име на продукта"
              options={products.map((p) => productToOption(setFormValue, p))}
            />
            <FormInput
              form={form}
              label="Обща сума (€)"
              fieldName={'price'}
              placeholder={'Сума на покупка'}
              parseInput={(input, currentValue) => {
                return priceRegex.test(input) ? input : currentValue;
              }}
            />
            <div className="flex flex-row gap-2">
              <FormInput
                form={form}
                label="Количество"
                fieldName="quantity"
                inputMode="decimal"
                parseInput={(input, currentValue) =>
                  quantityRegex.test(input) ? input : currentValue
                }
              />
              <Controller
                name="quantityUnit"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="w-24">
                    <FieldLabel htmlFor={field.name} className="pl-1">
                      Мярка
                    </FieldLabel>
                    <select
                      id={field.name}
                      {...field}
                      aria-invalid={fieldState.invalid}
                      className="border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-transparent px-2 text-base shadow-xs outline-none focus-visible:ring-[3px] md:text-sm"
                    >
                      {QUANTITY_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </div>
            <FormCombobox
              form={form}
              label="Магазин"
              fieldName="store"
              placeholder="Изберете магазин"
              searchPlaceholder="Търси..."
              newOptionLabel="Добави нов магазин"
              noResultsMessage="Няма намерени резултати"
              options={stores.map((s) => storeToOption(setFormValue, s))}
              optionsLoading={areStoresLoading}
            />
            <FormDatePicker
              form={form}
              fieldName="date"
              label="Дата на покупката"
              placeholder={'Изберете дата'}
              locale={customBgLocale}
              disabled={(date: Date) =>
                date > new Date() || date < new Date('1900-01-01')
              }
              format="dd MMM yyyy"
              formatOptions={{ locale: customBgLocale }}
            />
            <FormCheckbox form={form} fieldName="discount" label="Намаление" />
            <Button type="submit" className="col-span-1 col-start-2">
              Submit
            </Button>
            <DialogClose className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FormDialog;
