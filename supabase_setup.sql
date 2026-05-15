-- ==========================================================
-- ARCHIVO DE CONFIGURACIÓN DE BASE DE DATOS (SUPABASE)
-- Copia y pega estos bloques en el SQL Editor de Supabase
-- ==========================================================

------------------------------------------------------------
-- 1. TABLA DE PERFILES (USUARIOS Y ROLES)
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name TEXT NULL,
  email TEXT NULL,
  phone TEXT NULL,
  shop_name TEXT NULL,
  cedula TEXT NULL,
  address TEXT NULL,
  role TEXT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  avatar_url TEXT NULL
);

-- Habilitar RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS DE PERFILES
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can view own profile" 
ON public.profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" 
ON public.profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE USING (auth.uid() = id);

------------------------------------------------------------
-- 2. TABLA DE PRODUCTOS
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  codigo TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  marca TEXT NOT NULL,
  modelo TEXT NOT NULL,
  calidad TEXT NOT NULL,
  price NUMERIC NOT NULL,
  costo NUMERIC,
  image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS DE PRODUCTOS
DROP POLICY IF EXISTS "Products are viewable by everyone" ON public.products;
DROP POLICY IF EXISTS "Only admins can modify products" ON public.products;

CREATE POLICY "Products are viewable by everyone" 
ON public.products FOR SELECT USING (true);

CREATE POLICY "Only admins can modify products" 
ON public.products FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

------------------------------------------------------------
-- 3. ALMACENAMIENTO (STORAGE)
------------------------------------------------------------
-- Nota: Asegúrate de crear los buckets 'product-images', 'payment-proofs' y 'avatars' en el panel de Supabase y marcarlos como PÚBLICOS.

-- Políticas para 'product-images'
-- (Si los buckets son públicos, solo necesitas políticas de inserción/borrado para admins)
DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;
CREATE POLICY "Anyone can view product images" ON storage.objects FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
CREATE POLICY "Admins can upload product images" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'product-images' AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
);

-- Políticas para 'payment-proofs'
DROP POLICY IF EXISTS "Users can upload their own proofs" ON storage.objects;
CREATE POLICY "Users can upload their own proofs" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'payment-proofs' AND auth.uid() IS NOT NULL
);

DROP POLICY IF EXISTS "Anyone can view proofs" ON storage.objects;
CREATE POLICY "Anyone can view proofs" ON storage.objects FOR SELECT USING (bucket_id = 'payment-proofs');

-- Políticas para 'avatars'
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'avatars' AND auth.uid() IS NOT NULL
);

DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
CREATE POLICY "Anyone can view avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

------------------------------------------------------------
-- 4. TABLA DE PEDIDOS (ORDERS)
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  total NUMERIC NOT NULL,
  status TEXT DEFAULT 'pendiente' NOT NULL,
  shipping_address TEXT,
  payment_proof TEXT,
  payment_method TEXT,
  transfer_reference TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Migraciones para tablas existentes (Asegurar que las columnas existan)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_proof TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS transfer_reference TEXT;

-- Habilitar RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS DE PEDIDOS
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;

CREATE POLICY "Users can view their own orders" 
ON public.orders FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all orders" 
ON public.orders FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Users can create their own orders" 
ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update orders" 
ON public.orders FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

------------------------------------------------------------
-- 5. TABLA DE DETALLES DEL PEDIDO (ORDER ITEMS)
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products NOT NULL,
  quantity INTEGER NOT NULL,
  price NUMERIC NOT NULL
);

-- Habilitar RLS
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS DE DETALLES
DROP POLICY IF EXISTS "Order items select access" ON public.order_items;
DROP POLICY IF EXISTS "Users can insert order items" ON public.order_items;

CREATE POLICY "Order items select access" 
ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND (user_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')))
);

CREATE POLICY "Users can insert order items" 
ON public.order_items FOR INSERT WITH CHECK (
  auth.role() = 'authenticated' AND
  (
    EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  )
);

------------------------------------------------------------
-- 7. FUNCIONES RPC PARA OPERACIONES ATÓMICAS
------------------------------------------------------------

-- Función para crear un pedido con sus items de forma atómica
CREATE OR REPLACE FUNCTION public.create_order_with_items(
    p_shipping_address TEXT,
    p_payment_method TEXT,
    p_transfer_reference TEXT,
    p_payment_proof TEXT,
    p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_id UUID;
    v_item JSONB;
    v_user_id UUID := auth.uid();
    v_total NUMERIC := 0;
BEGIN
    -- Verificar autenticación
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Calcular total
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_total := v_total + ((v_item->>'price')::NUMERIC * (v_item->>'quantity')::INTEGER);
    END LOOP;

    -- Insertar pedido
    INSERT INTO public.orders (
        user_id, 
        total, 
        status, 
        shipping_address, 
        payment_proof, 
        payment_method, 
        transfer_reference
    )
    VALUES (
        v_user_id, 
        v_total, 
        'pendiente', 
        p_shipping_address, 
        p_payment_proof, 
        p_payment_method, 
        p_transfer_reference
    )
    RETURNING id INTO v_order_id;

    -- Insertar items
    INSERT INTO public.order_items (order_id, product_id, quantity, price)
    SELECT 
        v_order_id, 
        (item->>'product_id')::UUID, 
        (item->>'quantity')::INTEGER, 
        (item->>'price')::NUMERIC
    FROM jsonb_array_elements(p_items) AS item;

    RETURN v_order_id;
END;
$$;

------------------------------------------------------------
-- 6. TABLA DE CONFIGURACIÓN DE LA TIENDA (SETTINGS)
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  popular_holder TEXT DEFAULT 'TechParts SRL',
  popular_rnc TEXT DEFAULT '1-23-45678-9',
  popular_account TEXT DEFAULT '123-456789-0',
  popular_type TEXT DEFAULT 'Corriente',
  popular_enabled BOOLEAN DEFAULT true,
  
  reservas_holder TEXT DEFAULT 'TechParts SRL',
  reservas_rnc TEXT DEFAULT '1-23-45678-9',
  reservas_account TEXT DEFAULT '123-456789-1',
  reservas_type TEXT DEFAULT 'Ahorros',
  reservas_enabled BOOLEAN DEFAULT true,
  
  bhd_holder TEXT DEFAULT 'TechParts SRL',
  bhd_rnc TEXT DEFAULT '1-23-45678-9',
  bhd_account TEXT DEFAULT '123-456789-2',
  bhd_type TEXT DEFAULT 'Ahorros',
  bhd_enabled BOOLEAN DEFAULT true,
  
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Migraciones para tablas existentes
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS popular_holder TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS popular_rnc TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS popular_account TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS popular_type TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS popular_enabled BOOLEAN;

ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS reservas_holder TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS reservas_rnc TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS reservas_account TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS reservas_type TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS reservas_enabled BOOLEAN;

ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bhd_holder TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bhd_rnc TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bhd_account TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bhd_type TEXT;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bhd_enabled BOOLEAN;

-- Habilitar RLS
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS DE SETTINGS
DROP POLICY IF EXISTS "Anyone can view settings" ON public.store_settings;
DROP POLICY IF EXISTS "Only admins can update settings" ON public.store_settings;

CREATE POLICY "Anyone can view settings" 
ON public.store_settings FOR SELECT USING (true);

CREATE POLICY "Only admins can update settings" 
ON public.store_settings FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Insertar configuración inicial
INSERT INTO public.store_settings (id) VALUES ('main') ON CONFLICT (id) DO NOTHING;
