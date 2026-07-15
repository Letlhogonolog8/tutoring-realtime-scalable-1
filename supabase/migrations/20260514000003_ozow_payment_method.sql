-- Replace any existing 'card' payment method with Ozow Instant EFT.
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
  'Instant EFT (Ozow)',
  'card',
  'Pay instantly and securely via your South African bank account using Ozow Instant EFT.',
  'You will be redirected to the Ozow secure payment page. Log in to your bank and authorise the payment. You will be returned automatically and your booking will be confirmed immediately.',
  true,
  0
);
