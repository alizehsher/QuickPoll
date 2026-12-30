--
-- PostgreSQL database dump
--

\restrict uEzM11IKboCHoka6H9nvmhDexynvpHX0bBGjMdRzEcbjHYVq9EP2dHQk5VJBcTL

-- Dumped from database version 18.7 (70668ff2)
-- Dumped by pg_dump version 18.7

-- Started on 2026-12-30 12:25:07

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 219 (class 1259 OID 24576)
-- Name: poll_options; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.poll_options (
    option_id integer NOT NULL,
    poll_id integer,
    option_text character varying(255) NOT NULL
);


ALTER TABLE public.poll_options OWNER TO neondb_owner;

--
-- TOC entry 220 (class 1259 OID 24581)
-- Name: poll_options_option_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.poll_options_option_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.poll_options_option_id_seq OWNER TO neondb_owner;

--
-- TOC entry 3474 (class 0 OID 0)
-- Dependencies: 220
-- Name: poll_options_option_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.poll_options_option_id_seq OWNED BY public.poll_options.option_id;


--
-- TOC entry 221 (class 1259 OID 24582)
-- Name: polls; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.polls (
    poll_id integer NOT NULL,
    user_id integer,
    question character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_closed boolean DEFAULT false NOT NULL,
    allow_multiple_votes boolean DEFAULT false NOT NULL,
    ends_at timestamp with time zone,
    admin_token text NOT NULL
);


ALTER TABLE public.polls OWNER TO neondb_owner;

--
-- TOC entry 222 (class 1259 OID 24592)
-- Name: polls_poll_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.polls_poll_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.polls_poll_id_seq OWNER TO neondb_owner;

--
-- TOC entry 3475 (class 0 OID 0)
-- Dependencies: 222
-- Name: polls_poll_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.polls_poll_id_seq OWNED BY public.polls.poll_id;


--
-- TOC entry 223 (class 1259 OID 24593)
-- Name: users; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.users (
    user_id integer NOT NULL,
    name character varying(100) NOT NULL,
    email character varying(100) NOT NULL,
    password character varying(255) NOT NULL
);


ALTER TABLE public.users OWNER TO neondb_owner;

--
-- TOC entry 224 (class 1259 OID 24600)
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_user_id_seq OWNER TO neondb_owner;

--
-- TOC entry 3476 (class 0 OID 0)
-- Dependencies: 224
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- TOC entry 225 (class 1259 OID 24601)
-- Name: votes; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.votes (
    vote_id integer NOT NULL,
    poll_id integer,
    option_id integer,
    user_id integer,
    voter_token text,
    is_multiple_choice boolean DEFAULT false NOT NULL
);


ALTER TABLE public.votes OWNER TO neondb_owner;

--
-- TOC entry 226 (class 1259 OID 24605)
-- Name: votes_vote_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.votes_vote_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.votes_vote_id_seq OWNER TO neondb_owner;

--
-- TOC entry 3477 (class 0 OID 0)
-- Dependencies: 226
-- Name: votes_vote_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.votes_vote_id_seq OWNED BY public.votes.vote_id;


--
-- TOC entry 3286 (class 2604 OID 40960)
-- Name: poll_options option_id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.poll_options ALTER COLUMN option_id SET DEFAULT nextval('public.poll_options_option_id_seq'::regclass);


--
-- TOC entry 3287 (class 2604 OID 40961)
-- Name: polls poll_id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.polls ALTER COLUMN poll_id SET DEFAULT nextval('public.polls_poll_id_seq'::regclass);


--
-- TOC entry 3291 (class 2604 OID 40962)
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- TOC entry 3292 (class 2604 OID 40963)
-- Name: votes vote_id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.votes ALTER COLUMN vote_id SET DEFAULT nextval('public.votes_vote_id_seq'::regclass);


--
-- TOC entry 3295 (class 2606 OID 24611)
-- Name: poll_options poll_options_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.poll_options
    ADD CONSTRAINT poll_options_pkey PRIMARY KEY (option_id);


--
-- TOC entry 3298 (class 2606 OID 24613)
-- Name: polls polls_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_pkey PRIMARY KEY (poll_id);


--
-- TOC entry 3304 (class 2606 OID 24615)
-- Name: votes unique_user_poll; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT unique_user_poll UNIQUE (user_id, poll_id);


--
-- TOC entry 3300 (class 2606 OID 24617)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 3302 (class 2606 OID 24619)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- TOC entry 3308 (class 2606 OID 24621)
-- Name: votes votes_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_pkey PRIMARY KEY (vote_id);


--
-- TOC entry 3296 (class 1259 OID 49155)
-- Name: polls_admin_token_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE UNIQUE INDEX polls_admin_token_unique ON public.polls USING btree (admin_token);


--
-- TOC entry 3305 (class 1259 OID 49160)
-- Name: votes_anonymous_option_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE UNIQUE INDEX votes_anonymous_option_unique ON public.votes USING btree (poll_id, voter_token, option_id) WHERE (voter_token IS NOT NULL);


--
-- TOC entry 3306 (class 1259 OID 49161)
-- Name: votes_anonymous_single_choice_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE UNIQUE INDEX votes_anonymous_single_choice_unique ON public.votes USING btree (poll_id, voter_token) WHERE ((voter_token IS NOT NULL) AND (is_multiple_choice = false));


--
-- TOC entry 3309 (class 2606 OID 24622)
-- Name: poll_options poll_options_poll_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.poll_options
    ADD CONSTRAINT poll_options_poll_id_fkey FOREIGN KEY (poll_id) REFERENCES public.polls(poll_id) ON DELETE CASCADE;


--
-- TOC entry 3310 (class 2606 OID 24627)
-- Name: polls polls_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3311 (class 2606 OID 24632)
-- Name: votes votes_option_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_option_id_fkey FOREIGN KEY (option_id) REFERENCES public.poll_options(option_id);


--
-- TOC entry 3312 (class 2606 OID 24637)
-- Name: votes votes_poll_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_poll_id_fkey FOREIGN KEY (poll_id) REFERENCES public.polls(poll_id);


--
-- TOC entry 3313 (class 2606 OID 24642)
-- Name: votes votes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 2067 (class 826 OID 16400)
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO neon_superuser WITH GRANT OPTION;


--
-- TOC entry 2068 (class 826 OID 16399)
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT SELECT,INSERT,DELETE,TRUNCATE,MAINTAIN,UPDATE ON TABLES TO neon_superuser WITH GRANT OPTION;


-- Completed on 2026-12-30 12:25:24

--
-- PostgreSQL database dump complete
--

\unrestrict uEzM11IKboCHoka6H9nvmhDexynvpHX0bBGjMdRzEcbjHYVq9EP2dHQk5VJBcTL

