--
-- PostgreSQL database dump
--

\restrict PjCmWocXNlGkvam22c5jQcmrQ9ZsSAcYwusaBdcrQNtI6YDVI8tdXNgjiQSMIYq

-- Dumped from database version 16.12 (6d3029c)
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

--
-- Name: account_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.account_type AS ENUM (
    'individual',
    'band',
    'manager'
);


--
-- Name: dev_log_category; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.dev_log_category AS ENUM (
    'feature',
    'bugfix',
    'improvement',
    'performance',
    'ui',
    'api',
    'database',
    'security',
    'other'
);


--
-- Name: dev_log_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.dev_log_status AS ENUM (
    'draft',
    'published',
    'archived'
);


--
-- Name: expense_category; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.expense_category AS ENUM (
    'travel',
    'equipment',
    'lodging',
    'food',
    'marketing',
    'transportation',
    'merchandise',
    'other'
);


--
-- Name: filing_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.filing_status AS ENUM (
    'single',
    'married_joint',
    'married_separate',
    'head_of_household'
);


--
-- Name: gig_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.gig_status AS ENUM (
    'enquiry',
    'offer_made',
    'offer_accepted',
    'pending_confirmation',
    'pending_members',
    'awaiting_confirmation',
    'confirmed',
    'cancelled'
);


--
-- Name: invitation_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.invitation_status AS ENUM (
    'pending',
    'accepted',
    'declined'
);


--
-- Name: invoice_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.invoice_status AS ENUM (
    'draft',
    'sent',
    'paid',
    'overdue',
    'cancelled',
    'merged'
);


--
-- Name: message_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.message_status AS ENUM (
    'sent',
    'delivered',
    'read'
);


--
-- Name: payment_method_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_method_type AS ENUM (
    'uk_bank',
    'iban',
    'paypal'
);


--
-- Name: payment_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_status AS ENUM (
    'not_paid',
    'deposit_paid',
    'fully_paid'
);


--
-- Name: permission_level; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.permission_level AS ENUM (
    'view',
    'edit',
    'admin'
);


--
-- Name: subscription_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.subscription_status AS ENUM (
    'free_trial',
    'active',
    'past_due',
    'cancelled'
);


--
-- Name: subscription_tier; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.subscription_tier AS ENUM (
    'free',
    'pro',
    'manager'
);


--
-- Name: task_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.task_status AS ENUM (
    'pending',
    'in_progress',
    'completed',
    'cancelled'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activities (
    id integer NOT NULL,
    user_id integer NOT NULL,
    action text NOT NULL,
    entity_type text,
    entity_id integer,
    details text,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: activities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.activities_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: activities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.activities_id_seq OWNED BY public.activities.id;


--
-- Name: documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.documents (
    id integer NOT NULL,
    user_id integer NOT NULL,
    manager_id integer,
    title text NOT NULL,
    description text,
    file_name text NOT NULL,
    file_type text NOT NULL,
    file_size integer NOT NULL,
    file_path text NOT NULL,
    category text DEFAULT 'general'::text,
    is_shared boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: documents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.documents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.documents_id_seq OWNED BY public.documents.id;


--
-- Name: expenses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.expenses (
    id integer NOT NULL,
    user_id integer NOT NULL,
    gig_id integer,
    title text NOT NULL,
    amount numeric NOT NULL,
    date date NOT NULL,
    category public.expense_category DEFAULT 'other'::public.expense_category,
    receipt text,
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    tax_deductible boolean DEFAULT true,
    confidence_score numeric
);


--
-- Name: expenses_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.expenses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: expenses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.expenses_id_seq OWNED BY public.expenses.id;


--
-- Name: gig_gear; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gig_gear (
    id integer NOT NULL,
    gig_id integer NOT NULL,
    item text NOT NULL,
    category text NOT NULL,
    status text DEFAULT 'needed'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: gig_gear_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gig_gear_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gig_gear_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gig_gear_id_seq OWNED BY public.gig_gear.id;


--
-- Name: gig_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gig_members (
    id integer NOT NULL,
    gig_id integer NOT NULL,
    name text NOT NULL,
    role text NOT NULL,
    contact text,
    status text DEFAULT 'confirmed'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: gig_members_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gig_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gig_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gig_members_id_seq OWNED BY public.gig_members.id;


--
-- Name: gig_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gig_messages (
    id integer NOT NULL,
    gig_id integer NOT NULL,
    message text NOT NULL,
    sender text NOT NULL,
    message_type text DEFAULT 'note'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: gig_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gig_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gig_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gig_messages_id_seq OWNED BY public.gig_messages.id;


--
-- Name: gig_playlist; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gig_playlist (
    id integer NOT NULL,
    gig_id integer NOT NULL,
    song text NOT NULL,
    artist text,
    duration text,
    order_index integer NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    key text,
    tags text[],
    reference_links text
);


--
-- Name: gig_playlist_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gig_playlist_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gig_playlist_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gig_playlist_id_seq OWNED BY public.gig_playlist.id;


--
-- Name: gig_services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gig_services (
    id integer NOT NULL,
    gig_id integer NOT NULL,
    service_id integer NOT NULL,
    custom_rate numeric,
    quantity numeric DEFAULT 1,
    notes text,
    include_in_invoice boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: gig_services_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gig_services_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gig_services_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gig_services_id_seq OWNED BY public.gig_services.id;


--
-- Name: gigs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gigs (
    id integer NOT NULL,
    user_id integer NOT NULL,
    title text NOT NULL,
    venue_name text NOT NULL,
    venue_address text,
    city text,
    country text,
    date date NOT NULL,
    "time" text,
    amount numeric,
    payment_status public.payment_status DEFAULT 'not_paid'::public.payment_status,
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    invoice text,
    end_time text,
    status public.gig_status DEFAULT 'enquiry'::public.gig_status,
    referral_source text,
    location_id integer,
    what3words text,
    parking text,
    load_in text,
    venue_contact text,
    venue_phone text,
    venue_email text,
    latitude numeric,
    longitude numeric,
    end_date date,
    location_notes text,
    setlist_notes text
);


--
-- Name: gigs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gigs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gigs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gigs_id_seq OWNED BY public.gigs.id;


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    id integer NOT NULL,
    user_id integer NOT NULL,
    gig_id integer,
    invoice_number text NOT NULL,
    client_name text NOT NULL,
    client_email text,
    client_address text,
    client_phone text,
    issue_date date NOT NULL,
    due_date date NOT NULL,
    amount numeric NOT NULL,
    tax_amount numeric DEFAULT '0'::numeric,
    total_amount numeric NOT NULL,
    payment_terms text DEFAULT 'Net 30'::character varying,
    notes text,
    status public.invoice_status DEFAULT 'draft'::public.invoice_status,
    sent_date timestamp without time zone,
    paid_date timestamp without time zone,
    pdf_path text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    payment_method_id integer,
    payment_token text,
    stripe_payment_intent_id text,
    stripe_checkout_session_id text,
    paid_via_stripe boolean DEFAULT false,
    merged_into_invoice_id integer,
    merged_from_invoice_ids text
);


--
-- Name: invoices_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.invoices_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: invoices_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.invoices_id_seq OWNED BY public.invoices.id;


--
-- Name: locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.locations (
    id integer NOT NULL,
    user_id integer NOT NULL,
    venue_name text NOT NULL,
    venue_address text,
    city text,
    country text,
    what3words text,
    parking text,
    load_in text,
    notes text,
    venue_contact text,
    venue_phone text,
    venue_email text,
    latitude numeric,
    longitude numeric,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: locations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.locations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: locations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.locations_id_seq OWNED BY public.locations.id;


--
-- Name: manager_artists; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.manager_artists (
    id integer NOT NULL,
    manager_id integer NOT NULL,
    artist_id integer,
    permissions public.permission_level DEFAULT 'edit'::public.permission_level,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    invited_email text NOT NULL,
    invitation_status public.invitation_status DEFAULT 'pending'::public.invitation_status,
    invitation_token text,
    commission_rate numeric DEFAULT '15'::numeric,
    invited_at timestamp without time zone DEFAULT now(),
    accepted_at timestamp without time zone,
    is_manual_entry boolean DEFAULT false,
    manual_artist_name text,
    manual_artist_genre text,
    manual_artist_notes text
);


--
-- Name: manager_artists_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.manager_artists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: manager_artists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.manager_artists_id_seq OWNED BY public.manager_artists.id;


--
-- Name: messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.messages (
    id integer NOT NULL,
    sender_id integer NOT NULL,
    receiver_id integer NOT NULL,
    content text NOT NULL,
    status public.message_status DEFAULT 'sent'::public.message_status,
    read_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.messages_id_seq OWNED BY public.messages.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    user_id integer NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    type text NOT NULL,
    is_read boolean DEFAULT false,
    action_url text,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: payment_methods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_methods (
    id integer NOT NULL,
    user_id integer NOT NULL,
    type public.payment_method_type NOT NULL,
    label text NOT NULL,
    is_default boolean DEFAULT false,
    account_name text,
    sort_code text,
    account_number text,
    iban text,
    bic text,
    paypal_email text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: payment_methods_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payment_methods_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_methods_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payment_methods_id_seq OWNED BY public.payment_methods.id;


--
-- Name: services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.services (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name text NOT NULL,
    description text,
    default_rate numeric,
    rate_type text DEFAULT 'per_hour'::text,
    category text DEFAULT 'performance'::text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: services_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.services_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: services_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.services_id_seq OWNED BY public.services.id;


--
-- Name: session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session (
    sid character varying NOT NULL,
    sess json NOT NULL,
    expire timestamp(6) without time zone NOT NULL
);


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tasks (
    id integer NOT NULL,
    manager_id integer NOT NULL,
    artist_id integer NOT NULL,
    title text NOT NULL,
    description text,
    status public.task_status DEFAULT 'pending'::public.task_status,
    priority text DEFAULT 'medium'::text,
    due_date date,
    assigned_to text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tasks_id_seq OWNED BY public.tasks.id;


--
-- Name: tax_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tax_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    filing_status public.filing_status DEFAULT 'single'::public.filing_status,
    state text,
    estimated_tax_rate numeric DEFAULT 0.25,
    quarterly_estimate_due boolean DEFAULT true,
    last_year_income numeric,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: tax_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tax_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tax_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tax_profiles_id_seq OWNED BY public.tax_profiles.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    username text NOT NULL,
    password text NOT NULL,
    email text NOT NULL,
    full_name text,
    profile_image text,
    stripe_customer_id text,
    stripe_subscription_id text,
    subscription_status public.subscription_status DEFAULT 'free_trial'::public.subscription_status,
    subscription_end_date date,
    created_at timestamp without time zone DEFAULT now(),
    phone text,
    bio text,
    genre text,
    website text,
    account_type public.account_type DEFAULT 'individual'::public.account_type,
    tax_id text,
    payment_email text,
    address text,
    city text,
    state text,
    zip text,
    country text,
    notification_preferences text,
    google_calendar_tokens text,
    google_calendar_connected boolean DEFAULT false,
    google_calendar_sync_enabled boolean DEFAULT false,
    subscription_tier public.subscription_tier DEFAULT 'free'::public.subscription_tier,
    google_id text,
    deletion_scheduled_at timestamp without time zone
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: waitlist; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.waitlist (
    id integer NOT NULL,
    email character varying(255) NOT NULL,
    role character varying(50) NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    source character varying(50) DEFAULT 'landing_page'::character varying
);


--
-- Name: waitlist_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.waitlist_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: waitlist_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.waitlist_id_seq OWNED BY public.waitlist.id;


--
-- Name: activities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities ALTER COLUMN id SET DEFAULT nextval('public.activities_id_seq'::regclass);


--
-- Name: documents id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents ALTER COLUMN id SET DEFAULT nextval('public.documents_id_seq'::regclass);


--
-- Name: expenses id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses ALTER COLUMN id SET DEFAULT nextval('public.expenses_id_seq'::regclass);


--
-- Name: gig_gear id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_gear ALTER COLUMN id SET DEFAULT nextval('public.gig_gear_id_seq'::regclass);


--
-- Name: gig_members id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_members ALTER COLUMN id SET DEFAULT nextval('public.gig_members_id_seq'::regclass);


--
-- Name: gig_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_messages ALTER COLUMN id SET DEFAULT nextval('public.gig_messages_id_seq'::regclass);


--
-- Name: gig_playlist id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_playlist ALTER COLUMN id SET DEFAULT nextval('public.gig_playlist_id_seq'::regclass);


--
-- Name: gig_services id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_services ALTER COLUMN id SET DEFAULT nextval('public.gig_services_id_seq'::regclass);


--
-- Name: gigs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gigs ALTER COLUMN id SET DEFAULT nextval('public.gigs_id_seq'::regclass);


--
-- Name: invoices id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices ALTER COLUMN id SET DEFAULT nextval('public.invoices_id_seq'::regclass);


--
-- Name: locations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations ALTER COLUMN id SET DEFAULT nextval('public.locations_id_seq'::regclass);


--
-- Name: manager_artists id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.manager_artists ALTER COLUMN id SET DEFAULT nextval('public.manager_artists_id_seq'::regclass);


--
-- Name: messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages ALTER COLUMN id SET DEFAULT nextval('public.messages_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: payment_methods id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_methods ALTER COLUMN id SET DEFAULT nextval('public.payment_methods_id_seq'::regclass);


--
-- Name: services id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services ALTER COLUMN id SET DEFAULT nextval('public.services_id_seq'::regclass);


--
-- Name: tasks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks ALTER COLUMN id SET DEFAULT nextval('public.tasks_id_seq'::regclass);


--
-- Name: tax_profiles id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_profiles ALTER COLUMN id SET DEFAULT nextval('public.tax_profiles_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: waitlist id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waitlist ALTER COLUMN id SET DEFAULT nextval('public.waitlist_id_seq'::regclass);


--
-- Data for Name: activities; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.activities (id, user_id, action, entity_type, entity_id, details, created_at) FROM stdin;
946	50	logged_in	user	50	Logged in via Google	2026-03-13 18:16:51.556638
947	50	logged_in	user	50	Logged in via Google	2026-03-14 14:38:41.080189
948	50	logged_in	user	50	Logged in via Google	2026-03-14 14:40:12.736231
949	50	created	gig	132	Created gig: Wedding Performance	2026-03-14 14:45:44.330343
950	51	registered	user	51	Welcome to JamJar!	2026-03-16 12:18:17.438609
951	51	logged_in	user	51	Logged in successfully	2026-03-16 12:18:33.339405
952	51	logged_in	user	51	Logged in successfully	2026-03-16 12:18:47.270338
953	51	logged_in	user	51	Logged in successfully	2026-03-16 12:23:06.576137
954	51	logged_in	user	51	Logged in successfully	2026-03-16 12:26:06.078613
955	51	logged_in	user	51	Logged in successfully	2026-03-16 12:28:57.736664
956	51	logged_out	user	51	Logged out successfully	2026-03-16 12:39:03.617648
957	51	logged_in	user	51	Logged in successfully	2026-03-16 12:39:12.159842
958	51	created	gig	133	Created gig: Corporate Event Performance	2026-03-16 13:12:20.447513
959	51	created	expense	54	Added expense: Uber to Corp Gig ($25)	2026-03-16 13:21:14.534812
960	51	logged_in	user	51	Logged in successfully	2026-03-16 13:30:45.09554
961	51	logged_in	user	51	Logged in successfully	2026-03-16 13:34:34.74214
962	51	logged_in	user	51	Logged in successfully	2026-03-16 14:04:25.295543
963	52	registered	user	52	Welcome to JamJar!	2026-03-16 14:05:53.891921
964	51	created	invoice	61	Created invoice INV-2026-0001 for Wembley Stadium	2026-03-16 14:05:57.467161
\.


--
-- Data for Name: documents; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.documents (id, user_id, manager_id, title, description, file_name, file_type, file_size, file_path, category, is_shared, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: expenses; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.expenses (id, user_id, gig_id, title, amount, date, category, receipt, notes, created_at, tax_deductible, confidence_score) FROM stdin;
54	51	\N	Uber to Corp Gig	25	2026-03-16	travel	\N	\N	2026-03-16 13:21:14.434989	t	\N
\.


--
-- Data for Name: gig_gear; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gig_gear (id, gig_id, item, category, status, notes, created_at) FROM stdin;
\.


--
-- Data for Name: gig_members; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gig_members (id, gig_id, name, role, contact, status, notes, created_at) FROM stdin;
\.


--
-- Data for Name: gig_messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gig_messages (id, gig_id, message, sender, message_type, created_at) FROM stdin;
\.


--
-- Data for Name: gig_playlist; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gig_playlist (id, gig_id, song, artist, duration, order_index, notes, created_at, key, tags, reference_links) FROM stdin;
\.


--
-- Data for Name: gig_services; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gig_services (id, gig_id, service_id, custom_rate, quantity, notes, include_in_invoice, created_at) FROM stdin;
\.


--
-- Data for Name: gigs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gigs (id, user_id, title, venue_name, venue_address, city, country, date, "time", amount, payment_status, notes, created_at, invoice, end_time, status, referral_source, location_id, what3words, parking, load_in, venue_contact, venue_phone, venue_email, latitude, longitude, end_date, location_notes, setlist_notes) FROM stdin;
132	50	Wedding Performance	Bureau Building	\N	\N	\N	2026-03-21	12:00	800	not_paid	\N	2026-03-14 14:45:44.267819	\N		confirmed	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
133	51	Corporate Event Performance	Wembley Stadium	\N	\N	\N	2026-03-28	19:00	600	not_paid	\N	2026-03-16 13:12:20.351391	\N		confirmed	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
\.


--
-- Data for Name: invoices; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.invoices (id, user_id, gig_id, invoice_number, client_name, client_email, client_address, client_phone, issue_date, due_date, amount, tax_amount, total_amount, payment_terms, notes, status, sent_date, paid_date, pdf_path, created_at, updated_at, payment_method_id, payment_token, stripe_payment_intent_id, stripe_checkout_session_id, paid_via_stripe, merged_into_invoice_id, merged_from_invoice_ids) FROM stdin;
61	51	133	INV-2026-0001	Wembley Stadium	info@wembley.com	Wembley Way	07944299878	2026-03-16	2026-04-15	600	0	600	Net 30	Invoice for performance: Corporate Event Performance	draft	\N	\N	\N	2026-03-16 14:05:57.390685	2026-03-16 14:05:57.390685	\N	\N	\N	\N	f	\N	\N
\.


--
-- Data for Name: locations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.locations (id, user_id, venue_name, venue_address, city, country, what3words, parking, load_in, notes, venue_contact, venue_phone, venue_email, latitude, longitude, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: manager_artists; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.manager_artists (id, manager_id, artist_id, permissions, is_active, created_at, invited_email, invitation_status, invitation_token, commission_rate, invited_at, accepted_at, is_manual_entry, manual_artist_name, manual_artist_genre, manual_artist_notes) FROM stdin;
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.messages (id, sender_id, receiver_id, content, status, read_at, created_at) FROM stdin;
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, user_id, title, content, type, is_read, action_url, created_at) FROM stdin;
\.


--
-- Data for Name: payment_methods; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.payment_methods (id, user_id, type, label, is_default, account_name, sort_code, account_number, iban, bic, paypal_email, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: services; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.services (id, user_id, name, description, default_rate, rate_type, category, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.session (sid, sess, expire) FROM stdin;
sD4qCzCQsl6TsnwYk0B_TKnrj0ieydNs	{"cookie":{"originalMaxAge":604800000,"expires":"2026-03-23T13:34:34.504Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"passport":{"user":{"id":51,"username":"healisg","email":"g.healis@outlook.com","fullName":"Gordon Healis","subscriptionStatus":"active","subscriptionTier":"pro"}}}	2026-03-23 13:38:23
ND5-QMxUbZnyTJTXM0fpAdWxe7lfp4QI	{"cookie":{"originalMaxAge":604800000,"expires":"2026-03-23T14:04:25.035Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"passport":{"user":{"id":51,"username":"healisg","email":"g.healis@outlook.com","fullName":"Gordon Healis","subscriptionStatus":"active","subscriptionTier":"pro"}}}	2026-03-23 14:11:30
zTH8rwTyWhL_guDa2SDRXNklYKy73yPK	{"cookie":{"originalMaxAge":604800000,"expires":"2026-03-23T14:05:53.636Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"passport":{"user":{"id":52,"username":"user1Hsa8p","email":"test+1Hsa8p@example.com","fullName":"Test User","subscriptionStatus":"free_trial","subscriptionTier":"free"}}}	2026-03-23 14:07:43
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tasks (id, manager_id, artist_id, title, description, status, priority, due_date, assigned_to, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: tax_profiles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tax_profiles (id, user_id, filing_status, state, estimated_tax_rate, quarterly_estimate_due, last_year_income, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, username, password, email, full_name, profile_image, stripe_customer_id, stripe_subscription_id, subscription_status, subscription_end_date, created_at, phone, bio, genre, website, account_type, tax_id, payment_email, address, city, state, zip, country, notification_preferences, google_calendar_tokens, google_calendar_connected, google_calendar_sync_enabled, subscription_tier, google_id, deletion_scheduled_at) FROM stdin;
50	gordon.healis_mmp7xtiv	d29dda0979d41af940d5018d4f9beda4d1fc8228f068539d84c79dbe58cc959b1b3cebc612583e0956c1f31db6c07bea700350422ee99961f727e67ea0ebabe9.36ed8ba6f4a0951f0ef18db338169af6	gordon.healis@googlemail.com	Gordon Healis	https://lh3.googleusercontent.com/a/ACg8ocKbKdlN30gjMFdYJ0xbAYDrwIcQ6NNmwyS1EcfUaQ5V6iJmyd80VA=s96-c	cus_U9Bi6SmS2p9pT5	\N	free_trial	\N	2026-03-13 18:16:51.208868	\N	\N	\N	\N	individual	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	f	pro	111666173506195597815	\N
51	healisg	d8179c2b333ada704d10df50fe658a098b693a45de2b99e1b878ea73b6da81ce745bd0c3ba075066a2fda95efd88e002860009eb4f919824412fc09e8611b6aa.fb2bddde93ff68c88b38d9bfe7354828	g.healis@outlook.com	Gordon Healis	\N	\N	\N	active	\N	2026-03-16 12:18:16.727871	\N	\N	\N	\N	individual	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	f	pro	\N	\N
52	user1Hsa8p	b580b1a4c51896b57a2d615fd854842fc5309bb6ea53be70ef2eac19c27e5ebc8e9f7f839feac94832123502064413461aaf4d57c3060c3490f30c9bb20e79c4.de98213009e8580dcdd2ace9e8d124bc	test+1Hsa8p@example.com	Test User	\N	\N	\N	free_trial	\N	2026-03-16 14:05:53.372979	\N	\N	\N	\N	individual	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	f	free	\N	\N
\.


--
-- Data for Name: waitlist; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist (id, email, role, created_at, source) FROM stdin;
9	g.healis@outlook.com	manager	2025-09-09 18:15:21.340183	hero_section
12	test@example.com	artist	2025-09-15 20:49:13.269822	nav_button
13	test-waitlist-resend@example.com	Artist	2025-10-28 19:44:51.08954	landing_page
14	aoootheo@yahoo.ie	artist	2025-12-03 17:32:59.434479	hero_section
15	funmialabs@gmail.com	artist	2025-12-04 09:22:56.138725	hero_section
16	info@diamantina.co.uk	artist	2025-12-12 20:56:36.432091	hero_section
17	vanessaunrau@gmail.com	artist	2025-12-23 23:57:52.26056	nav_button
18	matt.maranan@yahoo.com	artist	2026-02-11 00:56:23.035487	hero_section
\.


--
-- Name: activities_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.activities_id_seq', 964, true);


--
-- Name: documents_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.documents_id_seq', 1, false);


--
-- Name: expenses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.expenses_id_seq', 54, true);


--
-- Name: gig_gear_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gig_gear_id_seq', 27, true);


--
-- Name: gig_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gig_members_id_seq', 1, false);


--
-- Name: gig_messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gig_messages_id_seq', 1, false);


--
-- Name: gig_playlist_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gig_playlist_id_seq', 78, true);


--
-- Name: gig_services_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gig_services_id_seq', 23, true);


--
-- Name: gigs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gigs_id_seq', 133, true);


--
-- Name: invoices_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.invoices_id_seq', 64, true);


--
-- Name: locations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.locations_id_seq', 10, true);


--
-- Name: manager_artists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.manager_artists_id_seq', 1, true);


--
-- Name: messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.messages_id_seq', 1, false);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.notifications_id_seq', 1, false);


--
-- Name: payment_methods_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.payment_methods_id_seq', 1, false);


--
-- Name: services_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.services_id_seq', 7, true);


--
-- Name: tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tasks_id_seq', 1, false);


--
-- Name: tax_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tax_profiles_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 52, true);


--
-- Name: waitlist_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_id_seq', 18, true);


--
-- Name: activities activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_pkey PRIMARY KEY (id);


--
-- Name: documents documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_pkey PRIMARY KEY (id);


--
-- Name: expenses expenses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_pkey PRIMARY KEY (id);


--
-- Name: gig_gear gig_gear_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_gear
    ADD CONSTRAINT gig_gear_pkey PRIMARY KEY (id);


--
-- Name: gig_members gig_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_members
    ADD CONSTRAINT gig_members_pkey PRIMARY KEY (id);


--
-- Name: gig_messages gig_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_messages
    ADD CONSTRAINT gig_messages_pkey PRIMARY KEY (id);


--
-- Name: gig_playlist gig_playlist_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_playlist
    ADD CONSTRAINT gig_playlist_pkey PRIMARY KEY (id);


--
-- Name: gig_services gig_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_services
    ADD CONSTRAINT gig_services_pkey PRIMARY KEY (id);


--
-- Name: gigs gigs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gigs
    ADD CONSTRAINT gigs_pkey PRIMARY KEY (id);


--
-- Name: invoices invoices_invoice_number_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_invoice_number_unique UNIQUE (invoice_number);


--
-- Name: invoices invoices_payment_token_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_payment_token_unique UNIQUE (payment_token);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);


--
-- Name: locations locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations
    ADD CONSTRAINT locations_pkey PRIMARY KEY (id);


--
-- Name: manager_artists manager_artists_invitation_token_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.manager_artists
    ADD CONSTRAINT manager_artists_invitation_token_unique UNIQUE (invitation_token);


--
-- Name: manager_artists manager_artists_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.manager_artists
    ADD CONSTRAINT manager_artists_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: payment_methods payment_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_methods
    ADD CONSTRAINT payment_methods_pkey PRIMARY KEY (id);


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (sid);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: tax_profiles tax_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_profiles
    ADD CONSTRAINT tax_profiles_pkey PRIMARY KEY (id);


--
-- Name: tax_profiles tax_profiles_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_profiles
    ADD CONSTRAINT tax_profiles_user_id_unique UNIQUE (user_id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_username_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_unique UNIQUE (username);


--
-- Name: waitlist waitlist_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waitlist
    ADD CONSTRAINT waitlist_email_unique UNIQUE (email);


--
-- Name: waitlist waitlist_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waitlist
    ADD CONSTRAINT waitlist_pkey PRIMARY KEY (id);


--
-- Name: idx_session_expire; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_session_expire ON public.session USING btree (expire);


--
-- Name: activities activities_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: documents documents_manager_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_manager_id_users_id_fk FOREIGN KEY (manager_id) REFERENCES public.users(id);


--
-- Name: documents documents_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: expenses expenses_gig_id_gigs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_gig_id_gigs_id_fk FOREIGN KEY (gig_id) REFERENCES public.gigs(id);


--
-- Name: expenses expenses_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: gig_gear gig_gear_gig_id_gigs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_gear
    ADD CONSTRAINT gig_gear_gig_id_gigs_id_fk FOREIGN KEY (gig_id) REFERENCES public.gigs(id) ON DELETE CASCADE;


--
-- Name: gig_members gig_members_gig_id_gigs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_members
    ADD CONSTRAINT gig_members_gig_id_gigs_id_fk FOREIGN KEY (gig_id) REFERENCES public.gigs(id) ON DELETE CASCADE;


--
-- Name: gig_messages gig_messages_gig_id_gigs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_messages
    ADD CONSTRAINT gig_messages_gig_id_gigs_id_fk FOREIGN KEY (gig_id) REFERENCES public.gigs(id) ON DELETE CASCADE;


--
-- Name: gig_playlist gig_playlist_gig_id_gigs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_playlist
    ADD CONSTRAINT gig_playlist_gig_id_gigs_id_fk FOREIGN KEY (gig_id) REFERENCES public.gigs(id) ON DELETE CASCADE;


--
-- Name: gig_services gig_services_gig_id_gigs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_services
    ADD CONSTRAINT gig_services_gig_id_gigs_id_fk FOREIGN KEY (gig_id) REFERENCES public.gigs(id);


--
-- Name: gig_services gig_services_service_id_services_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gig_services
    ADD CONSTRAINT gig_services_service_id_services_id_fk FOREIGN KEY (service_id) REFERENCES public.services(id);


--
-- Name: gigs gigs_location_id_locations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gigs
    ADD CONSTRAINT gigs_location_id_locations_id_fk FOREIGN KEY (location_id) REFERENCES public.locations(id);


--
-- Name: gigs gigs_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gigs
    ADD CONSTRAINT gigs_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: invoices invoices_gig_id_gigs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_gig_id_gigs_id_fk FOREIGN KEY (gig_id) REFERENCES public.gigs(id);


--
-- Name: invoices invoices_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: locations locations_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations
    ADD CONSTRAINT locations_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: manager_artists manager_artists_artist_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.manager_artists
    ADD CONSTRAINT manager_artists_artist_id_users_id_fk FOREIGN KEY (artist_id) REFERENCES public.users(id);


--
-- Name: manager_artists manager_artists_manager_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.manager_artists
    ADD CONSTRAINT manager_artists_manager_id_users_id_fk FOREIGN KEY (manager_id) REFERENCES public.users(id);


--
-- Name: messages messages_receiver_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_receiver_id_users_id_fk FOREIGN KEY (receiver_id) REFERENCES public.users(id);


--
-- Name: messages messages_sender_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_users_id_fk FOREIGN KEY (sender_id) REFERENCES public.users(id);


--
-- Name: notifications notifications_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: payment_methods payment_methods_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_methods
    ADD CONSTRAINT payment_methods_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: services services_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: tasks tasks_artist_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_artist_id_users_id_fk FOREIGN KEY (artist_id) REFERENCES public.users(id);


--
-- Name: tasks tasks_manager_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_manager_id_users_id_fk FOREIGN KEY (manager_id) REFERENCES public.users(id);


--
-- Name: tax_profiles tax_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_profiles
    ADD CONSTRAINT tax_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- PostgreSQL database dump complete
--

\unrestrict PjCmWocXNlGkvam22c5jQcmrQ9ZsSAcYwusaBdcrQNtI6YDVI8tdXNgjiQSMIYq

