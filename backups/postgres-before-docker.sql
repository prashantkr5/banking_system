--
-- PostgreSQL database cluster dump
--

\restrict 7Bcspe9PvwTCSk64kDA5gGdm8A4ytXcSEXw4Y9sHdnhWM0WbV12XJhDJcTxttsP

SET default_transaction_read_only = off;

SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

--
-- Roles
--

CREATE ROLE bank_app;
ALTER ROLE bank_app WITH NOSUPERUSER INHERIT NOCREATEROLE NOCREATEDB LOGIN NOREPLICATION NOBYPASSRLS PASSWORD 'SCRAM-SHA-256$4096:sctM+PNVj1qPh6o/hGYstA==$aqnFxv0MhGG7qN5WnYyIScDGAKNTNJ3HusdVmxlh4Xs=:pYhLPYB5QuPV3d+R0OOMApDHeOFrgIb8BZW1xtAKgdM=';
CREATE ROLE keshav;
ALTER ROLE keshav WITH SUPERUSER INHERIT CREATEROLE CREATEDB LOGIN REPLICATION BYPASSRLS;

--
-- User Configurations
--








\unrestrict 7Bcspe9PvwTCSk64kDA5gGdm8A4ytXcSEXw4Y9sHdnhWM0WbV12XJhDJcTxttsP

--
-- Databases
--

--
-- Database "template1" dump
--

\connect template1

--
-- PostgreSQL database dump
--

\restrict cyPdO2N2DBOVOzYHUnOtrbECmr4aBkO5gUTQzUBmoGjP5WCfocD062g6h2lRRAz

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- PostgreSQL database dump complete
--

\unrestrict cyPdO2N2DBOVOzYHUnOtrbECmr4aBkO5gUTQzUBmoGjP5WCfocD062g6h2lRRAz

--
-- Database "account_db" dump
--

--
-- PostgreSQL database dump
--

\restrict 5TpkZctYcEGtKWqqyelQZc6pfx0rweltcDqHvBDiXHI3aMpnggfEr5XFGMSZcmf

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: account_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE account_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE account_db OWNER TO bank_app;

\unrestrict 5TpkZctYcEGtKWqqyelQZc6pfx0rweltcDqHvBDiXHI3aMpnggfEr5XFGMSZcmf
\connect account_db
\restrict 5TpkZctYcEGtKWqqyelQZc6pfx0rweltcDqHvBDiXHI3aMpnggfEr5XFGMSZcmf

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

--
-- PostgreSQL database dump complete
--

\unrestrict 5TpkZctYcEGtKWqqyelQZc6pfx0rweltcDqHvBDiXHI3aMpnggfEr5XFGMSZcmf

--
-- Database "analytics_db" dump
--

--
-- PostgreSQL database dump
--

\restrict 7mj6fEu30of73XAkxVaOHfaI3a7FNQvSfSK5ld89drrmon9SVDXcgaQFup8G8GY

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: analytics_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE analytics_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE analytics_db OWNER TO bank_app;

\unrestrict 7mj6fEu30of73XAkxVaOHfaI3a7FNQvSfSK5ld89drrmon9SVDXcgaQFup8G8GY
\connect analytics_db
\restrict 7mj6fEu30of73XAkxVaOHfaI3a7FNQvSfSK5ld89drrmon9SVDXcgaQFup8G8GY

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

--
-- PostgreSQL database dump complete
--

\unrestrict 7mj6fEu30of73XAkxVaOHfaI3a7FNQvSfSK5ld89drrmon9SVDXcgaQFup8G8GY

--
-- Database "auth_db" dump
--

--
-- PostgreSQL database dump
--

\restrict rwF3dIj5kKcLrInLw9umLYMPjGzznB3Ccoi6sRHmG3aYeBVQLrMlALAn3kQupbT

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: auth_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE auth_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE auth_db OWNER TO bank_app;

\unrestrict rwF3dIj5kKcLrInLw9umLYMPjGzznB3Ccoi6sRHmG3aYeBVQLrMlALAn3kQupbT
\connect auth_db
\restrict rwF3dIj5kKcLrInLw9umLYMPjGzznB3Ccoi6sRHmG3aYeBVQLrMlALAn3kQupbT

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

--
-- PostgreSQL database dump complete
--

\unrestrict rwF3dIj5kKcLrInLw9umLYMPjGzznB3Ccoi6sRHmG3aYeBVQLrMlALAn3kQupbT

--
-- Database "customer_db" dump
--

--
-- PostgreSQL database dump
--

\restrict UbujI5bAFrX4ErYgcrdMzjK7obq0sKuV2iSuI8AHWneQf6BMbHeM8Cetg00p9Wd

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: customer_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE customer_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE customer_db OWNER TO bank_app;

\unrestrict UbujI5bAFrX4ErYgcrdMzjK7obq0sKuV2iSuI8AHWneQf6BMbHeM8Cetg00p9Wd
\connect customer_db
\restrict UbujI5bAFrX4ErYgcrdMzjK7obq0sKuV2iSuI8AHWneQf6BMbHeM8Cetg00p9Wd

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

--
-- PostgreSQL database dump complete
--

\unrestrict UbujI5bAFrX4ErYgcrdMzjK7obq0sKuV2iSuI8AHWneQf6BMbHeM8Cetg00p9Wd

--
-- Database "ledger_db" dump
--

--
-- PostgreSQL database dump
--

\restrict J0eK82o77LxZIBrDm5ZwawIpbu51mVx23HylblZ6Twhb00FGksiLkyS0aqKlaav

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: ledger_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE ledger_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE ledger_db OWNER TO bank_app;

\unrestrict J0eK82o77LxZIBrDm5ZwawIpbu51mVx23HylblZ6Twhb00FGksiLkyS0aqKlaav
\connect ledger_db
\restrict J0eK82o77LxZIBrDm5ZwawIpbu51mVx23HylblZ6Twhb00FGksiLkyS0aqKlaav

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

--
-- PostgreSQL database dump complete
--

\unrestrict J0eK82o77LxZIBrDm5ZwawIpbu51mVx23HylblZ6Twhb00FGksiLkyS0aqKlaav

--
-- Database "notification_db" dump
--

--
-- PostgreSQL database dump
--

\restrict Ui5P8rmmoEAmjdCBuOvQz26RLjW4Dpb5sH8YR5kK2GhPrxl3mj5TODTygE3KYwR

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: notification_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE notification_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE notification_db OWNER TO bank_app;

\unrestrict Ui5P8rmmoEAmjdCBuOvQz26RLjW4Dpb5sH8YR5kK2GhPrxl3mj5TODTygE3KYwR
\connect notification_db
\restrict Ui5P8rmmoEAmjdCBuOvQz26RLjW4Dpb5sH8YR5kK2GhPrxl3mj5TODTygE3KYwR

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

--
-- PostgreSQL database dump complete
--

\unrestrict Ui5P8rmmoEAmjdCBuOvQz26RLjW4Dpb5sH8YR5kK2GhPrxl3mj5TODTygE3KYwR

--
-- Database "postgres" dump
--

\connect postgres

--
-- PostgreSQL database dump
--

\restrict jWB9Ay6R5vPBIkTYqvJiwjRwuwWA9ApgxG66Vj9PPWae9CBARNLCT8bGtUns8vA

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- PostgreSQL database dump complete
--

\unrestrict jWB9Ay6R5vPBIkTYqvJiwjRwuwWA9ApgxG66Vj9PPWae9CBARNLCT8bGtUns8vA

--
-- Database "reconciliation_db" dump
--

--
-- PostgreSQL database dump
--

\restrict DBrG1HMO20EytSYfncVW94Qn5AYukDJPTyyPB5avPuefO373rm3d6s3yOQjn3bP

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: reconciliation_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE reconciliation_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE reconciliation_db OWNER TO bank_app;

\unrestrict DBrG1HMO20EytSYfncVW94Qn5AYukDJPTyyPB5avPuefO373rm3d6s3yOQjn3bP
\connect reconciliation_db
\restrict DBrG1HMO20EytSYfncVW94Qn5AYukDJPTyyPB5avPuefO373rm3d6s3yOQjn3bP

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

--
-- PostgreSQL database dump complete
--

\unrestrict DBrG1HMO20EytSYfncVW94Qn5AYukDJPTyyPB5avPuefO373rm3d6s3yOQjn3bP

--
-- Database "risk_db" dump
--

--
-- PostgreSQL database dump
--

\restrict jx9o2r5vcCGalEYhrYI1fypsLyGIAg7P3RcbuWhd8zj5amEl9kJbEghlhW3IKb0

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: risk_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE risk_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE risk_db OWNER TO bank_app;

\unrestrict jx9o2r5vcCGalEYhrYI1fypsLyGIAg7P3RcbuWhd8zj5amEl9kJbEghlhW3IKb0
\connect risk_db
\restrict jx9o2r5vcCGalEYhrYI1fypsLyGIAg7P3RcbuWhd8zj5amEl9kJbEghlhW3IKb0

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

--
-- PostgreSQL database dump complete
--

\unrestrict jx9o2r5vcCGalEYhrYI1fypsLyGIAg7P3RcbuWhd8zj5amEl9kJbEghlhW3IKb0

--
-- Database "transfer_db" dump
--

--
-- PostgreSQL database dump
--

\restrict LGIRAQ556H6h0C8BGEmp8dPUh8sUnbDN12eCL3s84Si031aXxsB1BWnU4qPTCxW

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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

--
-- Name: transfer_db; Type: DATABASE; Schema: -; Owner: bank_app
--

CREATE DATABASE transfer_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE transfer_db OWNER TO bank_app;

\unrestrict LGIRAQ556H6h0C8BGEmp8dPUh8sUnbDN12eCL3s84Si031aXxsB1BWnU4qPTCxW
\connect transfer_db
\restrict LGIRAQ556H6h0C8BGEmp8dPUh8sUnbDN12eCL3s84Si031aXxsB1BWnU4qPTCxW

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

--
-- PostgreSQL database dump complete
--

\unrestrict LGIRAQ556H6h0C8BGEmp8dPUh8sUnbDN12eCL3s84Si031aXxsB1BWnU4qPTCxW

--
-- PostgreSQL database cluster dump complete
--

