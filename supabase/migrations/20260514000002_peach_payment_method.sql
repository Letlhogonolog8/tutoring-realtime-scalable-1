-- Replace any existing 'card' payment method with Peach Payments.
-- Safe to run multiple times (idempotent).

delete from public.payment_methods where type = 'card';

insert into public.payment_methods (
  name,
  type,
  description,
  instructions,
  is_active,
  display_order
)
values (
  'Card / Instant EFT (Peach Payments)',
  'card',
  'Pay securely online using your credit card, debit card, or instant EFT via Peach Payments.',
  'You will be redirected to the Peach Payments secure checkout page. Complete your payment there and you will be automatically returned. Your booking will be confirmed immediately upon successful payment.',
  true,
  0
);
