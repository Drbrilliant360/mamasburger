"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FocusEvent, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { BackLink } from "@/components/ui/BackLink";
import { Field, TextAreaField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { OptionRow } from "@/components/ui/OptionRow";
import { Segmented } from "@/components/ui/Segmented";
import { Bone, Loading } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/toast";
import { business } from "@/data/business";
import { LineDetails } from "@/features/cart/LineDetails";
import { cart, useCart } from "@/features/cart/cartStore";
import { refreshMenu, useLiveMenu } from "@/features/menu/menuStore";
import { api, type ApiFailure } from "@/features/shared/api";
import { orderTypes, totalLabel } from "@/features/shared/text";
import { formatTsh } from "@/lib/pricing";
import type { CreateOrderInput, CreateOrderResponse } from "@/lib/types";
import { attemptKey, finishAttempt } from "./attempt";
import {
  checkDetails,
  detailNames,
  forgetDetails,
  forgetDraft,
  loadDetails,
  loadDraft,
  saveDetails,
  saveDraft,
  type DetailName,
  type Errors,
} from "./details";
import styles from "./CheckoutPage.module.css";

const labels: Record<DetailName, string> = {
  name: "Name",
  phone: "Phone number",
  area: "Area",
  addressDetails: "Address details",
  note: "Note",
};

export function CheckoutPage() {
  const { ready, rows } = useCart();
  // Stays true after the cart is emptied, so the page does not flash "empty" while the order page opens.
  const [placed, setPlaced] = useState(false);

  return (
    <div className={styles.page}>
      {!placed && <BackLink href="/">Back to menu</BackLink>}
      <h1 className={styles.title}>Checkout</h1>
      {!ready ? (
        <Loading label="Loading your order">
          <Bone height="3rem" />
          <Bone width="12rem" height="1.5rem" />
          <Bone height="3.25rem" />
          <Bone height="3.25rem" />
          <Bone height="3.25rem" />
        </Loading>
      ) : placed ? (
<Notice tone="success">Order placed. Opening your order…</Notice>
      ) : rows.length === 0 ? (
        <div className={styles.empty}>
          <p>Your order is empty. Add something from the menu first.</p>
          <ButtonLink href="/" variant="primary">
            See the menu
          </ButtonLink>
          <Image className={styles.plates} src="/images/bg-plates.webp" alt="" width={1600} height={1066} sizes="(min-width: 1200px) 1152px, 100vw" />
        </div>
      ) : (
        <CheckoutForm onPlaced={() => setPlaced(true)} />
      )}
    </div>
  );
}

function CheckoutForm({ onPlaced }: { onPlaced: () => void }) {
  const router = useRouter();
  const { type, rows, total, soldOutRows, droppedCount } = useCart();
  const { soldOut, status } = useLiveMenu();
  const [saved] = useState(loadDetails);
  const [details, setDetails] = useState(() => loadDraft() ?? saved.details);
  const [remember, setRemember] = useState(saved.remembered);
  const [errors, setErrors] = useState<Errors>({});
  /** After the first try, empty fields are marked as well when you leave them. */
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => setSlow(true), 4000);
    // Leaving now would hide whether the order went through.
    const stay = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => {
      window.removeEventListener("beforeunload", stay);
      clearTimeout(timer);
      setSlow(false);
    };
  }, [sending]);
  // The button stays in view on phones, so bring the reason it did not work into view too.
  const problemBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problem) problemBox.current?.scrollIntoView({ block: "center" });
  }, [problem]);
  const busy = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const fields = useRef<HTMLDivElement>(null);

  const field = (name: DetailName) => ({
    name,
    value: details[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      const next = { ...details, [name]: event.target.value };
      setDetails(next);
      saveDraft(next);
      setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
    },
    onBlur: (event: FocusEvent) => {
      // Not when moving to the summary: a new message would push its button away from the tap.
      if (event.relatedTarget && !fields.current?.contains(event.relatedTarget)) return;
      if (tried || details[name].trim()) setErrors((e) => ({ ...e, [name]: checkDetails(details, type)[name] }));
    },
  });

  const wrong = detailNames.filter((name) => errors[name] && (type === "delivery" || (name !== "area" && name !== "addressDetails")));
  const goTo = (name: DetailName) => {
    const input = form.current?.elements.namedItem(name);
    if (input instanceof HTMLElement) input.focus();
  };

  const showErrors = (found: Errors) => {
    setErrors(found);
    const first = detailNames.find((name) => found[name]);
    if (first) goTo(first);
  };

  const explain = async (failure: ApiFailure) => {
    switch (failure.code) {
      case "NETWORK":
        setProblem(
          navigator.onLine
            ? "We couldn't confirm your order. Your order is still here. Please try again; it will not be placed twice."
            : "You are offline. Your order is saved here. Try again when you are connected.",
        );
        return;
      case "INVALID": {
        const known = detailNames.filter((name) => failure.fields[name]);
        setProblem(failure.fields.lines ?? (known.length > 0 ? null : failure.message));
        if (known.length > 0) showErrors(Object.fromEntries(known.map((name) => [name, failure.fields[name]])));
        return;
      }
      case "SOLD_OUT":
      case "PRICE_CHANGED":
      case "CLOSED":
        // Bring the page up to date first, so the message and the total agree.
        await refreshMenu();
        setProblem(failure.message);
        return;
      default:
        setProblem(failure.message);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    setProblem(null);
    setTried(true);

    const found = checkDetails(details, type);
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }
    if (soldOutRows.length > 0) {
      setProblem("Remove the sold out items to continue.");
      return;
    }

    const delivery = type === "delivery";
    const order: CreateOrderInput = {
      type,
      payment: "cash",
      name: details.name.trim(),
      phone: details.phone.trim(),
      ...(delivery ? { area: details.area.trim(), addressDetails: details.addressDetails.trim() } : {}),
      ...(details.note.trim() ? { note: details.note.trim() } : {}),
      lines: rows.map((row) => row.input),
      expectedTotal: total,
    };

    busy.current = true;
    setSending(true);
    try {
      const result = await api<CreateOrderResponse>("/api/orders", {
        method: "POST",
        body: order,
        headers: { "Idempotency-Key": attemptKey(order) },
      });
      if (!result.ok) {
        await explain(result);
        return;
      }
      if (remember) saveDetails(details);
      else forgetDetails();
      forgetDraft();
      finishAttempt();
      onPlaced();
      toast("Thank you! Your order is placed.");
      cart.clear();
      router.replace(`/order/${encodeURIComponent(result.data.token)}`);
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  return (
    <form ref={form} className={styles.layout} onSubmit={submit} noValidate>
      <div ref={fields} className={styles.details}>
        {status?.open === false && <Notice tone="info">{status.label}. You can place your order when we open.</Notice>}

        <Segmented label="Delivery or takeaway" value={type} options={orderTypes} onChange={cart.setType} />

        <section className={styles.group}>
          <h2>Your details</h2>
          <Field label="Name" autoComplete="name" enterKeyHint="next" maxLength={80} required {...field("name")} />
          <Field
            label="Phone number"
            type="tel"
            autoComplete="tel"
            enterKeyHint="next"
            maxLength={24}
            hint="We call this number about your order."
            required
            {...field("phone")}
          />
        </section>

        {type === "delivery" ? (
          <section key="deliver" className={`appear ${styles.group}`}>
            <h2>Where to deliver</h2>
            <Field label="Area" autoComplete="address-level2" enterKeyHint="next" maxLength={80} hint="For example Mikocheni" required {...field("area")} />
            <TextAreaField
              label="Address details"
              autoComplete="street-address"
              rows={2}
              maxLength={300}
              hint="Street, building, floor or a landmark"
              required
              {...field("addressDetails")}
            />
          </section>
        ) : (
          <section key="collect" className={`appear ${styles.group}`}>
            <h2>Where to collect</h2>
            <p>
              {business.name}, {business.address}
            </p>
          </section>
        )}

        <TextAreaField label="Note" optional rows={2} maxLength={300} {...field("note")} />

        <OptionRow
          type="checkbox"
          name="remember"
          checked={remember}
          onChange={() => {
            if (remember) {
              forgetDetails();
              if (saved.remembered) toast("Your saved details are deleted from this device.");
            }
            setRemember(!remember);
          }}
          label="Remember my details on this device"
        />
      </div>

      <section className={styles.summary} aria-labelledby="summary-title">
        <div className={styles.summaryHead}>
          <h2 id="summary-title">Your order</h2>
          <ButtonLink href="/#order" variant="text">
            Change
          </ButtonLink>
        </div>

        {droppedCount > 0 && <Notice tone="info">Something in your order is no longer on the menu, so we left it out.</Notice>}

        <ul className={styles.lines}>
          {rows.map((row) => (
            <li key={row.key}>
              <LineDetails line={row.priced} soldOut={soldOut.has(row.input.itemId)} showQuantity />
              {soldOut.has(row.input.itemId) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    cart.remove(row.key);
                    setProblem(null);
                  }}
                >
                  Remove {row.priced.name}
                </Button>
              )}
            </li>
          ))}
        </ul>

        <p className={styles.total}>
          <span>{totalLabel(type)}</span>
          <strong>{formatTsh(total)}</strong>
        </p>

        <p className={styles.pay}>
          {type === "delivery" ? `Pay the rider with cash. ${business.deliveryFeeText}` : "Pay with cash when you collect your order."}
        </p>

        {problem && (
          <div ref={problemBox}>
            <Notice tone="error">{problem}</Notice>
          </div>
        )}
        {tried && wrong.length > 0 && (
          <Notice tone="error">
            {wrong.length === 1 ? "One thing needs fixing:" : `${wrong.length} things need fixing:`}
            <span className={styles.fixes}>
              {wrong.map((name) => (
                <Button key={name} variant="text" onClick={() => goTo(name)}>
                  {labels[name]}
                </Button>
              ))}
            </span>
          </Notice>
        )}

        <div className={styles.submit}>
          <p className={styles.short}>
            {type === "delivery" ? "Cash to the rider. Delivery fee is extra." : "Pay with cash when you collect."}
          </p>
          <Button type="submit" variant="primary" size="lg" full loading={sending}>
            <span>
              Place order · <span className={styles.price}>{formatTsh(total)}</span>
            </span>
          </Button>
          <p className={styles.sending} role="status">
            {sending &&
              (slow
                ? "Still sending. Your internet may be slow. Please keep this page open."
                : "Sending your order to the kitchen…")}
          </p>
        </div>
      </section>
    </form>
  );
}
