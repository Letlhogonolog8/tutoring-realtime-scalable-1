-- Remove automated card/instant-EFT payment method.
-- App uses manual EFT (bank transfer + proof upload) only.

delete from public.payment_methods where type = 'card';
