-- Seed PayFast as a card/online payment method
-- Only inserts if no 'card' type method already exists

insert into public.payment_methods (
  name,
  type,
  description,
  instructions,
  is_active,
  display_order
)
select
  'PayFast (Card / Instant EFT)',
  'card',
  'Pay securely online using your credit card, debit card, or instant EFT via PayFast.',
  'You will be redirected to the PayFast secure payment page. Complete your payment there and you will be automatically returned. Your booking will be confirmed immediately upon successful payment.',
  true,
  0
where not exists (
  select 1 from public.payment_methods where type = 'card'
);
