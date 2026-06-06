--
-- PostgreSQL database dump
--

\restrict GBzJClnhKEaYs2zzn7d7cHMfzJCOaw9Wq2XivhZZvfdHyPboxiZjqt7KDSwgXEe

-- Dumped from database version 16.10
-- Dumped by pg_dump version 16.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.chatbot_messages DROP CONSTRAINT IF EXISTS chatbot_messages_conversation_id_chatbot_conversations_id_fk;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_email_unique;
ALTER TABLE IF EXISTS ONLY public.user_sessions DROP CONSTRAINT IF EXISTS user_sessions_token_unique;
ALTER TABLE IF EXISTS ONLY public.user_sessions DROP CONSTRAINT IF EXISTS user_sessions_pkey;
ALTER TABLE IF EXISTS ONLY public.seo_settings DROP CONSTRAINT IF EXISTS seo_settings_pkey;
ALTER TABLE IF EXISTS ONLY public.payment_settings DROP CONSTRAINT IF EXISTS payment_settings_pkey;
ALTER TABLE IF EXISTS ONLY public.packages DROP CONSTRAINT IF EXISTS packages_pkey;
ALTER TABLE IF EXISTS ONLY public.otp_codes DROP CONSTRAINT IF EXISTS otp_codes_pkey;
ALTER TABLE IF EXISTS ONLY public.listings DROP CONSTRAINT IF EXISTS listings_pkey;
ALTER TABLE IF EXISTS ONLY public.inquiries DROP CONSTRAINT IF EXISTS inquiries_pkey;
ALTER TABLE IF EXISTS ONLY public.extra_chargeables DROP CONSTRAINT IF EXISTS extra_chargeables_pkey;
ALTER TABLE IF EXISTS ONLY public.coupons DROP CONSTRAINT IF EXISTS coupons_pkey;
ALTER TABLE IF EXISTS ONLY public.coupons DROP CONSTRAINT IF EXISTS coupons_code_unique;
ALTER TABLE IF EXISTS ONLY public.chatbot_settings DROP CONSTRAINT IF EXISTS chatbot_settings_pkey;
ALTER TABLE IF EXISTS ONLY public.chatbot_qa_pairs DROP CONSTRAINT IF EXISTS chatbot_qa_pairs_pkey;
ALTER TABLE IF EXISTS ONLY public.chatbot_messages DROP CONSTRAINT IF EXISTS chatbot_messages_pkey;
ALTER TABLE IF EXISTS ONLY public.chatbot_embed_tokens DROP CONSTRAINT IF EXISTS chatbot_embed_tokens_token_unique;
ALTER TABLE IF EXISTS ONLY public.chatbot_embed_tokens DROP CONSTRAINT IF EXISTS chatbot_embed_tokens_pkey;
ALTER TABLE IF EXISTS ONLY public.chatbot_conversations DROP CONSTRAINT IF EXISTS chatbot_conversations_session_id_unique;
ALTER TABLE IF EXISTS ONLY public.chatbot_conversations DROP CONSTRAINT IF EXISTS chatbot_conversations_pkey;
ALTER TABLE IF EXISTS ONLY public.bookings DROP CONSTRAINT IF EXISTS bookings_pkey;
ALTER TABLE IF EXISTS ONLY public.blocked_slots DROP CONSTRAINT IF EXISTS blocked_slots_pkey;
ALTER TABLE IF EXISTS public.users ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.user_sessions ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.seo_settings ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.payment_settings ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.packages ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.otp_codes ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.listings ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.inquiries ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.extra_chargeables ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.coupons ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.chatbot_settings ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.chatbot_qa_pairs ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.chatbot_messages ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.chatbot_embed_tokens ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.chatbot_conversations ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.bookings ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.blocked_slots ALTER COLUMN id DROP DEFAULT;
DROP SEQUENCE IF EXISTS public.users_id_seq;
DROP TABLE IF EXISTS public.users;
DROP SEQUENCE IF EXISTS public.user_sessions_id_seq;
DROP TABLE IF EXISTS public.user_sessions;
DROP SEQUENCE IF EXISTS public.seo_settings_id_seq;
DROP TABLE IF EXISTS public.seo_settings;
DROP SEQUENCE IF EXISTS public.payment_settings_id_seq;
DROP TABLE IF EXISTS public.payment_settings;
DROP SEQUENCE IF EXISTS public.packages_id_seq;
DROP TABLE IF EXISTS public.packages;
DROP SEQUENCE IF EXISTS public.otp_codes_id_seq;
DROP TABLE IF EXISTS public.otp_codes;
DROP SEQUENCE IF EXISTS public.listings_id_seq;
DROP TABLE IF EXISTS public.listings;
DROP SEQUENCE IF EXISTS public.inquiries_id_seq;
DROP TABLE IF EXISTS public.inquiries;
DROP SEQUENCE IF EXISTS public.extra_chargeables_id_seq;
DROP TABLE IF EXISTS public.extra_chargeables;
DROP SEQUENCE IF EXISTS public.coupons_id_seq;
DROP TABLE IF EXISTS public.coupons;
DROP SEQUENCE IF EXISTS public.chatbot_settings_id_seq;
DROP TABLE IF EXISTS public.chatbot_settings;
DROP SEQUENCE IF EXISTS public.chatbot_qa_pairs_id_seq;
DROP TABLE IF EXISTS public.chatbot_qa_pairs;
DROP SEQUENCE IF EXISTS public.chatbot_messages_id_seq;
DROP TABLE IF EXISTS public.chatbot_messages;
DROP SEQUENCE IF EXISTS public.chatbot_embed_tokens_id_seq;
DROP TABLE IF EXISTS public.chatbot_embed_tokens;
DROP SEQUENCE IF EXISTS public.chatbot_conversations_id_seq;
DROP TABLE IF EXISTS public.chatbot_conversations;
DROP SEQUENCE IF EXISTS public.bookings_id_seq;
DROP TABLE IF EXISTS public.bookings;
DROP SEQUENCE IF EXISTS public.blocked_slots_id_seq;
DROP TABLE IF EXISTS public.blocked_slots;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: blocked_slots; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blocked_slots (
    id integer NOT NULL,
    listing_id integer NOT NULL,
    date date NOT NULL,
    slot text,
    reason text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.blocked_slots OWNER TO postgres;

--
-- Name: blocked_slots_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.blocked_slots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.blocked_slots_id_seq OWNER TO postgres;

--
-- Name: blocked_slots_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.blocked_slots_id_seq OWNED BY public.blocked_slots.id;


--
-- Name: bookings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bookings (
    id integer NOT NULL,
    listing_id integer NOT NULL,
    listing_name text NOT NULL,
    customer_name text NOT NULL,
    customer_phone text NOT NULL,
    customer_email text,
    booking_date text,
    guests integer,
    base_price numeric(12,2) NOT NULL,
    selected_extras text[] DEFAULT '{}'::text[] NOT NULL,
    extras_total numeric(12,2) DEFAULT '0'::numeric NOT NULL,
    coupon_code text,
    discount_amount numeric(12,2) DEFAULT '0'::numeric NOT NULL,
    total_price numeric(12,2) NOT NULL,
    payment_type text DEFAULT 'cash'::text NOT NULL,
    payment_mode text DEFAULT 'full'::text NOT NULL,
    amount_due numeric(12,2) NOT NULL,
    notes text,
    whatsapp_sent boolean DEFAULT false NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    booking_time text
);


ALTER TABLE public.bookings OWNER TO postgres;

--
-- Name: bookings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.bookings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bookings_id_seq OWNER TO postgres;

--
-- Name: bookings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.bookings_id_seq OWNED BY public.bookings.id;


--
-- Name: chatbot_conversations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chatbot_conversations (
    id integer NOT NULL,
    session_id text NOT NULL,
    embed_token text,
    visitor_info jsonb,
    guest_count integer,
    budget integer,
    visitor_phone text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.chatbot_conversations OWNER TO postgres;

--
-- Name: chatbot_conversations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chatbot_conversations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chatbot_conversations_id_seq OWNER TO postgres;

--
-- Name: chatbot_conversations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chatbot_conversations_id_seq OWNED BY public.chatbot_conversations.id;


--
-- Name: chatbot_embed_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chatbot_embed_tokens (
    id integer NOT NULL,
    token text NOT NULL,
    label text NOT NULL,
    allowed_domain text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.chatbot_embed_tokens OWNER TO postgres;

--
-- Name: chatbot_embed_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chatbot_embed_tokens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chatbot_embed_tokens_id_seq OWNER TO postgres;

--
-- Name: chatbot_embed_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chatbot_embed_tokens_id_seq OWNED BY public.chatbot_embed_tokens.id;


--
-- Name: chatbot_messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chatbot_messages (
    id integer NOT NULL,
    conversation_id integer NOT NULL,
    role text NOT NULL,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.chatbot_messages OWNER TO postgres;

--
-- Name: chatbot_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chatbot_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chatbot_messages_id_seq OWNER TO postgres;

--
-- Name: chatbot_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chatbot_messages_id_seq OWNED BY public.chatbot_messages.id;


--
-- Name: chatbot_qa_pairs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chatbot_qa_pairs (
    id integer NOT NULL,
    question text NOT NULL,
    answer text NOT NULL,
    category text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.chatbot_qa_pairs OWNER TO postgres;

--
-- Name: chatbot_qa_pairs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chatbot_qa_pairs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chatbot_qa_pairs_id_seq OWNER TO postgres;

--
-- Name: chatbot_qa_pairs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chatbot_qa_pairs_id_seq OWNED BY public.chatbot_qa_pairs.id;


--
-- Name: chatbot_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chatbot_settings (
    id integer NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    mobile_enabled boolean DEFAULT true NOT NULL,
    tablet_enabled boolean DEFAULT true NOT NULL,
    desktop_enabled boolean DEFAULT true NOT NULL,
    "position" text DEFAULT 'bottom-right'::text NOT NULL,
    welcome_message text DEFAULT 'Hi! I''m your yacht booking assistant. How can I help you today? 🛥️'::text NOT NULL,
    bot_name text DEFAULT 'Marina'::text NOT NULL,
    contact_phone text,
    contact_name text DEFAULT 'Our Expert Team'::text,
    accent_color text DEFAULT '#2563eb'::text NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.chatbot_settings OWNER TO postgres;

--
-- Name: chatbot_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chatbot_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chatbot_settings_id_seq OWNER TO postgres;

--
-- Name: chatbot_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chatbot_settings_id_seq OWNED BY public.chatbot_settings.id;


--
-- Name: coupons; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.coupons (
    id integer NOT NULL,
    code text NOT NULL,
    service_name text,
    category text,
    discount_type text DEFAULT 'percent'::text NOT NULL,
    discount_value numeric(10,2) NOT NULL,
    min_pax integer DEFAULT 1 NOT NULL,
    max_bookings integer,
    used_count integer DEFAULT 0 NOT NULL,
    expiry_date date,
    show_in_booking boolean DEFAULT true NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.coupons OWNER TO postgres;

--
-- Name: coupons_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.coupons_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.coupons_id_seq OWNER TO postgres;

--
-- Name: coupons_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.coupons_id_seq OWNED BY public.coupons.id;


--
-- Name: extra_chargeables; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.extra_chargeables (
    id integer NOT NULL,
    icon text DEFAULT ''::text NOT NULL,
    name text NOT NULL,
    price text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    photos text[] DEFAULT '{}'::text[] NOT NULL
);


ALTER TABLE public.extra_chargeables OWNER TO postgres;

--
-- Name: extra_chargeables_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.extra_chargeables_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.extra_chargeables_id_seq OWNER TO postgres;

--
-- Name: extra_chargeables_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.extra_chargeables_id_seq OWNED BY public.extra_chargeables.id;


--
-- Name: inquiries; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.inquiries (
    id integer NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    date_of_booking text,
    "time" text,
    number_of_people integer,
    budget text,
    extra_note text,
    status text DEFAULT 'new'::text NOT NULL,
    lost_reason text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.inquiries OWNER TO postgres;

--
-- Name: inquiries_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.inquiries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.inquiries_id_seq OWNER TO postgres;

--
-- Name: inquiries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.inquiries_id_seq OWNED BY public.inquiries.id;


--
-- Name: listings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.listings (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    photos text[] DEFAULT '{}'::text[] NOT NULL,
    offer_price numeric(12,2),
    selling_price numeric(12,2) NOT NULL,
    video_url text,
    whatsapp_number text,
    instagram_url text,
    youtube_url text,
    gallery_urls text[] DEFAULT '{}'::text[] NOT NULL,
    payment_link text,
    payment_qr_url text,
    is_published boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    guest_capacity integer,
    reel_urls text[] DEFAULT '{}'::text[] NOT NULL,
    inclusions text[] DEFAULT '{}'::text[] NOT NULL,
    extra_chargeable text[] DEFAULT '{}'::text[] NOT NULL,
    sailing_price numeric(12,2),
    anchorage_price numeric(12,2),
    hourly_enabled boolean DEFAULT false NOT NULL,
    hourly_price numeric(12,2),
    hourly_slots text[] DEFAULT '{}'::text[] NOT NULL,
    linked_extra_chargeable_ids integer[] DEFAULT '{}'::integer[] NOT NULL,
    seo_keywords text[] DEFAULT '{}'::text[] NOT NULL,
    seo_description text,
    slot_start_time text,
    slot_end_time text,
    slots_online_enabled boolean DEFAULT false NOT NULL,
    hourly_slot_end_time text,
    similar_yacht_ids integer[] DEFAULT '{}'::integer[] NOT NULL,
    online_sale_start_date date
);


ALTER TABLE public.listings OWNER TO postgres;

--
-- Name: listings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.listings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.listings_id_seq OWNER TO postgres;

--
-- Name: listings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.listings_id_seq OWNED BY public.listings.id;


--
-- Name: otp_codes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.otp_codes (
    id integer NOT NULL,
    email text NOT NULL,
    code text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    used boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.otp_codes OWNER TO postgres;

--
-- Name: otp_codes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.otp_codes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.otp_codes_id_seq OWNER TO postgres;

--
-- Name: otp_codes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.otp_codes_id_seq OWNED BY public.otp_codes.id;


--
-- Name: packages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.packages (
    id integer NOT NULL,
    name text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    price numeric(12,2) NOT NULL,
    included_items text[] DEFAULT '{}'::text[] NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    icon text DEFAULT ''::text NOT NULL
);


ALTER TABLE public.packages OWNER TO postgres;

--
-- Name: packages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.packages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.packages_id_seq OWNER TO postgres;

--
-- Name: packages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.packages_id_seq OWNED BY public.packages.id;


--
-- Name: payment_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payment_settings (
    id integer NOT NULL,
    online_payment_enabled boolean DEFAULT true NOT NULL,
    upi_enabled boolean DEFAULT true NOT NULL,
    card_enabled boolean DEFAULT true NOT NULL,
    cash_enabled boolean DEFAULT true NOT NULL,
    part_payment_enabled boolean DEFAULT false NOT NULL,
    part_payment_type text DEFAULT 'percent'::text NOT NULL,
    part_payment_value numeric(10,2) DEFAULT '30'::numeric NOT NULL,
    inquiry_whatsapp text,
    smtp_enabled boolean DEFAULT false NOT NULL,
    smtp_host text,
    smtp_port text,
    smtp_user text,
    smtp_pass text,
    smtp_from text,
    booking_phone_1 text,
    booking_phone_2 text,
    admin_failed_attempts integer DEFAULT 0 NOT NULL,
    admin_locked_at timestamp without time zone,
    admin_unlock_token text,
    admin_password text,
    time_slots text,
    similar_capacity_tolerance integer DEFAULT 2 NOT NULL,
    similar_price_tolerance integer DEFAULT 5000 NOT NULL,
    hero_video_url text,
    banner_images text,
    banner_slide_duration integer DEFAULT 4 NOT NULL
);


ALTER TABLE public.payment_settings OWNER TO postgres;

--
-- Name: payment_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.payment_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.payment_settings_id_seq OWNER TO postgres;

--
-- Name: payment_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.payment_settings_id_seq OWNED BY public.payment_settings.id;


--
-- Name: seo_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.seo_settings (
    id integer NOT NULL,
    site_title text DEFAULT 'GYW Catalogues | Goa Yacht World'::text NOT NULL,
    site_description text DEFAULT 'Book luxury yachts and cruise experiences in Goa. Explore our fleet of premium yachts for private charters, sunset cruises, and special occasions.'::text NOT NULL,
    site_keywords text[] DEFAULT '{}'::text[] NOT NULL,
    og_image text,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    instagram_url text,
    facebook_url text,
    youtube_url text
);


ALTER TABLE public.seo_settings OWNER TO postgres;

--
-- Name: seo_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.seo_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.seo_settings_id_seq OWNER TO postgres;

--
-- Name: seo_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.seo_settings_id_seq OWNED BY public.seo_settings.id;


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_sessions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    token text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.user_sessions OWNER TO postgres;

--
-- Name: user_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.user_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_sessions_id_seq OWNER TO postgres;

--
-- Name: user_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.user_sessions_id_seq OWNED BY public.user_sessions.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email text NOT NULL,
    name text,
    phone text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: blocked_slots id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blocked_slots ALTER COLUMN id SET DEFAULT nextval('public.blocked_slots_id_seq'::regclass);


--
-- Name: bookings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings ALTER COLUMN id SET DEFAULT nextval('public.bookings_id_seq'::regclass);


--
-- Name: chatbot_conversations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_conversations ALTER COLUMN id SET DEFAULT nextval('public.chatbot_conversations_id_seq'::regclass);


--
-- Name: chatbot_embed_tokens id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_embed_tokens ALTER COLUMN id SET DEFAULT nextval('public.chatbot_embed_tokens_id_seq'::regclass);


--
-- Name: chatbot_messages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_messages ALTER COLUMN id SET DEFAULT nextval('public.chatbot_messages_id_seq'::regclass);


--
-- Name: chatbot_qa_pairs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_qa_pairs ALTER COLUMN id SET DEFAULT nextval('public.chatbot_qa_pairs_id_seq'::regclass);


--
-- Name: chatbot_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_settings ALTER COLUMN id SET DEFAULT nextval('public.chatbot_settings_id_seq'::regclass);


--
-- Name: coupons id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coupons ALTER COLUMN id SET DEFAULT nextval('public.coupons_id_seq'::regclass);


--
-- Name: extra_chargeables id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.extra_chargeables ALTER COLUMN id SET DEFAULT nextval('public.extra_chargeables_id_seq'::regclass);


--
-- Name: inquiries id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inquiries ALTER COLUMN id SET DEFAULT nextval('public.inquiries_id_seq'::regclass);


--
-- Name: listings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.listings ALTER COLUMN id SET DEFAULT nextval('public.listings_id_seq'::regclass);


--
-- Name: otp_codes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.otp_codes ALTER COLUMN id SET DEFAULT nextval('public.otp_codes_id_seq'::regclass);


--
-- Name: packages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.packages ALTER COLUMN id SET DEFAULT nextval('public.packages_id_seq'::regclass);


--
-- Name: payment_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_settings ALTER COLUMN id SET DEFAULT nextval('public.payment_settings_id_seq'::regclass);


--
-- Name: seo_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.seo_settings ALTER COLUMN id SET DEFAULT nextval('public.seo_settings_id_seq'::regclass);


--
-- Name: user_sessions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions ALTER COLUMN id SET DEFAULT nextval('public.user_sessions_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: blocked_slots; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.blocked_slots (id, listing_id, date, slot, reason, created_at) FROM stdin;
\.


--
-- Data for Name: bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.bookings (id, listing_id, listing_name, customer_name, customer_phone, customer_email, booking_date, guests, base_price, selected_extras, extras_total, coupon_code, discount_amount, total_price, payment_type, payment_mode, amount_due, notes, whatsapp_sent, status, created_at, booking_time) FROM stdin;
5	4	Phoenix Yacht	Sunil yadav	9673244860	sunil09623@gmail.com	2026-04-10	5	14000.00	{}	0.00	GOA	2000.00	12000.00	upi	full	12000.00	Payment: upi — Full payment	f	confirmed	2026-03-31 23:14:16.491611	6:00 PM - 8:00 PM
6	4	Phoenix Yacht	Sanjit kumar	9673244860	insidergoa@gmail.com	2026-04-03	\N	14000.00	{}	0.00	GOA	2000.00	28000.00	cash	full	28000.00	Payment: cash — Full payment	f	pending	2026-04-01 18:03:58.386707	7:00 PM - 9:00 PM
7	4	Phoenix Yacht	gdfg	435345	rtert@gmail.com	2026-04-06	\N	14000.00	{"{\\"id\\":6,\\"icon\\":\\"🎈\\",\\"name\\":\\"Ballon Decorations\\",\\"price\\":\\"1500\\",\\"description\\":\\"\\",\\"photos\\":[],\\"sortOrder\\":0}","{\\"id\\":7,\\"icon\\":\\"🎣\\",\\"name\\":\\"Fishing Rod\\",\\"price\\":\\"1000\\",\\"description\\":\\"\\",\\"photos\\":[],\\"sortOrder\\":0}","{\\"id\\":8,\\"icon\\":\\"💐\\",\\"name\\":\\"Bouquet\\",\\"price\\":\\"1500\\",\\"description\\":\\"\\",\\"photos\\":[],\\"sortOrder\\":0}","{\\"id\\":1,\\"icon\\":\\"🎥\\",\\"name\\":\\"Drone videography\\",\\"price\\":\\"5000\\",\\"description\\":\\"Reel\\",\\"photos\\":[],\\"sortOrder\\":1}","{\\"id\\":2,\\"icon\\":\\"🌺\\",\\"name\\":\\"Flower decorations\\",\\"price\\":\\"3000\\",\\"description\\":\\"Railings\\",\\"photos\\":[],\\"sortOrder\\":2}","{\\"id\\":3,\\"icon\\":\\"🍾\\",\\"name\\":\\"Champange\\",\\"price\\":\\"1000\\",\\"description\\":\\"\\",\\"photos\\":[],\\"sortOrder\\":3}","{\\"id\\":4,\\"icon\\":\\"\\",\\"name\\":\\"Birthday cake\\",\\"price\\":\\"1000\\",\\"description\\":\\"\\",\\"photos\\":[],\\"sortOrder\\":4}"}	14000.00	GOA	2000.00	26000.00	cash	part	13000.00	Payment: cash — Part payment ₹13,000	f	pending	2026-04-05 08:33:47.86486	5:00 PM - 7:00 PM
\.


--
-- Data for Name: chatbot_conversations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chatbot_conversations (id, session_id, embed_token, visitor_info, guest_count, budget, visitor_phone, created_at, updated_at) FROM stdin;
1	3a43fc3b-33ab-4c3e-a52a-b5a6582bd800	\N	\N	\N	\N	\N	2026-03-31 22:10:43.698583	2026-03-31 22:10:43.698583
2	bd6fbb45-2cdb-434b-be29-fa6870495b87	\N	\N	\N	\N	\N	2026-04-05 08:34:50.680473	2026-04-05 08:34:50.680473
3	a63a23ab-a69e-4037-8511-716770151ecc	\N	\N	\N	\N	\N	2026-04-13 18:11:47.385645	2026-04-13 18:11:47.385645
4	88ac1e62-8fd2-4cf9-9644-76f680045208	\N	\N	\N	\N	\N	2026-04-13 18:12:18.681598	2026-04-13 18:12:18.681598
5	688ccae7-a422-4d29-94e2-b14c3714a4f8	\N	\N	\N	\N	\N	2026-04-14 04:04:02.68387	2026-04-14 04:04:02.68387
6	a604f6be-c3e8-4c55-a4ba-51dd3b8a981b	\N	\N	\N	\N	\N	2026-04-14 04:04:11.765071	2026-04-14 04:04:11.765071
7	3b1a80e1-78e4-4186-834d-42d5693d6c67	\N	\N	\N	\N	\N	2026-04-14 04:29:42.379951	2026-04-14 04:29:42.379951
8	3aa8587a-0524-44a1-abac-5da577d727ae	\N	\N	\N	\N	\N	2026-04-14 04:34:01.90497	2026-04-14 04:34:01.90497
9	11bdcd93-6b46-4fc3-9f87-e7b57a53a8e2	\N	\N	\N	\N	\N	2026-04-14 04:44:36.762361	2026-04-14 04:44:36.762361
10	8e929fc2-7348-4ae0-9df4-d2b90cbb5f0c	\N	\N	\N	\N	\N	2026-04-14 04:50:52.201023	2026-04-14 04:50:52.201023
11	9b5dfc18-92f2-4a5f-88ad-0efb72a0ac90	\N	\N	\N	\N	\N	2026-04-18 19:23:34.893854	2026-04-18 19:23:34.893854
\.


--
-- Data for Name: chatbot_embed_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chatbot_embed_tokens (id, token, label, allowed_domain, is_active, created_at) FROM stdin;
\.


--
-- Data for Name: chatbot_messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chatbot_messages (id, conversation_id, role, content, created_at) FROM stdin;
1	1	user	Hello	2026-03-31 22:10:58.293908
2	1	assistant	Hi — Heena here! 👋 How can I help you today? \n\nIf you’re looking to book a yacht, just tell me the date and number of people (or your budget and the kind of experience you want) and I’ll recommend the best options. We operate from Panjim, Goa.  \n\nYou can also call/SMS Sahil at 8446205985 for quick assistance.	2026-03-31 22:11:04.523968
3	1	user	Sure which yacht is good	2026-03-31 22:12:20.316725
4	1	assistant	Great — happy to help! 😊 To pick the best yacht, it helps to know your group size, budget, date, and the kind of vibe (sunset cruise, party with music & bar, snorkeling, romantic, etc.). Meanwhile, here are some top picks across different group sizes and budgets:\n\n- Intimate (up to 8 guests)\n  - Venus — Capacity: 8 | Price: ₹12,000 | Highlights: Perfect for romantic sunset cruises and small groups; welcome drinks, music, life jackets.\n  - Prestige 36 — Capacity: 8 | Price: ₹17,000 | Highlights: High-speed option great for snorkeling, fishing and pre-wedding shoots; includes snorkeling gear.\n\n- Small groups (8–12 guests)\n  - Phoenix Yacht — Capacity: 12 | Price: ₹14,000 (sailing ₹10,000 + anchorage ₹4,000) | Highlights: 40-ft luxury, open sun deck, premium sound system, fishing equipment.\n  - Sea Ray 330 — Capacity: 10 | Price: ₹14,000 | Highlights: Sleek sporty motor yacht for day cruises and dolphin spotting	2026-03-31 22:12:35.397503
5	1	user	How to book	2026-03-31 22:12:56.746394
6	1	assistant	Awesome — booking is easy! 😊\n\nYou can either:\n- Simply DM us the yacht name here (or on our website) — that’s all we need to start the booking.  \n- Or call/SMS Sahil at 8446205985 for quick assistance.\n\nTo complete the booking, please share:\n- Date and preferred time\n- Number of guests\n- Yacht name (if you already have one in mind) or your budget/vibe (sunset, party, snorkeling, romantic, etc.)\n- Pickup location (we operate from Panjim, Goa) and any special requests\n\nIf you’d like, tell me your date and group size now and I’ll recommend the best yachts and options for you. Shall we proceed? 🚤	2026-03-31 22:13:08.208889
7	1	user	Send me this weeks date picker	2026-03-31 22:13:52.098767
8	1	assistant	I don’t have an interactive date-picker in chat, sorry — but I can make this quick and easy. 😊\n\nWould you like to:\n- Tell me which date(s) this week you’re considering (just type them), and I’ll check suitable yachts for your group — or  \n- I can connect you with our bookings team for an immediate date-picker and live availability. You can call/SMS Sahil at 8446205985 (Sales).\n\nIf you want me to check options right away, please share:\n- Preferred date and time\n- Number of guests\n- Any vibe (sunset, party, snorkeling, romantic) or budget\n\nOnce I have that, I’ll recommend the best yachts and next steps to lock the booking. 🚤	2026-03-31 22:14:00.302415
9	1	user	2 nd apri	2026-03-31 22:14:25.001832
10	1	assistant	Perfect — I’ve noted 2nd April. 🎉\n\nA couple quick things so I can suggest the best options and help with booking:\n- How many guests will you have?\n- Preferred time (morning/day/sunset)?\n- Vibe — party, romantic/sunset, snorkeling/fishing, or corporate?\n- Pickup: do you want Panjim (our usual base)?\n\nWhile I can’t confirm live availability here, tell me the details above and I’ll recommend the best yachts for your group. Here are ready suggestions by group size to help you decide:\n\n- Up to 8 guests\n  - Venus — Capacity: 8 | Price: ₹12,000 | Highlights: Ideal for romantic sunset cruises and intimate groups.\n  - Prestige 36 — Capacity: 8 | Price: ₹17,000 | Highlights: High-speed option great for snorkeling, fishing and shoots; includes snorkeling gear.\n\n-	2026-03-31 22:14:37.722095
11	2	user	looking for yacht	2026-04-05 09:24:24.561303
12	2	assistant	Hi — I’m Heena 👋 Great to hear you’re looking for a yacht! I can help you find the perfect one. Could you share a few quick details?\n\n- Date (or flexible dates?)  \n- Number of people in your group  \n- Any budget range?  \n- Preferred time: day cruise / sunset cruise / overnight?  \n- Occasion (party, romantic, fishing, photoshoot, corporate)?  \n- Pick-up point (Panjim is our usual location)?\n\nOnce I have those, I’ll recommend the best yachts with prices and highlights. If you’d rather chat now, you can call/SMS Sahil at 8446205985 or visit www.goayachtworld.com. To book directly, simply DM me the yacht name you choose.	2026-04-05 09:24:34.322296
13	3	user	what is the price for phoenix yacht?	2026-04-13 18:11:58.235276
14	3	assistant	Great choice — Phoenix Yacht is priced at ₹14,000 (originally ₹20,000) for a private trip. \n\nQuick details:\n- Capacity: 12 people  \n- Vessel: 40-foot luxury yacht with open sun deck and premium sound system — perfect for sunset cruises and intimate gatherings  \n- Price breakdown: Sailing mode ₹10,000 + Anchorage mode ₹4,000  \n- Inclusions: Welcome Drinks, Life Jackets, Crew on Board, Music System, Ice Cubes, Water Bottles, Captain & Crew, First Aid Kit, Fishing Equipment\n\nWould you like to book it? If yes, please tell me the date and number of guests — or you can call our sales team at 8446205985 (Sahil) and I’ll help coordinate everything. 🚤	2026-04-13 18:12:14.565632
15	4	user	want to o=book yacht	2026-04-13 18:12:31.826225
16	4	assistant	Awesome — I'd love to help you book a yacht! 😊\n\nQuick details I need to find the perfect match:\n- Date of your trip\n- Number of guests\n- Preferred time (day cruise / sunset / night)\n- Duration (2 hrs / 3 hrs / half-day / full-day)\n- Any must-haves (AC cabin, private cabin, fishing, party vibes, budget)\n\nYou can simply DM me the yacht name if you already know which one you want to book — or share the details above and I’ll recommend the best yachts for your group and budget. We operate from Panjim, Goa.\n\nIf you prefer to speak to our sales team directly, you can call/SMS/WhatsApp Sahil at 8446205985. Would you like me to suggest options now?	2026-04-13 18:12:52.722596
17	4	user	Yes	2026-04-13 18:13:20.945428
18	4	assistant	Fantastic — I’ve put together a few popular picks across group sizes and budgets so you can choose what fits best. Tell me which one you like, or share your date, number of guests, time (day / sunset / night), duration, and any must-haves (AC cabin, fishing, party vibes, etc.) and I’ll finalize options and next steps. 🚤\n\nSuggested yachts:\n\n- Phoenix Yacht — Capacity: 12 | Price: ₹14,000  \n  Key highlights: 40-ft luxury, open sun deck, premium sound system, great for sunset cruises and intimate gatherings.\n\n- Ciao Bella — Capacity: 15 | Price: ₹25,000  \n  Key highlights: Serene cruise experience, AC cabin, complimentary breakfast — good for relaxed small events.\n\n- Prestige 36 — Capacity: 8 | Price: ₹17,000  \n  Key highlights: High-speed, deep-sea capable, ideal for snorkeling, fishing or pre-wedding shoots.\n\n- Amzonite — Capacity: 20 | Price: ₹20,000  \n  Key highlights: Spacious sun deck, AC cabin & lounge, pantry and washroom — great for larger groups wanting comfort.\n\n- Blue Diamond — Capacity: 20 | Price: ₹24,000  \n  Key highlights: 52-ft luxury, flybridge, 2 AC bedrooms, elegant saloon — premium comfort for groups.\n\n- Foxy Lady (Majesty 66) — Capacity: 25 | Price: ₹34,000  \n  Key highlights: Super-luxury, multiple cabins, flybridge,	2026-04-13 18:13:41.876435
19	6	user	Looking for birthday yacht	2026-04-14 04:04:20.051136
20	6	assistant	That sounds like a wonderful idea—happy birthday planning! 🎉 I can help you pick the perfect yacht for your celebration. A few quick questions so I can suggest the best options:\n- Date and preferred time (day / sunset / night)?  \n- Number of guests?  \n- Budget (approx)?  \n- Vibe: intimate & relaxed, party with music & bar, or full luxury experience?  \n- Any extras needed (cake, decorations, DJ, alcohol)?\n\nHere are a few great birthday-ready options across group sizes — name, capacity, price and key highlights:\n\n- Phoenix Yacht — Capacity: 12 | Price: ₹14,000  \n  Key highlights: 40-ft luxury yacht, open sun deck, premium sound system, welcome drinks & fishing equipment. Great for intimate sunset parties.\n\n- Venus — Capacity: 8 | Price: ₹12,000  \n  Key highlights: Perfect for a romantic or small-group birthday, cozy & private with music and crew on board.\n\n- Sea Eagle — Capacity: 14 | Price: ₹12,000  \n  Key highlights: Multi-deck layout, spacious open deck, bar and strong sound system — ideal for lively birthday celebrations.\n\n- Amzonite — Capacity: 20 | Price: ₹20,000  \n  Key highlights: Large sun deck, AC cabin & lounge, pantry and washroom — great for groups wanting comfort and space.\n\n- Blue Diamond — Capacity: 20 | Price: ₹24,000  \n  Key highlights: 52-ft yacht, flybridge, 2 AC bedrooms, spacious salon — a luxurious option for special milestone birthdays.\n\n- Foxy Lady (Majesty 66) — Capacity: 25 |	2026-04-14 04:04:51.858655
21	6	user	Looking for annivesary yacht	2026-04-14 04:27:10.12477
22	6	assistant	Lovely — congratulations! 🥂 I’d love to help you pick the perfect yacht for your anniversary. A couple quick questions to narrow things down:\n- Date and preferred time (day / sunset / night)?  \n- Number of guests?  \n- Budget (approx)?  \n- Vibe: romantic & intimate, luxurious, or a bigger celebration with music and dancing?  \n- Need any extras (cake, decorations, DJ, alcohol)? I can check/arrange with our team.\n\nHere are some anniversary-friendly choices across different styles — name, capacity, price, key highlights and a link to view each:\n\n- Phoenix Yacht — Capacity: 12 | Price: ₹14,000  \n  Key highlights: 40-ft luxury yacht, open sun deck, premium sound system — perfect for a romantic sunset cruise.  \n  [View Phoenix Yacht](/listing/4)\n\n- Venus — Capacity: 8 | Price: ₹12,000  \n  Key highlights: Intimate and cozy — ideal for a romantic private anniversary with lovely sea views	2026-04-14 04:27:40.327448
23	7	user	Looking to book yacht.	2026-04-14 04:29:44.721023
24	7	assistant	Hi — Heena here from Goayachtworld! 😊 Great — I’d love to help you book a yacht.\n\nCould you share a few details so I can check availability and recommend the best options?\n- Date of the trip\n- Number of guests\n- Preferred duration (2–3 hr, half-day, full-day?)\n- Any budget range or favourite yacht type (luxury, party, intimate sunset, fishing, etc.)\n- Pickup location (we operate from Panjim, Goa) and preferred start time\n- Any special requests (celebration, decorations, music, food, snorkeling, fishing)\n\nOnce you tell me that, I can suggest suitable yachts and send booking steps. If you’d prefer to speak now, you can reach our sales team (Sahil) at 8446205985 — or share your phone number and I can arrange a callback.	2026-04-14 04:30:05.723005
25	7	user	Looking to book yacht.	2026-04-14 04:32:36.07342
26	7	assistant	Hi — Heena from Goayachtworld! 😊 Could you tell me the date you’d like and the number of guests?  \nOr call our sales team (Sahil) at 8446205985 if you prefer to book by phone.	2026-04-14 04:32:48.342075
27	8	user	Location of the aycht?	2026-04-14 04:34:11.510133
28	8	assistant	Our yachts operate from Panjim, Goa (Goa, India).  \nNeed a pickup point or date so I can check availability? 😊	2026-04-14 04:34:25.61832
29	9	user	Is yacht available today?	2026-04-14 04:44:42.206042
30	9	assistant	Hi — I don’t have real-time availability here. Which yacht would you like for today, and how many guests? ☺️\n\nOr call/SMS Sales (Sahil) at 8446205985 for instant confirmation.	2026-04-14 04:44:56.342183
\.


--
-- Data for Name: chatbot_qa_pairs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chatbot_qa_pairs (id, question, answer, category, is_active, created_at, updated_at) FROM stdin;
1	Looking to book yacht.	Yes sure. Let me know date and number of people.	Inquiry	t	2026-03-31 18:17:24.185035	2026-03-31 18:17:24.185035
2	How to book a yacht	Simply dm us yacht name		t	2026-03-31 18:17:57.205556	2026-03-31 18:17:57.205556
3	Location	Panjim goa		t	2026-03-31 18:18:08.819336	2026-03-31 18:18:08.819336
\.


--
-- Data for Name: chatbot_settings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chatbot_settings (id, enabled, mobile_enabled, tablet_enabled, desktop_enabled, "position", welcome_message, bot_name, contact_phone, contact_name, accent_color, updated_at) FROM stdin;
1	t	t	t	t	bottom-right	Hi! I'm your yacht booking assistant. How can I help you today? 🛥️	Heena	8446205985	Sales - Sahil	#008cb4	2026-03-31 18:16:34.927
\.


--
-- Data for Name: coupons; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.coupons (id, code, service_name, category, discount_type, discount_value, min_pax, max_bookings, used_count, expiry_date, show_in_booking, is_active, created_at) FROM stdin;
1	GOA	\N	\N	fixed	2000.00	1	76	5	2026-04-30	t	t	2026-03-30 18:14:15.521291
\.


--
-- Data for Name: extra_chargeables; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.extra_chargeables (id, icon, name, price, description, sort_order, created_at, updated_at, photos) FROM stdin;
2	🌺	Flower decorations	3000	Railings	2	2026-03-30 05:47:36.601719	2026-03-30 05:47:36.601719	{}
3	🍾	Champange	1000		3	2026-03-30 05:47:55.93069	2026-03-30 05:47:55.93069	{}
4		Birthday cake	1000		4	2026-03-30 05:48:19.447012	2026-03-30 05:48:19.447012	{}
1	🎥	Drone videography	5000	Reel	1	2026-03-30 05:31:56.576698	2026-03-31 19:55:17.601	{}
5	📸	DSLR photography	8000		0	2026-03-31 19:56:12.067107	2026-03-31 19:56:12.067107	{}
6	🎈	Ballon Decorations	1500		0	2026-03-31 19:56:56.920945	2026-03-31 19:56:56.920945	{}
7	🎣	Fishing Rod	1000		0	2026-03-31 20:02:03.711183	2026-03-31 20:02:03.711183	{}
8	💐	Bouquet	1500		0	2026-03-31 20:03:55.000125	2026-03-31 20:03:55.000125	{}
\.


--
-- Data for Name: inquiries; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.inquiries (id, name, phone, date_of_booking, "time", number_of_people, budget, extra_note, status, lost_reason, created_at) FROM stdin;
10	Sunil yadav	9673244860	2026-04-10	\N	5	\N	🚢 Yacht: Phoenix Yacht\n💰 Grand Total: ₹12,000\n🏷️ Discount (GOA): -₹2,000\n💳 Payment: UPI · Full payment	callback	\N	2026-03-31 23:14:16.506203
\.


--
-- Data for Name: listings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.listings (id, name, description, photos, offer_price, selling_price, video_url, whatsapp_number, instagram_url, youtube_url, gallery_urls, payment_link, payment_qr_url, is_published, sort_order, created_at, updated_at, guest_capacity, reel_urls, inclusions, extra_chargeable, sailing_price, anchorage_price, hourly_enabled, hourly_price, hourly_slots, linked_extra_chargeable_ids, seo_keywords, seo_description, slot_start_time, slot_end_time, slots_online_enabled, hourly_slot_end_time, similar_yacht_ids, online_sale_start_date) FROM stdin;
5	Ciao Bella	The Ciao Bella Yacht in Goa offers a unique opportunity to experience Goa from the serene waters of the Arabian Sea. Whether you're looking to rent a yacht for a special occasion or just to escape the hustle, Ciao Bella is the perfect choice for an unparalleled maritime adventure.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Ciao-bella-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ciao-bella-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ciao-bella-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ciao-bella-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Fairline-42-Yacht-Charter-1-550x660.jpg}	28000.00	25000.00	\N	\N	\N	\N	{}	\N	\N	t	2	2026-03-30 04:39:20.923374	2026-03-30 04:39:20.923374	15	{}	{"Welcome Drinks","Complimentary Breakfast","Life Jackets","Crew on Board","AC Cabin","Music System"}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
6	Prestige 36	A high-speed luxury yacht that offers a thrilling and unforgettable experience on the high seas. With deep-sea exploration capabilities, suitability for pre-wedding shoots, fishing expeditions, sea swimming and snorkeling, this 8-guest yacht is the perfect choice for those seeking the best of Goa's waters.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Prestige-1-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Prestige-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Prestige-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Prestige-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Prestige-5-1-550x590.png}	\N	17000.00	\N	\N	\N	\N	{}	\N	\N	t	3	2026-03-30 04:39:20.930411	2026-03-30 04:39:20.930411	8	{}	{"Welcome Drinks","Life Jackets","Crew on Board","Snorkeling Gear"}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
7	Amzonite	Amzonite Yacht, a luxury yacht in Goa, can cater to groups of upto 20 passengers. This luxury yacht boasts a spacious sun deck, 1 AC Cabin, AC Lounge Seating Area, Outdoor Seating area, Pantry area, Music systems and washrooms. Perfect for discerning groups seeking unparalleled opulence.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Amzonite-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Amzonite-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Amzonite-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Amzonite-1-550x590.png}	\N	20000.00	\N	\N	\N	\N	{}	\N	\N	t	4	2026-03-30 04:39:20.935962	2026-03-30 04:39:20.935962	20	{}	{"Welcome Drinks","AC Cabin","Life Jackets","Crew on Board","Music System",Washroom}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
8	Baystar	Luxury awaits on the BayStar Cruiser, offering an intimate maritime escape on the open seas. Experience ultimate privacy in a private Cabin with toilet. Deep-sea sailing offers an adventurous odyssey with chances to spot playful dolphins in the Mandovi River.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Baystar-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Baystar-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Baystar-1-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Baystar-2-550x590.png}	\N	10000.00	\N	\N	\N	\N	{}	\N	\N	t	5	2026-03-30 04:39:20.941608	2026-03-30 04:39:20.941608	10	{}	{"Welcome Drinks","Private Cabin","Life Jackets","Crew on Board","Music System"}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
9	Blue Diamond	Blue Diamond Yacht, a luxury 52-foot yacht in Goa, can cater to groups of upto 20 passengers. Boasting a spacious sun deck, an aft deck, a flybridge, two bedrooms, an elegant saloon, and a washroom, it offers an unparalleled experience of opulence on the water.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Blue-Diamond-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Blue-Diamond-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Blue-Diamond-1-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Blue-Diamond-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Untitled-design-9-1-550x590.png}	27000.00	24000.00	\N	\N	\N	\N	{}	\N	\N	t	6	2026-03-30 04:39:20.947027	2026-03-30 04:39:20.947027	20	{}	{"Welcome Drinks","2 AC Bedrooms",Flybridge,"Life Jackets","Crew on Board","Music System",Washroom}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
10	Ferretti 460	Ferretti 460 Yacht, a luxury yacht in Goa, can cater to a group of upto 12 passengers. This luxury yacht boasts a spacious sun deck, 3 AC Cabins, Indoor AC Lounge, Outdoor Seating area, Pantry area, Music systems and washrooms. Perfect for corporate events and exclusive celebrations.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-460-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-460-6-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-460-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-460-1-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-460-3-1-550x590.png}	\N	32000.00	\N	\N	\N	\N	{}	\N	\N	t	7	2026-03-30 04:39:20.954689	2026-03-30 04:39:20.954689	12	{}	{"Welcome Drinks","3 AC Cabins","AC Lounge","Life Jackets","Crew on Board","Music System",Pantry,Washroom}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
11	Ferretti 550	Ferretti 550, one of the most prestigious luxury yachts in Goa, can cater to a group of upto 15 passengers. With a spacious sun deck, a private Cabin, Indoor AC Lounge, Outdoor Seating, Pantry and Music systems, this is the ultimate luxury experience on the Arabian Sea.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-550-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-550-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-550-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-550-1-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Ferretti-550-5-1-550x590.png}	40000.00	35000.00	\N	\N	\N	\N	{}	\N	\N	t	8	2026-03-30 04:39:20.959826	2026-03-30 04:39:20.959826	15	{}	{"Welcome Drinks","AC Cabin","AC Lounge","Life Jackets","Crew on Board","Music System",Pantry,Washroom}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
12	Foxy Lady (Majesty 66)	Goa's super luxury Majesty 66 Yacht. With a capacity of 25 guests, this premium yacht is the perfect vessel for your next coastal adventure. With spacious interiors, modern amenities, and a smooth sailing experience, this private yacht promises an unforgettable journey along the scenic Goan coastline.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Foxy-Lady-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Foxy-Lady-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Foxy-Lady-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Foxy-Lady-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Foxy-Lady-1-1-550x590.png}	38000.00	34000.00	\N	\N	\N	\N	{}	\N	\N	t	9	2026-03-30 04:39:20.965512	2026-03-30 04:39:20.965512	25	{}	{"Welcome Drinks","Multiple Cabins","AC Lounge",Flybridge,"Life Jackets","Crew on Board","Music System","Bar Area",Washroom}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
13	Ahilo	Introducing the Luxurious 46 ft Yacht AHILO in Goa. Featuring a private AC bedroom, a stylish salon with a bar, and an expansive upper open deck offering stunning panoramic views. The spacious front bow provides an ideal spot for relaxation, while the back boasts a seating area ideal for entertainment.	{https://goaboatrentals.com/wp-content/uploads/2024/08/Ahilo-Yacht-in-Goa-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/08/Ahilo-Yacht-in-Goa-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/08/Ahilo-Yacht-in-Goa-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/08/Ahilo-Yacht-in-Goa-4-550x590.png}	\N	29000.00	\N	\N	\N	\N	{}	\N	\N	t	10	2026-03-30 04:39:20.970963	2026-03-30 04:39:20.970963	30	{}	{"Welcome Drinks","Private AC Bedroom","Salon with Bar","Open Deck","Life Jackets","Crew on Board","Music System"}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
14	Desire	Desire Yacht, a premium yacht in Goa, can cater upto 10 passengers. This premium yacht boasts a spacious sun deck, 1 Cabin, Seating Area, Outdoor Seating area, Music systems and washrooms. Perfect for intimate groups seeking an unparalleled experience of opulence and comfort on the water.	{https://goaboatrentals.com/wp-content/uploads/2024/11/Desire-1-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Desire-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Desire-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/WhatsApp-Image-2025-01-02-at-6.21.10-PM-1-550x660.jpeg}	\N	11000.00	\N	\N	\N	\N	{}	\N	\N	t	11	2026-03-30 04:39:20.974763	2026-03-30 04:39:20.974763	10	{}	{"Welcome Drinks","1 Cabin","Life Jackets","Crew on Board","Music System",Washroom}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
16	Venus	Experience ultimate luxury on the Venus Yacht in Goa, designed for 8 guests. Featuring premium amenities and stunning Arabian Sea views, Venus is perfect for intimate gatherings, romantic sunset cruises and small group celebrations.	{https://goaboatrentals.com/wp-content/uploads/2024/11/Venus-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Venus-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Venus-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Venus-1-550x590.png}	\N	12000.00	\N	\N	\N	\N	{}	\N	\N	t	13	2026-03-30 04:39:20.983557	2026-03-30 04:41:40.541	8	{}	{"Welcome Drinks","Life Jackets","Crew on Board","Music System"}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
15	Sea Ray 330	Sea Ray 330 Yacht in Goa offers a luxurious escape for up to 10 guests. A sleek and sporty motor yacht perfect for day cruises, dolphin spotting, and coastal exploration along Goa's beautiful shores.	{https://goaboatrentals.com/wp-content/uploads/2024/11/Sea-ray-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Sea-ray-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Sea-ray-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Sea-ray-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/11/Sea-ray-1-550x590.png}	\N	14000.00	\N	\N	\N	\N	{}	\N	\N	t	12	2026-03-30 04:39:20.979583	2026-03-30 04:41:40.517	10	{}	{"Welcome Drinks","Life Jackets","Crew on Board","Music System"}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
17	Nauka Yacht	Sail through the serene waters of Goa aboard the Nauka Yacht, a luxury vessel perfect for up to 10 passengers. Experience the stunning Goan coastline in style with premium on-board facilities and experienced crew.	{https://goaboatrentals.com/wp-content/uploads/2024/12/Nauka-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/12/Nauka-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/12/Nauka-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/12/Nauka-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/12/Nauka-1-550x590.png}	\N	21000.00	\N	\N	\N	\N	{}	\N	\N	t	14	2026-03-30 04:39:20.987012	2026-03-30 04:41:40.546	10	{}	{"Welcome Drinks","AC Lounge","Life Jackets","Crew on Board","Music System"}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
18	Sea Eagle	Sea Eagle is a popular multi-deck yacht in Goa perfect for large groups seeking a fun-filled day cruise. With multiple seating decks, a spacious open deck, sound system and bar, it's the ultimate yacht for celebrations on the Mandovi River.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Sea-Eagle-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Sea-Eagle-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Sea-Eagle-5-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Sea-Eagle-3-550x590.png}	\N	12000.00	\N	\N	\N	\N	{}	\N	\N	t	15	2026-03-30 04:41:40.553136	2026-03-30 04:41:40.553136	14	{}	{"Welcome Drinks",Multi-deck,"Life Jackets","Crew on Board","Music System",Bar}	{}	\N	\N	f	\N	{}	{}	{}	\N	\N	\N	f	\N	{}	\N
4	Phoenix Yacht	Phoenix Yacht is a luxurious 40-foot vessel perfect for private cruises, sunset trips and intimate gatherings along the stunning Goan coastline. Featuring an open sun deck, premium sound system, and spectacular Arabian Sea views.	{https://goaboatrentals.com/wp-content/uploads/2024/06/Phoenix-1-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Phoenix-2-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Phoenix-4-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Phoenix-3-550x590.png,https://goaboatrentals.com/wp-content/uploads/2024/06/Phoenix-9-550x590.png}	20000.00	14000.00	\N	\N	\N	\N	{}	\N	\N	t	1	2026-03-30 04:39:20.885998	2026-03-31 22:59:41.075	12	{}	{"Welcome Drinks","Life Jackets","Crew on Board","Music System","Ice Cubes","Water Bottles","Captain & Crew","First Aid Kit","Fishing Equipment"}	{}	10000.00	4000.00	t	\N	{"10:00 AM - 11:00 AM","11:00 AM - 12:00 PM"}	{}	{}	\N	06:00	03:00	t	15:00	{}	\N
\.


--
-- Data for Name: otp_codes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.otp_codes (id, email, code, expires_at, used, created_at) FROM stdin;
2	sunil09623@gmail.com	113243	2026-03-31 23:28:31.176	t	2026-03-31 23:18:31.267004
3	sunil09623@gmail.com	824484	2026-03-31 23:29:03.038	t	2026-03-31 23:19:03.042546
4	sunil09623@gmail.com	611838	2026-03-31 23:29:38.477	t	2026-03-31 23:19:38.516841
1	insidergoa@gmail.com	404069	2026-03-31 22:05:34.17	t	2026-03-31 21:55:34.173781
5	insidergoa@gmail.com	455941	2026-04-01 18:14:01.39	t	2026-04-01 18:04:01.398326
\.


--
-- Data for Name: packages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.packages (id, name, description, price, included_items, is_active, sort_order, created_at, updated_at, icon) FROM stdin;
3	Basic Birthday Celebration 		2000.00	{"🎈 Ballon Decorations","Birthday cake"}	t	0	2026-03-31 19:57:46.367057	2026-03-31 19:57:46.367057	
4	Birthday Celebration - B	Bb	3000.00	{"🎈 Ballon Decorations","🍾 Champange","Birthday cake"}	t	0	2026-03-31 19:59:02.648425	2026-03-31 19:59:02.648425	
5	Anniversary Celebration 		10000.00	{"📸 DSLR photography","🌺 Flower decorations","🍾 Champange","Birthday cake"}	t	0	2026-03-31 19:59:24.889915	2026-03-31 19:59:24.889915	
6	Gold Package 		16000.00	{"📸 DSLR photography","🎈 Ballon Decorations","🎥 Drone videography","🌺 Flower decorations","🍾 Champange","Birthday cake"}	t	0	2026-03-31 19:59:46.090611	2026-03-31 19:59:46.090611	
\.


--
-- Data for Name: payment_settings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payment_settings (id, online_payment_enabled, upi_enabled, card_enabled, cash_enabled, part_payment_enabled, part_payment_type, part_payment_value, inquiry_whatsapp, smtp_enabled, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from, booking_phone_1, booking_phone_2, admin_failed_attempts, admin_locked_at, admin_unlock_token, admin_password, time_slots, similar_capacity_tolerance, similar_price_tolerance, hero_video_url, banner_images, banner_slide_duration) FROM stdin;
1	f	f	f	t	t	percent	50.00	8446205985	t	smtp.gmail.com	\N	Goayachtworld@gmail.com	bpvr ezro avzn krok	Goayachtworld@gmail.com	8446205985	8446275985	0	\N	\N	\N	\N	2	5000	https://www.youtube.com/watch?v=FpYzkzYtliU	\N	4
\.


--
-- Data for Name: seo_settings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.seo_settings (id, site_title, site_description, site_keywords, og_image, updated_at, instagram_url, facebook_url, youtube_url) FROM stdin;
1	GYW Catalogues | Goa Yacht World	Book luxury yachts and cruise experiences in Goa. Explore our fleet of premium yachts for private charters, sunset cruises, and special occasions.	{}	\N	2026-04-26 18:56:18.964	https://www.instagram.com/goayachtworld/	https://www.facebook.com/goayachtworld/	https://www.youtube.com/goayachtworld/
\.


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_sessions (id, user_id, token, expires_at, created_at) FROM stdin;
1	1	fe046d484af1840472f89ef1683854ef1a4b9e34d6fd897e93eba3f9cb01d169	2026-04-30 21:55:50.122	2026-03-31 21:55:50.123201
2	2	d030f6285fc0c9adcad03e7ee3c7ea1ec7df9dc1eb370b5029aa6eefcf6a6530	2026-04-30 23:19:47.385	2026-03-31 23:19:47.386242
3	1	53be1e1e15f5a7ae7e4c607b1d7801ffcfd5d2c8a88a974fd735c51d1a23a62e	2026-05-01 18:04:48.034	2026-04-01 18:04:48.035107
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, email, name, phone, created_at) FROM stdin;
2	sunil09623@gmail.com	Sunil yadav	9673244860	2026-03-31 23:19:47.372383
1	insidergoa@gmail.com	Sanjit kumar	9673244860	2026-03-31 21:55:50.120086
\.


--
-- Name: blocked_slots_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.blocked_slots_id_seq', 1, false);


--
-- Name: bookings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.bookings_id_seq', 7, true);


--
-- Name: chatbot_conversations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chatbot_conversations_id_seq', 11, true);


--
-- Name: chatbot_embed_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chatbot_embed_tokens_id_seq', 1, false);


--
-- Name: chatbot_messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chatbot_messages_id_seq', 30, true);


--
-- Name: chatbot_qa_pairs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chatbot_qa_pairs_id_seq', 3, true);


--
-- Name: chatbot_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chatbot_settings_id_seq', 1, true);


--
-- Name: coupons_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.coupons_id_seq', 1, true);


--
-- Name: extra_chargeables_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.extra_chargeables_id_seq', 8, true);


--
-- Name: inquiries_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.inquiries_id_seq', 10, true);


--
-- Name: listings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.listings_id_seq', 18, true);


--
-- Name: otp_codes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.otp_codes_id_seq', 5, true);


--
-- Name: packages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.packages_id_seq', 6, true);


--
-- Name: payment_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.payment_settings_id_seq', 1, true);


--
-- Name: seo_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.seo_settings_id_seq', 1, true);


--
-- Name: user_sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.user_sessions_id_seq', 3, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 2, true);


--
-- Name: blocked_slots blocked_slots_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blocked_slots
    ADD CONSTRAINT blocked_slots_pkey PRIMARY KEY (id);


--
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (id);


--
-- Name: chatbot_conversations chatbot_conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_conversations
    ADD CONSTRAINT chatbot_conversations_pkey PRIMARY KEY (id);


--
-- Name: chatbot_conversations chatbot_conversations_session_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_conversations
    ADD CONSTRAINT chatbot_conversations_session_id_unique UNIQUE (session_id);


--
-- Name: chatbot_embed_tokens chatbot_embed_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_embed_tokens
    ADD CONSTRAINT chatbot_embed_tokens_pkey PRIMARY KEY (id);


--
-- Name: chatbot_embed_tokens chatbot_embed_tokens_token_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_embed_tokens
    ADD CONSTRAINT chatbot_embed_tokens_token_unique UNIQUE (token);


--
-- Name: chatbot_messages chatbot_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_messages
    ADD CONSTRAINT chatbot_messages_pkey PRIMARY KEY (id);


--
-- Name: chatbot_qa_pairs chatbot_qa_pairs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_qa_pairs
    ADD CONSTRAINT chatbot_qa_pairs_pkey PRIMARY KEY (id);


--
-- Name: chatbot_settings chatbot_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_settings
    ADD CONSTRAINT chatbot_settings_pkey PRIMARY KEY (id);


--
-- Name: coupons coupons_code_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_code_unique UNIQUE (code);


--
-- Name: coupons coupons_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_pkey PRIMARY KEY (id);


--
-- Name: extra_chargeables extra_chargeables_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.extra_chargeables
    ADD CONSTRAINT extra_chargeables_pkey PRIMARY KEY (id);


--
-- Name: inquiries inquiries_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inquiries
    ADD CONSTRAINT inquiries_pkey PRIMARY KEY (id);


--
-- Name: listings listings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_pkey PRIMARY KEY (id);


--
-- Name: otp_codes otp_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.otp_codes
    ADD CONSTRAINT otp_codes_pkey PRIMARY KEY (id);


--
-- Name: packages packages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_pkey PRIMARY KEY (id);


--
-- Name: payment_settings payment_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_settings
    ADD CONSTRAINT payment_settings_pkey PRIMARY KEY (id);


--
-- Name: seo_settings seo_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.seo_settings
    ADD CONSTRAINT seo_settings_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_token_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_token_unique UNIQUE (token);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: chatbot_messages chatbot_messages_conversation_id_chatbot_conversations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_messages
    ADD CONSTRAINT chatbot_messages_conversation_id_chatbot_conversations_id_fk FOREIGN KEY (conversation_id) REFERENCES public.chatbot_conversations(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict GBzJClnhKEaYs2zzn7d7cHMfzJCOaw9Wq2XivhZZvfdHyPboxiZjqt7KDSwgXEe

